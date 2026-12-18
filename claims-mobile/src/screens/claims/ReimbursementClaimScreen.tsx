import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Image, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import KeyboardAware from '../../components/KeyboardAware';
import Input from '../../components/Input';
import Button from '../../components/Button';
import Icon from '../../components/Icon';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import { apiErrorMessage } from '../../services/api';
import { readablePhotoName, permissionDeniedAlert, shrinkPhoto } from '../../utils/files';
import {
  getReimbursementOptions,
  REIMBURSEMENT_DRAFT_PATH,
  REIMBURSEMENT_DRAFT_MAX_AGE_MS,
  reimbursementDraftOwner,
  submitReimbursementClaim,
  suggestDocType,
  ALLOWED_FILE,
  BILL_TYPES,
  ReimbursementOptions,
  ReimbursementFile,
} from '../../services/reimbursement';
import { formatINR, formatDateShort, titleCase, todayISO, isoToDMY, dmyToISO } from '../../utils/format';
import { openDocument } from '../../utils/links';
import { useAuthStore } from '../../store/useAuthStore';
import { isHiddenPolicy, policyDisplayName, sortPolicies, insurerName } from '../../utils/policies';

// The options API names policies by product; match them to the dashboard's types.
const named = (p: { name: string }) => ({ productName: p.name });

const STEPS = ['Patient', 'Treatment', 'Documents', 'Review'];
const MB = 1024 * 1024;

type Picked = ReimbursementFile & { id: string };

const sizeText = (bytes: number) => (bytes <= 0 ? '0 KB' : bytes >= MB ? `${(bytes / MB).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

// Opening the camera or file picker can make Android kill the app on low-memory
// phones. The unsent form is kept in app-private cache and restored on return.
const DRAFT_PATH = REIMBURSEMENT_DRAFT_PATH;
const DRAFT_MAX_AGE_MS = REIMBURSEMENT_DRAFT_MAX_AGE_MS;
type Draft = {
  owner: string;
  savedAt: number;
  step: number;
  policyNo?: string;
  patientId?: number;
  hospital: string;
  benefit: string;
  diagnosis: string;
  doa: string;
  dod: string;
  amount: string;
  files: Picked[];
};
const clearDraft = () => FileSystem.deleteAsync(DRAFT_PATH, { idempotent: true }).catch(() => {});

// Gallery and camera files can come without an extension, which the server's
// PDF/JPG/PNG check needs: give them one from the MIME type.
const withExtension = (name: string, mimeType: string) => {
  if (ALLOWED_FILE.test(name)) return name;
  const ext = /png/i.test(mimeType) ? 'png' : /jpe?g/i.test(mimeType) ? 'jpg' : /pdf/i.test(mimeType) ? 'pdf' : '';
  return ext ? `${name.replace(/\.[a-z0-9]+$/i, '')}.${ext}` : name;
};

// Reimbursement claim (the web portal's "Claim reimbursement"): the member paid,
// sends the bills, and the broker files the claim with the insurer.
export default function ReimbursementClaimScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const [options, setOptions] = useState<ReimbursementOptions | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [step, setStep] = useState(0);
  // The blocking issue is a quiet hint until the member presses Continue on that step.
  const [tried, setTried] = useState(false);
  const [policyNo, setPolicyNo] = useState<string | undefined>(route.params?.policyNumber);
  const [patientId, setPatientId] = useState<number | undefined>();
  const [hospital, setHospital] = useState('');
  const [benefit, setBenefit] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  // Dates are typed and shown as DD-MM-YYYY (client UAT row 68); doaISO / dodISO go to the server.
  const [doa, setDoa] = useState(isoToDMY(todayISO()));
  const [dod, setDod] = useState('');
  const [amount, setAmount] = useState('');
  const [files, setFiles] = useState<Picked[]>([]);
  const [adding, setAdding] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [restored, setRestored] = useState(false);
  const draftReady = useRef(false);
  const leaving = useRef(false);
  const member = useAuthStore((st) => st.dashboard?.member);
  const owner = reimbursementDraftOwner(member);

  const load = () => {
    setLoadError(null);
    getReimbursementOptions()
      .then(setOptions)
      .catch((e) => setLoadError(apiErrorMessage(e, 'Could not load your policies. Please try again.')));
  };
  useEffect(load, []);

  // Restore an unsent draft for this member, plus a camera photo taken just before
  // Android stopped the app.
  useEffect(() => {
    (async () => {
      try {
        const info = await FileSystem.getInfoAsync(DRAFT_PATH);
        if (info.exists) {
          const d = JSON.parse(await FileSystem.readAsStringAsync(DRAFT_PATH)) as Draft;
          if (owner && d.owner === owner && Date.now() - d.savedAt < DRAFT_MAX_AGE_MS) {
            const kept: Picked[] = [];
            for (const f of d.files ?? []) if ((await FileSystem.getInfoAsync(f.uri)).exists) kept.push(f);
            setPolicyNo(d.policyNo);
            setPatientId(d.patientId);
            setHospital(d.hospital);
            setBenefit(d.benefit);
            setDiagnosis(d.diagnosis);
            // Drafts saved before this version hold YYYY-MM-DD.
            setDoa(isoToDMY(d.doa));
            setDod(isoToDMY(d.dod));
            setAmount(d.amount);
            setFiles(kept);
            setStep(Math.min(d.step, 2));
            setRestored(true);
          } else {
            await clearDraft();
          }
        }
        const pending = await ImagePicker.getPendingResultAsync();
        if (pending && 'assets' in pending && !pending.canceled && pending.assets?.length) {
          addFiles(pending.assets.map((a, i) => {
            const mimeType = a.mimeType || 'image/jpeg';
            return { uri: a.uri, name: readablePhotoName(a.fileName, mimeType, 'camera', i), mimeType, size: a.fileSize || 0 };
          }));
          setStep(2);
        }
      } catch {
        // A broken draft is not worth blocking the form for.
      } finally {
        draftReady.current = true;
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owner]);

  const hasEntries = !!(hospital.trim() || diagnosis.trim() || amount.trim() || files.length);

  useEffect(() => {
    if (!draftReady.current || !owner) return;
    const t = setTimeout(() => {
      if (!hasEntries) {
        clearDraft();
        return;
      }
      const d: Draft = { owner, savedAt: Date.now(), step, policyNo, patientId, hospital, benefit, diagnosis, doa, dod, amount, files };
      FileSystem.writeAsStringAsync(DRAFT_PATH, JSON.stringify(d)).catch(() => {});
    }, 400);
    return () => clearTimeout(t);
  }, [owner, hasEntries, step, policyNo, patientId, hospital, benefit, diagnosis, doa, dod, amount, files]);

  // Closing (✕, back gesture or back button) with entries asks before discarding.
  useEffect(
    () =>
      navigation.addListener('beforeRemove', (e: any) => {
        if (leaving.current || !hasEntries) return;
        e.preventDefault();
        Alert.alert('Discard this claim?', "The details and documents you added haven't been sent.", [
          { text: 'Keep editing', style: 'cancel' },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: async () => {
              leaving.current = true;
              await clearDraft();
              await Promise.all(files.map((f) => FileSystem.deleteAsync(f.uri, { idempotent: true }).catch(() => {})));
              navigation.dispatch(e.data.action);
            },
          },
        ]);
      }),
    [navigation, hasEntries, files]
  );

  const policies = useMemo(() => sortPolicies((options?.policies ?? []).filter((p) => !isHiddenPolicy(named(p))), named), [options]);
  const policy = policies.find((p) => p.policy_number === policyNo) ?? policies[0];
  const patients = policy?.patients ?? [];
  const patient = patients.find((p) => p.id === patientId) ?? patients.find((p) => p.is_self) ?? patients[0];
  const docTypes = options?.doc_types ?? [];
  const limits = options?.limits;
  const modular = policy?.modular ?? null;
  const today = todayISO();
  // The options feed can leave the period out: fall back to the same policy on the dashboard,
  // so a date outside the cover is always caught (client UAT row 25).
  const dashPolicy = useAuthStore((st) => st.dashboard?.policies?.find((x) => x.policy.policyNumber === policy?.policy_number));
  const from = (policy?.valid_from || dashPolicy?.policy.effectiveFrom || '').slice(0, 10) || undefined;
  const to = (policy?.valid_to || dashPolicy?.policy.effectiveTo || '').slice(0, 10) || undefined;
  const doaISO = dmyToISO(doa);
  const dodISO = dod.trim() ? dmyToISO(dod) : '';
  const outsidePeriod = !!doaISO && ((!!from && doaISO < from) || (!!to && doaISO > to));
  // Don't suggest today when the cover has already ended (or not started): leave it blank.
  useEffect(() => {
    if (doa === isoToDMY(today) && ((from && today < from) || (to && today > to))) setDoa('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [from, to]);

  const choosePolicy = (no: string) => {
    setPolicyNo(no);
    setPatientId(undefined);
    setBenefit('');
  };

  // The first problem on each step, shown above the footer (same rules as the portal).
  const patientIssue = !policy ? 'Choose the policy.' : !patient ? 'Choose who was treated.' : '';

  const amountValue = Number(amount.replace(/[,₹\s]/g, ''));
  const treatmentIssue = modular && !modular.benefits?.length
    ? "We couldn't confirm your modular plan, so a claim can't be filed here. Please contact your HR team or broker."
    : modular && !modular.benefits.some((b) => b.code === benefit)
      ? 'Choose what the claim is for.'
      : !hospital.trim()
        ? 'Enter the hospital or clinic name.'
        : !diagnosis.trim()
          ? 'Enter the illness or treatment.'
          : !doaISO
            ? 'Enter the admission or treatment date as DD-MM-YYYY.'
            : doaISO > today
              ? 'The admission date cannot be in the future. For a planned stay, ask the hospital about cashless.'
              : outsidePeriod
                ? `The treatment date must fall within the policy period (${formatDateShort(from)} – ${formatDateShort(to)}).`
                : dod.trim() && !dodISO
                  ? 'Enter the discharge date as DD-MM-YYYY, or leave it blank.'
                  : dodISO && dodISO < doaISO
                    ? 'The discharge date cannot be before the admission date.'
                    : dodISO && dodISO > today
                      ? 'The discharge date cannot be in the future.'
                      : !(amountValue > 0)
                        ? 'Enter the amount you are claiming.'
                        : '';

  const totalBytes = files.reduce((n, f) => n + f.size, 0);
  const documentsIssue = (() => {
    if (!limits) return '';
    if (!files.length) return 'Add your bills and other documents.';
    if (files.length > limits.max_files) return `Add at most ${limits.max_files} files. Combine pages into one PDF where you can.`;
    for (const f of files) {
      if (!ALLOWED_FILE.test(f.name)) return `"${f.name}" is not a PDF, JPG or PNG file.`;
      if (f.size <= 0) return `"${f.name}" is empty. Choose it again.`;
      if (f.size > limits.max_file_mb * MB) return `"${f.name}" is larger than ${limits.max_file_mb} MB. Upload a smaller scan or photo.`;
      if (!f.type) return 'Choose what each document is.';
    }
    if (totalBytes > limits.max_total_mb * MB) return `Your files add up to more than ${limits.max_total_mb} MB. Upload smaller scans or photos.`;
    if (!files.some((f) => BILL_TYPES.has(f.type))) return 'Add at least one bill (hospital bill or pharmacy bill).';
    return '';
  })();

  const issue = step === 0 ? patientIssue : step === 1 ? treatmentIssue : step === 2 ? documentsIssue : '';

  const addFiles = (picked: Omit<ReimbursementFile, 'type'>[]) => {
    setFiles((prev) => {
      const next = [...prev];
      picked.forEach((p, i) => next.push({ ...p, id: `${Date.now()}-${i}`, type: suggestDocType(next.map((f) => f.type)) }));
      return next;
    });
    setAdding(false);
  };

  const pick = async (source: 'camera' | 'gallery' | 'file') => {
    try {
      if (source === 'file') {
        const res = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/jpeg', 'image/png'], multiple: true, copyToCacheDirectory: true });
        if (!res.canceled) addFiles(res.assets.map((a) => ({ uri: a.uri, name: withExtension(a.name, a.mimeType || ''), mimeType: a.mimeType || 'application/pdf', size: a.size || 0 })));
        return;
      }
      const perm = source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        permissionDeniedAlert(perm.canAskAgain, source === 'camera' ? 'camera' : 'photos', source === 'camera' ? 'photograph your bills' : 'attach your bills');
        return;
      }
      const res = source === 'camera'
        ? await ImagePicker.launchCameraAsync({ quality: 0.7 })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsMultipleSelection: true });
      if (!res.canceled) {
        addFiles((await Promise.all(res.assets.map(shrinkPhoto))).map((a, i) => {
          const mimeType = a.mimeType || 'image/jpeg';
          return { uri: a.uri, name: readablePhotoName(a.fileName, mimeType, source, i), mimeType, size: a.fileSize || 0 };
        }));
      }
    } catch (e) {
      Alert.alert("Couldn't add the file", apiErrorMessage(e, 'Please try again.'));
    }
  };

  const submit = async () => {
    if (!policy || !patient) return;
    setSubmitting(true);
    try {
      const { claim, duplicate } = await submitReimbursementClaim(
        { policyNumber: policy.policy_number, patientId: patient.id, hospitalName: hospital, admissionDate: doaISO, dischargeDate: dodISO, diagnosis, benefit: benefit || undefined, amount },
        files
      );
      // Picked files are copies in the app cache: remove them, and the draft, once sent.
      leaving.current = true;
      await clearDraft();
      await Promise.all(files.map((f) => FileSystem.deleteAsync(f.uri, { idempotent: true }).catch(() => {})));
      const ref = claim?.reference ? ` · ${claim.reference}` : '';
      const view = () => (claim ? navigation.replace('ClaimDetail', { claim, kind: 'reimbursement' }) : navigation.goBack());
      Alert.alert(
        duplicate ? `Already sent${ref}` : `Submitted to your broker${ref}`,
        duplicate
          ? 'You sent this claim before. Your broker already has it; follow its status in Claims.'
          : 'Your broker will file it with the insurer. Follow it in Claims; they may email you if the insurer needs anything else.',
        [{ text: 'View claim', onPress: view }],
        { cancelable: false }
      );
    } catch (e) {
      Alert.alert('Your claim could not be sent', apiErrorMessage(e, 'Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const benefitLabel = modular?.benefits.find((b) => b.code === benefit)?.label;
  const typeLabel = (key: string) => docTypes.find((d) => d.key === key)?.label ?? key;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close" onPress={() => navigation.goBack()} style={styles.closeBtn}><Text style={styles.closeBtnText}>✕</Text></TouchableOpacity>
        <Text style={styles.headerTitle}>Claim Reimbursement</Text>
        <View style={{ width: 36 }} />
      </View>

      <View style={styles.stepsRow}>
        {STEPS.map((s, i) => (
          <React.Fragment key={s}>
            <View style={styles.stepItem}>
              <View style={[styles.stepCircle, i < step && styles.stepCircleDone, i === step && styles.stepCircleActive]}>
                <Text style={[styles.stepNum, i <= step && styles.stepNumActive]}>{i < step ? '✓' : i + 1}</Text>
              </View>
              <Text style={[styles.stepLabel, i === step && styles.stepLabelActive]}>{s}</Text>
            </View>
            {i < STEPS.length - 1 && <View style={[styles.stepLine, i < step && styles.stepLineDone]} />}
          </React.Fragment>
        ))}
      </View>

      <KeyboardAware>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {!options && !loadError && <ActivityIndicator color={Colors.primary} style={{ marginTop: Spacing.xxl }} />}
          {loadError && (
            <View style={styles.center}>
              <Text style={styles.warn}>{loadError}</Text>
              <Button label="Try again" onPress={load} variant="outline" />
            </View>
          )}

          {options && restored && (
            <View style={styles.restored}>
              <Text style={styles.restoredText}>We kept the claim you hadn't sent yet. Check it and carry on.</Text>
            </View>
          )}

          {options && step === 0 && (
            <View>
              <Text style={styles.stepTitle}>Who was treated?</Text>
              <Text style={styles.stepSubtitle}>Paid the hospital, clinic or pharmacy yourself? Send your bills here and Way2Wealth files the claim with the insurer.</Text>

              <View style={styles.note}>
                <Icon name="hospital" size={18} color={Colors.sapphire} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.noteTitle}>At a network hospital? Show your e-card at the desk.</Text>
                  <Text style={styles.noteText}>Cashless treatment is arranged by the hospital with your insurer; you don't need to file anything here.</Text>
                  <TouchableOpacity onPress={() => navigation.navigate('Main', { screen: 'Hospitals' })}><Text style={styles.link}>Find hospitals</Text></TouchableOpacity>
                </View>
              </View>

              {!policies.length ? (
                <Text style={styles.warn}>We couldn't find a health policy you can claim on here. Contact your broker from Help.</Text>
              ) : (
                <>
                  <Text style={styles.fieldLabel}>POLICY</Text>
                  {policies.map((p) => {
                    const active = p.policy_number === policy?.policy_number;
                    return (
                      <TouchableOpacity key={p.policy_number} style={[styles.optionCard, active && styles.optionCardActive]} onPress={() => choosePolicy(p.policy_number)}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.optionTitle}>{policyDisplayName(named(p))}</Text>
                          <Text style={styles.optionSub}>
                            {/* The product name only when it isn't the same as the title ("OPD" / "OPD"). */}
                            {p.name && p.name.trim().toLowerCase() !== policyDisplayName(named(p)).toLowerCase() ? `${p.name} · ` : ''}
                            {p.policy_number}
                            {p.modular?.option ? ` · Option: ${p.modular.option}` : ''}
                          </Text>
                        </View>
                        <View style={[styles.radio, active && styles.radioActive]}>{active && <View style={styles.radioDot} />}</View>
                      </TouchableOpacity>
                    );
                  })}

                  <Text style={[styles.fieldLabel, { marginTop: Spacing.base }]}>PATIENT</Text>
                  <View style={styles.chipRow}>
                    {patients.map((m) => {
                      const active = m.id === patient?.id;
                      return (
                        <TouchableOpacity key={m.id} style={[styles.chip, active && styles.chipActive]} onPress={() => setPatientId(m.id)}>
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>{titleCase(m.name)} ({m.relation})</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  <Text style={styles.cardNo}>Card number: {patient?.card_no || 'Not on file. Your broker will add it.'}</Text>
                </>
              )}
            </View>
          )}

          {options && step === 1 && (
            <View>
              <Text style={styles.stepTitle}>Treatment</Text>
              <Text style={styles.stepSubtitle}>Where you were treated and what you paid.</Text>

              {modular && (
                <>
                  <Text style={styles.fieldLabel}>WHAT IS THE CLAIM FOR?</Text>
                  {modular.benefits?.length ? (
                    modular.benefits.map((b) => {
                      const active = b.code === benefit;
                      return (
                        <TouchableOpacity key={b.code} style={[styles.optionCard, active && styles.optionCardActive]} onPress={() => setBenefit(b.code)}>
                          <View style={{ flex: 1 }}>
                            <Text style={styles.optionTitle}>{b.label}</Text>
                            {!!b.limit && <Text style={styles.optionSub}>Limit {formatINR(b.limit)}</Text>}
                          </View>
                          <View style={[styles.radio, active && styles.radioActive]}>{active && <View style={styles.radioDot} />}</View>
                        </TouchableOpacity>
                      );
                    })
                  ) : (
                    <Text style={styles.warn}>Your modular plan could not be confirmed. Please contact your HR team or broker.</Text>
                  )}
                  <View style={{ height: Spacing.base }} />
                </>
              )}

              <Input label="Hospital or clinic" value={hospital} onChangeText={setHospital} placeholder="e.g. Apollo Clinic, Adyar" maxLength={200} />
              <Input label="Illness or treatment" value={diagnosis} onChangeText={setDiagnosis} placeholder="e.g. Fever consultation and blood tests" maxLength={500} />
              <View style={styles.row2}>
                <View style={{ flex: 1 }}><Input label="Admission / treatment date" value={doa} onChangeText={setDoa} placeholder="DD-MM-YYYY" maxLength={10} error={outsidePeriod ? 'Outside your policy period' : undefined} /></View>
                <View style={{ flex: 1 }}><Input label="Discharge date" value={dod} onChangeText={setDod} placeholder="DD-MM-YYYY" maxLength={10} hint="Blank if not admitted (OPD)" /></View>
              </View>
              {!!(from && to) && <Text style={styles.periodNote}>Your policy period is {formatDateShort(from)} – {formatDateShort(to)}. The treatment date must fall within it.</Text>}
              <Input label="Amount you are claiming (₹)" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="e.g. 3500" />
            </View>
          )}

          {options && step === 2 && limits && (
            <View>
              <Text style={styles.stepTitle}>Claim form and documents</Text>
              <Text style={styles.stepSubtitle}>PDF, JPG or PNG. Up to {limits.max_files} files, {limits.max_file_mb} MB each, {limits.max_total_mb} MB in total.</Text>

              <View style={styles.formBox}>
                {policy?.claim_form_url ? (
                  <>
                    <Text style={styles.noteText}>Download the claim form, fill it in, sign it, and add it below as "Claim form".</Text>
                    <TouchableOpacity onPress={() => openDocument(policy.claim_form_url!)}><Text style={styles.link}>Download claim form</Text></TouchableOpacity>
                  </>
                ) : (
                  <Text style={styles.noteText}>Your policy's claim form isn't in the app yet. Ask your broker for it (Help → Communication & Escalation), and add the signed form when you have it.</Text>
                )}
              </View>

              {files.map((f) => (
                <View key={f.id} style={styles.fileCard}>
                  <View style={styles.fileHead}>
                    {f.mimeType.startsWith('image/') ? <Image source={{ uri: f.uri }} style={styles.thumb} /> : <View style={[styles.thumb, styles.pdf]}><Text style={styles.pdfText}>PDF</Text></View>}
                    <View style={{ flex: 1 }}>
                      <Text style={styles.fileName} numberOfLines={1}>{f.name}</Text>
                      <Text style={styles.fileMeta}>{sizeText(f.size)} · {typeLabel(f.type)}</Text>
                    </View>
                    <TouchableOpacity onPress={() => setFiles((p) => p.filter((x) => x.id !== f.id))} hitSlop={10}><Text style={styles.remove}>Remove</Text></TouchableOpacity>
                  </View>
                  <Text style={styles.fileAsk}>What is this document?</Text>
                  <View style={styles.typeRow}>
                    {docTypes.map((d) => (
                      <TouchableOpacity key={d.key} style={[styles.typeChip, f.type === d.key && styles.typeChipActive]} onPress={() => setFiles((p) => p.map((x) => (x.id === f.id ? { ...x, type: d.key } : x)))}>
                        <Text style={[styles.typeChipText, f.type === d.key && styles.chipTextActive]}>{d.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ))}

              {adding ? (
                <View style={styles.sources}>
                  {([['camera', 'Camera'], ['gallery', 'Gallery'], ['file', 'PDF / file']] as const).map(([k, label]) => (
                    <TouchableOpacity key={k} style={styles.source} onPress={() => pick(k)}>
                      <Text style={styles.sourceText}>{label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : (
                <TouchableOpacity style={styles.addBtn} onPress={() => setAdding(true)}>
                  <Icon name="plus" size={18} color={Colors.rose} />
                  <Text style={styles.addText}>Add documents</Text>
                </TouchableOpacity>
              )}
              <Text style={styles.fileMeta}>{files.length} file{files.length === 1 ? '' : 's'} · {sizeText(totalBytes)}</Text>

              <View style={styles.checklist}>
                {[
                  'Final hospital bill and payment receipt (needed), or pharmacy bills for OPD',
                  'Discharge summary, if you were admitted',
                  'Prescriptions and test reports',
                  'Cancelled cheque or bank passbook, so the insurer can pay you',
                ].map((t) => (
                  <View key={t} style={styles.checkRow}>
                    <View style={styles.checkDot} />
                    <Text style={styles.checkText}>{t}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {options && step === 3 && policy && patient && (
            <View>
              <Text style={styles.stepTitle}>Review & send</Text>
              <Text style={styles.stepSubtitle}>Your broker files this claim with {insurerName(policy.payer || policy.insurer) || 'the insurer'}.</Text>
              <View style={styles.reviewCard}>
                <Row label="Policy" value={`${policyDisplayName(named(policy))} · ${policy.policy_number}`} />
                <Row label="Patient" value={`${titleCase(patient.name)} (${patient.relation})`} />
                {!!benefitLabel && <Row label="Claim for" value={benefitLabel} />}
                <Row label="Hospital / clinic" value={hospital.trim()} />
                <Row label="Illness / treatment" value={diagnosis.trim()} />
                <Row label="Treatment date" value={formatDateShort(doaISO)} />
                {!!dodISO && <Row label="Discharge" value={formatDateShort(dodISO)} />}
                <Row label="Amount" value={formatINR(amountValue)} />
                <Row label="Documents" value={`${files.length} file${files.length === 1 ? '' : 's'} · ${sizeText(totalBytes)}`} />
              </View>
              <View style={styles.disclaimer}>
                <View style={styles.disclaimerDot} />
                <Text style={styles.disclaimerText}>By sending, you confirm the information and documents are accurate. Status updates from your broker show in Claims.</Text>
              </View>
            </View>
          )}
        </ScrollView>

        {options && !!issue && <Text style={[styles.footerHint, tried && styles.footerIssue]} accessibilityLiveRegion={tried ? 'polite' : 'none'}>{issue}</Text>}
        {options && policies.length > 0 && (
          <View style={styles.footer}>
            {step > 0 && <Button label="Back" onPress={() => { setTried(false); setStep((s) => s - 1); }} variant="outline" style={styles.footerBack} />}
            {step < STEPS.length - 1 ? (
              <Button label="Continue →" onPress={() => { if (issue) { setTried(true); return; } setTried(false); setAdding(false); setStep((s) => s + 1); }} style={issue ? { ...styles.footerNext, opacity: 0.6 } : styles.footerNext} />
            ) : (
              <Button label="Send to broker" onPress={submit} loading={submitting} style={styles.footerNext} />
            )}
          </View>
        )}
      </KeyboardAware>
    </SafeAreaView>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.reviewRow}>
      <Text style={styles.reviewLabel}>{label}</Text>
      <Text style={styles.reviewValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  periodNote: { fontSize: Typography.xs, color: Colors.textSecondary, lineHeight: 17, marginTop: -Spacing.sm, marginBottom: Spacing.base },
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.base, paddingVertical: Spacing.md, backgroundColor: Colors.white },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center' },
  closeBtnText: { fontSize: Typography.md, color: Colors.textPrimary },
  headerTitle: { fontSize: Typography.md, fontWeight: '700', color: Colors.textPrimary },
  stepsRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.base, paddingVertical: Spacing.base, backgroundColor: Colors.white, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  stepItem: { alignItems: 'center', width: 68 },
  stepCircle: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.white },
  stepCircleActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  stepCircleDone: { backgroundColor: Colors.success, borderColor: Colors.success },
  stepNum: { fontSize: Typography.xs, fontWeight: '700', color: Colors.textTertiary },
  stepNumActive: { color: Colors.white },
  stepLabel: { fontSize: Typography.xs, color: Colors.textTertiary, marginTop: 4, fontWeight: '500' },
  stepLabelActive: { color: Colors.primary, fontWeight: '700' },
  stepLine: { flex: 1, height: 1.5, backgroundColor: Colors.border, marginBottom: 18 },
  stepLineDone: { backgroundColor: Colors.success },
  scroll: { padding: Spacing.lg, paddingBottom: 40 },
  restored: { backgroundColor: Colors.tealLight, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.base },
  restoredText: { fontSize: Typography.xs, color: Colors.textPrimary, fontWeight: '600' },
  center: { alignItems: 'center', gap: Spacing.base, marginTop: Spacing.xxl },
  stepTitle: { fontSize: Typography.xxl, fontWeight: '800', color: Colors.textPrimary },
  stepSubtitle: { fontSize: Typography.sm, color: Colors.textSecondary, marginTop: 4, marginBottom: Spacing.lg, lineHeight: 20 },
  warn: { color: Colors.error, marginBottom: Spacing.base, fontSize: Typography.sm, lineHeight: 20 },
  note: { flexDirection: 'row', gap: Spacing.sm, backgroundColor: '#EAF2FC', borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.lg },
  noteTitle: { fontSize: Typography.sm, fontWeight: '700', color: Colors.textPrimary },
  noteText: { fontSize: Typography.xs, color: Colors.textSecondary, lineHeight: 17, marginTop: 2 },
  link: { color: Colors.accent, fontWeight: '700', fontSize: Typography.sm, marginTop: Spacing.sm },
  fieldLabel: { fontSize: Typography.xs, fontWeight: '600', color: Colors.textSecondary, marginBottom: Spacing.sm, textTransform: 'uppercase', letterSpacing: 0.6 },
  optionCard: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, marginBottom: Spacing.sm, borderWidth: 1.5, borderColor: Colors.divider, ...Shadow.xs },
  optionCardActive: { borderColor: Colors.primary },
  optionTitle: { fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary },
  optionSub: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2 },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  radioActive: { borderColor: Colors.primary },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: Colors.primary },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginBottom: Spacing.sm },
  chip: { paddingHorizontal: Spacing.base, paddingVertical: 9, borderRadius: Radius.full, backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.border },
  chipActive: { backgroundColor: Colors.navy, borderColor: Colors.navy },
  chipText: { fontSize: Typography.sm, fontWeight: '600', color: Colors.textSecondary },
  chipTextActive: { color: Colors.white },
  cardNo: { fontSize: Typography.xs, color: Colors.textTertiary },
  row2: { flexDirection: 'row', gap: Spacing.sm },
  formBox: { backgroundColor: Colors.goldLight, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.base },
  fileCard: { backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.md, marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.divider, ...Shadow.xs },
  fileHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  thumb: { width: 40, height: 40, borderRadius: Radius.sm, backgroundColor: Colors.surface },
  pdf: { alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.softRose },
  pdfText: { fontSize: 10, fontWeight: '800', color: Colors.rose },
  fileName: { fontSize: Typography.sm, fontWeight: '700', color: Colors.textPrimary },
  fileMeta: { fontSize: Typography.xs, color: Colors.textTertiary, marginTop: 2 },
  remove: { color: Colors.rose, fontWeight: '700', fontSize: Typography.xs },
  fileAsk: { fontSize: Typography.xs, fontWeight: '600', color: Colors.textSecondary, marginTop: Spacing.md, marginBottom: Spacing.xs },
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  typeChip: { paddingHorizontal: Spacing.md, paddingVertical: 6, borderRadius: Radius.full, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  typeChipActive: { backgroundColor: Colors.rose, borderColor: Colors.rose },
  typeChipText: { fontSize: Typography.xs, fontWeight: '600', color: Colors.textSecondary },
  sources: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.sm },
  source: { flex: 1, alignItems: 'center', paddingVertical: 12, borderRadius: Radius.md, backgroundColor: Colors.lavender },
  sourceText: { fontSize: Typography.xs, fontWeight: '700', color: Colors.primary },
  addBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 12, borderRadius: Radius.md, borderWidth: 1.5, borderColor: Colors.rose, borderStyle: 'dashed', marginTop: Spacing.sm },
  addText: { color: Colors.rose, fontWeight: '800', fontSize: Typography.sm },
  checklist: { marginTop: Spacing.lg, gap: Spacing.sm },
  checkRow: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'flex-start' },
  checkDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.rose, marginTop: 6 },
  checkText: { flex: 1, fontSize: Typography.xs, color: Colors.textSecondary, lineHeight: 17 },
  reviewCard: { backgroundColor: Colors.white, borderRadius: Radius.lg, padding: Spacing.base, borderWidth: 1, borderColor: Colors.divider },
  reviewRow: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.base, paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.divider },
  reviewLabel: { fontSize: Typography.sm, color: Colors.textSecondary },
  reviewValue: { flex: 1, fontSize: Typography.sm, fontWeight: '700', color: Colors.textPrimary, textAlign: 'right' },
  disclaimer: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.base, alignItems: 'flex-start' },
  disclaimerDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.textTertiary, marginTop: 6 },
  disclaimerText: { flex: 1, fontSize: Typography.xs, color: Colors.textTertiary, lineHeight: 17 },
  footer: { flexDirection: 'row', gap: Spacing.md, padding: Spacing.base, backgroundColor: Colors.white, borderTopWidth: 1, borderTopColor: Colors.divider },
  footerBack: { flex: 1 },
  footerHint: { backgroundColor: Colors.surface, color: Colors.textSecondary, fontSize: Typography.sm, fontWeight: '600', paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm, textAlign: 'center' },
  footerIssue: { backgroundColor: Colors.softRose, color: Colors.rose, fontSize: Typography.sm, fontWeight: '600', paddingHorizontal: Spacing.base, paddingVertical: Spacing.sm, textAlign: 'center' },
  footerNext: { flex: 2 },
});

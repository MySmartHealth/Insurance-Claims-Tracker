import React, { useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import KeyboardAware from '../../components/KeyboardAware';
import { openEmail } from '../../utils/links';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Colors, Spacing, Typography, Radius, Shadow } from '../../theme';
import Icon from '../../components/Icon';
import ScreenHero from '../../components/ScreenHero';
import { FAQ } from '../../data/faq';
import { askConcierge } from '../../services/member';
import { apiErrorMessage } from '../../services/api';
import { BRAND } from '../../config/brand';
import { useAuthStore } from '../../store/useAuthStore';

interface Msg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

export default function HelpScreen() {
  const navigation = useNavigation<any>();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<number | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const conversationId = useRef<string | null>(null);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const aiChat = useAuthStore((s) => s.features.ai_chat) !== false;

  const results = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return FAQ;
    return FAQ.filter((f) => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q) || f.tags.some((t) => t.includes(q)));
  }, [search]);

  const send = async (text?: string) => {
    const message = (text ?? draft).trim();
    if (!message || sending) return;
    setDraft('');
    setMessages((m) => [...m, { id: `u-${Date.now()}`, role: 'user', text: message }]);
    setSending(true);
    try {
      const res = await askConcierge(message, conversationId.current);
      if (res.conversation_id) conversationId.current = String(res.conversation_id);
      setMessages((m) => [...m, { id: `a-${Date.now()}`, role: 'assistant', text: res.reply }]);
    } catch (error) {
      setMessages((m) => [...m, { id: `e-${Date.now()}`, role: 'assistant', text: `Could not reach the concierge: ${apiErrorMessage(error)}` }]);
    } finally {
      setSending(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <ScreenHero title="Help & FAQ" subtitle="Quick answers about your e-card, claims, cover and more" spot="search" tone="gold" compact onBack={() => navigation.goBack()} />

      <KeyboardAware>
        <ScrollView ref={scrollRef} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.search}>
            <Icon name="search" size={20} color={Colors.textTertiary} />
            <TextInput style={styles.searchInput} placeholder="Search questions..." placeholderTextColor={Colors.textTertiary} value={search} onChangeText={setSearch} />
          </View>

          {results.map((f, i) => {
            const idx = FAQ.indexOf(f);
            const expanded = open === idx;
            return (
              <TouchableOpacity key={f.q} style={styles.faq} onPress={() => setOpen(expanded ? null : idx)} activeOpacity={0.8}>
                <View style={styles.faqHead}>
                  <Text style={styles.faqQ}>{f.q}</Text>
                  <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.textTertiary} />
                </View>
                {expanded && <Text style={styles.faqA}>{f.a}</Text>}
              </TouchableOpacity>
            );
          })}
          {!results.length && (
            <Text style={styles.none}>No matching questions. Try a different search{aiChat ? ', or ask the concierge below' : ''}.</Text>
          )}

          {aiChat && (
          <View style={styles.conciergeHead}>
            <View style={styles.conciergeIcon}><Icon name="pulse" size={18} color={Colors.white} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.conciergeTitle}>Ask the Care Concierge</Text>
              <Text style={styles.conciergeSub}>Ask about your cover, a claim or a benefit in your own words.</Text>
            </View>
          </View>
          )}
          {aiChat && !messages.length && (
            <View style={styles.suggestions}>
              {['How much cover do I have left?', 'Is my parent covered?', 'What documents do I need for reimbursement?'].map((s) => (
                <TouchableOpacity key={s} style={styles.suggestion} onPress={() => send(s)}>
                  <Text style={styles.suggestionText}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          {messages.map((m) => (
            <View key={m.id} style={[styles.bubble, m.role === 'user' ? styles.bubbleUser : styles.bubbleBot]}>
              <Text style={[styles.bubbleText, m.role === 'user' && { color: Colors.white }]}>{m.text}</Text>
            </View>
          ))}
          {sending && <ActivityIndicator color={Colors.primary} style={{ alignSelf: 'flex-start', margin: Spacing.sm }} />}

          <View style={styles.contact}>
            <Text style={styles.contactTitle}>Still need help?</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Escalation')}><Text style={styles.link}>View escalation contacts</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => openEmail(BRAND.supportEmail)}><Text style={styles.link}>{BRAND.supportEmail}</Text></TouchableOpacity>
          </View>
        </ScrollView>

        {aiChat && (
        <View style={styles.composer}>
          <TextInput style={styles.composerInput} placeholder="Type your question..." placeholderTextColor={Colors.textTertiary} value={draft} onChangeText={setDraft} onSubmitEditing={() => send()} returnKeyType="send" />
          <TouchableOpacity style={[styles.sendBtn, (!draft.trim() || sending) && { opacity: 0.5 }]} onPress={() => send()} disabled={!draft.trim() || sending} accessibilityRole="button" accessibilityLabel="Send" accessibilityState={{ disabled: !draft.trim() || sending }}>
            <Text style={styles.sendText}>↑</Text>
          </TouchableOpacity>
        </View>
        )}
      </KeyboardAware>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.base },
  title: { fontSize: Typography.lg, fontWeight: '800', color: Colors.textPrimary },
  subtitle: { fontSize: Typography.xs, color: Colors.textSecondary, marginTop: 2 },
  scroll: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xl },
  search: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, backgroundColor: Colors.white, borderRadius: Radius.lg, borderWidth: 1.5, borderColor: Colors.border, paddingHorizontal: Spacing.base, height: 48, marginBottom: Spacing.md },
  searchInput: { flex: 1, fontSize: Typography.base, color: Colors.textPrimary },
  faq: { backgroundColor: Colors.white, borderRadius: Radius.md, borderWidth: 1, borderColor: Colors.divider, padding: Spacing.base, marginBottom: Spacing.sm },
  faqHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  faqQ: { flex: 1, fontSize: Typography.base, fontWeight: '700', color: Colors.textPrimary },
  faqA: { fontSize: Typography.sm, color: Colors.textSecondary, lineHeight: 21, marginTop: Spacing.sm },
  none: { color: Colors.textTertiary, fontSize: Typography.sm, textAlign: 'center', padding: Spacing.lg },
  conciergeHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginTop: Spacing.xl, marginBottom: Spacing.md },
  conciergeIcon: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.rose, alignItems: 'center', justifyContent: 'center' },
  conciergeTitle: { fontSize: Typography.base, fontWeight: '800', color: Colors.textPrimary },
  conciergeSub: { fontSize: Typography.xs, color: Colors.textSecondary },
  suggestions: { gap: Spacing.sm, marginBottom: Spacing.sm },
  suggestion: { backgroundColor: Colors.lavender, borderRadius: Radius.full, paddingHorizontal: Spacing.base, paddingVertical: 10, alignSelf: 'flex-start' },
  suggestionText: { color: Colors.primary, fontWeight: '600', fontSize: Typography.sm },
  bubble: { maxWidth: '85%', borderRadius: Radius.lg, padding: Spacing.md, marginBottom: Spacing.sm },
  bubbleUser: { alignSelf: 'flex-end', backgroundColor: Colors.primary, borderBottomRightRadius: 4 },
  bubbleBot: { alignSelf: 'flex-start', backgroundColor: Colors.white, borderWidth: 1, borderColor: Colors.divider, borderBottomLeftRadius: 4, ...Shadow.xs },
  bubbleText: { fontSize: Typography.sm, color: Colors.textPrimary, lineHeight: 20 },
  contact: { marginTop: Spacing.xl, alignItems: 'center', gap: 4 },
  contactTitle: { fontSize: Typography.xs, color: Colors.textTertiary },
  link: { color: Colors.accent, fontWeight: '700', fontSize: Typography.sm },
  composer: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.md, backgroundColor: Colors.white, borderTopWidth: 1, borderTopColor: Colors.divider },
  composerInput: { flex: 1, backgroundColor: Colors.surface, borderRadius: Radius.full, paddingHorizontal: Spacing.base, paddingVertical: 11, fontSize: Typography.base, color: Colors.textPrimary },
  sendBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  sendText: { color: Colors.white, fontSize: Typography.lg, fontWeight: '800' },
});

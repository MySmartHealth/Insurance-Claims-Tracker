import React, { useEffect, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, StyleProp, View, ViewStyle } from 'react-native';

/**
 * Keeps the focused field and any sticky footer above the on-screen keyboard.
 *
 * Android runs edge-to-edge (SDK 55), so adjustResize no longer shrinks the
 * window, and KeyboardAvoidingView's frame maths leaves a stale ~200px gap under
 * the footer after the keyboard closes. On Android we pad by the keyboard height
 * from the show/hide events instead; the wrapper must reach the bottom of the
 * screen (no bottom safe-area edge), which is how every form screen lays out.
 */
export default function KeyboardAware({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const [inset, setInset] = useState(0);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const show = Keyboard.addListener('keyboardDidShow', (e) => setInset(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setInset(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  if (Platform.OS === 'ios') {
    return (
      <KeyboardAvoidingView behavior="padding" style={[{ flex: 1 }, style]}>
        {children}
      </KeyboardAvoidingView>
    );
  }
  return <View style={[{ flex: 1, paddingBottom: inset }, style]}>{children}</View>;
}

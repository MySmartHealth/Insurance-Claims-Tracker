import { useEffect, useRef } from 'react';
import { Alert } from 'react-native';

// Closing a form (✕, back gesture or back button) with something filled in asks before
// throwing it away. Call the returned allowLeave() once the form has been sent.
export default function useConfirmDiscard(navigation: any, dirty: boolean, title: string, message: string) {
  const leaving = useRef(false);
  useEffect(
    () =>
      navigation.addListener('beforeRemove', (e: any) => {
        if (leaving.current || !dirty) return;
        e.preventDefault();
        Alert.alert(title, message, [
          { text: 'Keep editing', style: 'cancel' },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => {
              leaving.current = true;
              navigation.dispatch(e.data.action);
            },
          },
        ]);
      }),
    [navigation, dirty, title, message]
  );
  return () => {
    leaving.current = true;
  };
}

import React, { useState } from 'react';
import { Platform, View } from 'react-native';
import { router } from 'expo-router';
import * as LocalAuthentication from 'expo-local-authentication';
import { Fingerprint as FingerprintIcon } from 'lucide-react-native';
import { Button, Card, CheckList, FlowScreen, ResultCard, T, api, color, space } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';

export default function FingerprintSetup() {
  const status = useApi<{ enabled: boolean }>('/c/fingerprint');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const enable = async () => {
    setBusy(true);
    setErr(null);
    try {
      // Use the phone's real biometric prompt when available; the web preview skips it.
      if (Platform.OS !== 'web') {
        const has = await LocalAuthentication.hasHardwareAsync();
        const enrolled = has && (await LocalAuthentication.isEnrolledAsync());
        if (enrolled) {
          const r = await LocalAuthentication.authenticateAsync({ promptMessage: 'Confirm to enable biometric payments' });
          if (!r.success) {
            setErr('Biometric check was cancelled');
            return;
          }
        }
      }
      await api.post('/c/fingerprint', { enabled: true });
      status.reload();
    } finally {
      setBusy(false);
    }
  };

  if (status.data?.enabled)
    return (
      <FlowScreen title="Fingerprint Payments" onBack={() => router.back()}>
        <ResultCard title="Fingerprint Payments Enabled" body="You can now approve UPI payments using your device fingerprint or Face ID. Concept demo: the UPI PIN pad is still shown for payments." action="Done" onAction={() => router.back()} />
        <Button
          title="Turn off"
          kind="ghost"
          onPress={async () => {
            await api.post('/c/fingerprint', { enabled: false });
            status.reload();
          }}
        />
      </FlowScreen>
    );

  return (
    <FlowScreen title="Set Up Fingerprint Payments" onBack={() => router.back()} footer={<Button title="Continue" loading={busy} onPress={enable} />}>
      <Card style={{ alignItems: 'center' }}>
        <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: color.cyanTint, alignItems: 'center', justifyContent: 'center' }}>
          <FingerprintIcon size={56} color={color.cyanInk} strokeWidth={1.25} />
        </View>
        <T size="xl" weight="semibold" align="center" style={{ marginTop: space[4] }}>
          Super Secure Payments with Fingerprint
        </T>
      </Card>
      <Card>
        <CheckList items={['Use your fingerprint or Face ID to approve UPI payments', 'Faster and more secure than typing a PIN in public', 'Works with your linked bank accounts']} />
      </Card>
      {err ? (
        <T size="sm" color={color.danger} align="center">
          {err}
        </T>
      ) : null}
    </FlowScreen>
  );
}

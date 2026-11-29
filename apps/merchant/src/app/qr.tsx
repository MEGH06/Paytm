import React from 'react';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import { Package, Share2 } from 'lucide-react-native';
import { Button, PaytmWordmark, T, TopBar, color, radius, shadow, space } from '@paytm-clone/ui';
import { useSoundbox } from '../lib/soundbox';

export default function MyQr() {
  const insets = useSafeAreaInsets();
  const { home } = useSoundbox();
  const m = home?.merchant;
  const uri = m ? `upi://pay?pa=${m.upiId}&pn=${encodeURIComponent(m.name)}&mc=5411&cu=INR` : 'upi://pay';

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar title="My QR" subtitle="Accept payments from all UPI apps" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space[4], alignItems: 'center', paddingBottom: insets.bottom + space[8] }}>
        {/* Standee */}
        <View style={styles.standee}>
          <View style={styles.standeeTop}>
            <PaytmWordmark height={26} onDark />
            <T size="sm" weight="semibold" color="#FFFFFF">
              Accepted Here
            </T>
          </View>
          <T size="sm" weight="medium" color={color.textSecondary} align="center" style={{ marginTop: space[4] }}>
            Scan & Pay using any UPI App
          </T>
          <View style={styles.qr}>
            <QRCode value={uri} size={208} color="#000000" />
          </View>
          <T size="lg" weight="semibold" align="center">
            {m?.name}
          </T>
          <T size="sm" color={color.textSecondary} align="center">
            UPI ID: {m?.upiId}
          </T>
          <View style={styles.standeeFoot}>
            <T size="sm" weight="bold" color={color.navy} style={{ fontStyle: 'italic' }}>
              BHIM UPI
            </T>
            <View style={{ width: 1, height: 14, backgroundColor: color.hairline }} />
            <PaytmWordmark height={14} />
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: space[3], marginTop: space[5], alignSelf: 'stretch' }}>
          <Button
            title="Share payment link"
            kind="secondary"
            Icon={Share2}
            style={{ flex: 1 }}
            onPress={() => Share.share({ message: `Pay ${m?.name} using any UPI app: ${uri}` }).catch(() => {})}
          />
        </View>
        <Button title="Order a new QR standee" kind="ghost" Icon={Package} style={{ alignSelf: 'stretch', marginTop: space[2] }} onPress={() => router.push('/order-standee')} />
        <T size="xs" color={color.textMuted} align="center" style={{ marginTop: space[3] }}>
          Customers can scan this code with any UPI app. Payments land here and are announced on your Soundbox.
        </T>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  standee: { width: 300, backgroundColor: color.surface, borderRadius: radius.lg, overflow: 'hidden', alignItems: 'center', paddingBottom: space[4], ...shadow.float },
  standeeTop: { alignSelf: 'stretch', alignItems: 'center', backgroundColor: color.cyan, paddingVertical: space[3] },
  qr: { padding: space[3], marginVertical: space[3], backgroundColor: '#FFFFFF' },
  standeeFoot: { flexDirection: 'row', alignItems: 'center', gap: space[3], marginTop: space[4] },
});

import React, { useMemo, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { CameraView, scanFromURLAsync, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleCheck, Contact, Flashlight, Image as ImageIcon, QrCode, X } from 'lucide-react-native';
import { Avatar, T, api, color, radius, space } from '@paytm-clone/ui';
import type { CustomerHome, Party } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';
import { encodeParty, parseUpiQr } from '../lib/pay';

export default function Scan() {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [phone, setPhone] = useState('');
  const handled = useRef(false);
  const { data } = useApi<CustomerHome>('/c/home');
  const cameraAvailable = Platform.OS !== 'web' && permission?.granted;

  const recents = useMemo(() => (data?.recentPeople || []).slice(0, 8), [data]);

  const openPayee = async (upiId: string, name?: string, amount?: string) => {
    if (handled.current) return;
    handled.current = true;
    try {
      const r = await api.get<{ party: Party }>(`/c/resolve?upi=${encodeURIComponent(upiId)}&name=${encodeURIComponent(name || '')}`);
      router.replace({ pathname: '/amount', params: { to: encodeParty(r.party), amount: amount || '', method: 'scan' } });
    } catch {
      handled.current = false;
    }
  };

  const [galleryMsg, setGalleryMsg] = useState<string | null>(null);
  const fromGallery = async () => {
    setGalleryMsg(null);
    const pick = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 1 });
    if (pick.canceled || !pick.assets?.[0]) return;
    try {
      const found = await scanFromURLAsync(pick.assets[0].uri, ['qr']);
      const q = found.map((f) => parseUpiQr(f.data)).find(Boolean);
      if (q) openPayee(q.upiId, q.name, q.amount);
      else setGalleryMsg('No UPI QR code found in that image');
    } catch {
      setGalleryMsg('Could not read a QR code from that image');
    }
  };

  const onScanned = ({ data: raw }: { data: string }) => {
    const q = parseUpiQr(raw);
    if (q) openPayee(q.upiId, q.name, q.amount);
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.black }}>
      {cameraAvailable ? (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          enableTorch={torch}
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={onScanned}
        />
      ) : null}

      {/* Title */}
      <View style={[styles.top, { paddingTop: insets.top + space[3] }]}>
        <T size="lg" weight="semibold" color="#FFFFFF" align="center" style={{ flex: 1 }}>
          Scan Any QR Code
        </T>
        <Pressable onPress={() => router.back()} style={styles.close} hitSlop={10}>
          <X size={16} color="#FFFFFF" strokeWidth={2.5} />
        </Pressable>
      </View>

      {/* Viewfinder: dot grid as on Paytm */}
      <View style={styles.finder}>
        {!cameraAvailable ? <DotGrid /> : null}
        {!cameraAvailable ? (
          <View style={styles.noCam}>
            {Platform.OS !== 'web' && permission && !permission.granted ? (
              <Pressable onPress={requestPermission} style={styles.allow}>
                <T size="md" weight="semibold" color={color.navy}>
                  Allow camera to scan
                </T>
              </Pressable>
            ) : null}
            <Pressable onPress={() => openPayee('sharmakirana@ptys', 'Sharma Kirana Store')} style={styles.demoScan}>
              <QrCode size={16} color="#FFFFFF" strokeWidth={1.75} />
              <T size="sm" weight="medium" color="#FFFFFF">
                Pay Sharma Kirana Store again
              </T>
            </Pressable>
          </View>
        ) : null}
        <View style={styles.sideButtons}>
          <SideButton onPress={() => setTorch((t) => !t)} label="" active={torch}>
            <Flashlight size={18} color="#FFFFFF" strokeWidth={1.75} />
          </SideButton>
          <SideButton label="Scan from Gallery" onPress={fromGallery}>
            <ImageIcon size={18} color="#FFFFFF" strokeWidth={1.75} />
          </SideButton>
          <SideButton label="My QR" onPress={() => router.push('/profile')}>
            <QrCode size={18} color="#FFFFFF" strokeWidth={1.75} />
          </SideButton>
        </View>
      </View>

      {galleryMsg ? (
        <View style={styles.galleryMsg}>
          <T size="sm" weight="medium" color="#FFFFFF">
            {galleryMsg}
          </T>
        </View>
      ) : null}
      {/* RuPay strip + bottom sheet */}
      <View style={[styles.rupay]}>
        <CircleCheck size={18} color="#FFFFFF" fill={color.success} strokeWidth={2} />
        <T size="md" weight="medium" style={{ flex: 1 }}>
          Pay with your RuPay Credit Card
        </T>
        <T size="md" weight="semibold" color={color.cyanInk}>
          Link Now
        </T>
      </View>
      <View style={[styles.sheet, { paddingBottom: insets.bottom + space[3] }]}>
        <View style={styles.input}>
          <TextInput
            value={phone}
            onChangeText={(t) => setPhone(t.replace(/[^\d]/g, '').slice(0, 10))}
            placeholder="Enter Mobile Number to Pay"
            placeholderTextColor={color.textSecondary}
            keyboardType="number-pad"
            style={styles.inputText}
            onSubmitEditing={() => phone.length === 10 && router.replace({ pathname: '/pay-anyone', params: { q: phone } })}
          />
          <Contact size={22} color={color.navy} strokeWidth={1.6} />
        </View>
        <T size="base" weight="semibold" style={{ marginTop: space[4], marginBottom: space[3] }}>
          Recents
        </T>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space[4] }}>
          {recents.map((p) => (
            <Pressable
              key={p.id}
              style={{ width: 64, alignItems: 'center' }}
              onPress={() =>
                p.kind === 'person'
                  ? router.replace({ pathname: '/thread/[id]', params: { id: p.id } })
                  : router.replace({ pathname: '/amount', params: { to: encodeParty(p), method: 'scan' } })
              }
            >
              <Avatar name={p.name} size={48} />
              <T size={11} align="center" numberOfLines={2} style={{ marginTop: 4 }}>
                {p.name}
              </T>
            </Pressable>
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

function SideButton({ children, label, onPress, active }: { children: React.ReactNode; label: string; onPress: () => void; active?: boolean }) {
  return (
    <Pressable onPress={onPress} style={{ alignItems: 'center', marginBottom: space[5], width: 80 }}>
      <View style={[styles.sideCircle, active && { backgroundColor: color.cyan }]}>{children}</View>
      {label ? (
        <T size={11} weight="medium" color="#FFFFFF" align="center" style={{ marginTop: 4 }}>
          {label}
        </T>
      ) : null}
    </Pressable>
  );
}

function DotGrid() {
  const rows = 9;
  const cols = 28;
  return (
    <View style={styles.dotGrid} pointerEvents="none">
      {Array.from({ length: rows }).map((_, r) => (
        <View key={r} style={{ flexDirection: 'row', justifyContent: 'space-between', opacity: 1 - Math.abs(r - rows / 2) / rows }}>
          {Array.from({ length: cols }).map((__, c) => (
            <View key={c} style={{ width: 3, height: 3, borderRadius: 1.5, backgroundColor: '#1E7FD8' }} />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[5] },
  close: { position: 'absolute', right: space[4], bottom: 0, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center' },
  finder: { flex: 1, justifyContent: 'center' },
  dotGrid: { position: 'absolute', left: 0, right: 0, top: '28%', height: 150, justifyContent: 'space-between', paddingHorizontal: space[2] },
  noCam: { position: 'absolute', left: 0, right: 0, bottom: space[8], alignItems: 'center', gap: space[3] },
  allow: { backgroundColor: '#FFFFFF', borderRadius: radius.pill, paddingHorizontal: space[5], height: 40, justifyContent: 'center' },
  demoScan: { flexDirection: 'row', alignItems: 'center', gap: space[2], borderRadius: radius.pill, paddingHorizontal: space[4], height: 36, borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)' },
  sideButtons: { position: 'absolute', right: space[2], top: '30%' },
  sideCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#1B3A8F', alignItems: 'center', justifyContent: 'center' },
  galleryMsg: { alignSelf: 'center', marginBottom: space[3], backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: radius.pill, paddingHorizontal: space[4], paddingVertical: space[2] },
  rupay: { flexDirection: 'row', alignItems: 'center', gap: space[2], marginHorizontal: space[4], marginBottom: space[3], paddingHorizontal: space[3], height: 44, borderRadius: radius.sm, backgroundColor: '#E8F8EF' },
  sheet: { backgroundColor: color.surface, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl, padding: space[4] },
  input: { flexDirection: 'row', alignItems: 'center', height: 52, borderRadius: radius.md, borderWidth: 1, borderColor: '#C9CDD6', paddingHorizontal: space[4] },
  inputText: { flex: 1, fontFamily: 'Inter_500Medium', fontSize: 16, color: color.text },
});

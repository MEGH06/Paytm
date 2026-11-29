import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Trash2 } from 'lucide-react-native';
import { Avatar, Button, Card, Divider, T, TopBar, api, color, dateLabel, radius, space } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';

type Staff = { id: string; name: string; phone: string; role: string; addedAt: string };
const ROLES = ['Can view payments', 'Can view payments & settle', 'Full access except bank'];

export default function StaffAccess() {
  const insets = useSafeAreaInsets();
  const { data, reload } = useApi<{ staff: Staff[] }>('/m/staff');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState(ROLES[0]);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const add = async () => {
    setBusy(true);
    setErr(null);
    try {
      await api.post('/m/staff', { name, phone, role });
      setName('');
      setPhone('');
      reload();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar title="Staff access" subtitle="Let staff see payments without your password" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space[4], gap: space[4], paddingBottom: insets.bottom + space[8] }} keyboardShouldPersistTaps="handled">
        <Card padded={false}>
          {(data?.staff || []).map((s, i, arr) => (
            <View key={s.id}>
              <View style={styles.row}>
                <Avatar name={s.name} size={40} />
                <View style={{ flex: 1, marginLeft: space[3] }}>
                  <T size="base" weight="medium">
                    {s.name}
                  </T>
                  <T size="sm" color={color.textSecondary}>
                    {s.phone} · {s.role} · since {dateLabel(s.addedAt)}
                  </T>
                </View>
                <Pressable
                  hitSlop={8}
                  onPress={async () => {
                    await api.post('/m/staff/remove', { id: s.id });
                    reload();
                  }}
                >
                  <Trash2 size={18} color={color.danger} />
                </Pressable>
              </View>
              {i < arr.length - 1 ? <Divider inset={68} /> : null}
            </View>
          ))}
          {data && !data.staff.length ? (
            <T size="md" color={color.textSecondary} style={{ padding: space[4] }}>
              No staff added yet
            </T>
          ) : null}
        </Card>
        <Card>
          <T size="base" weight="semibold" style={{ marginBottom: space[3] }}>
            Add staff
          </T>
          <TextInput value={name} onChangeText={setName} placeholder="Name" placeholderTextColor={color.textMuted} style={styles.input} />
          <TextInput value={phone} onChangeText={(t) => setPhone(t.replace(/\D/g, '').slice(0, 10))} placeholder="Mobile number" keyboardType="number-pad" placeholderTextColor={color.textMuted} style={[styles.input, { marginTop: space[3] }]} />
          <View style={{ gap: space[2], marginTop: space[3] }}>
            {ROLES.map((r) => (
              <Pressable key={r} onPress={() => setRole(r)} style={styles.roleRow}>
                <View style={[styles.radio, role === r && styles.radioOn]} />
                <T size="md">{r}</T>
              </Pressable>
            ))}
          </View>
          {err ? (
            <T size="sm" color={color.danger} style={{ marginTop: space[2] }}>
              {err}
            </T>
          ) : null}
          <Button title="Add staff" loading={busy} disabled={!name || phone.length !== 10} style={{ marginTop: space[4] }} onPress={add} />
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space[4], paddingVertical: space[3] },
  input: { height: 48, borderRadius: radius.sm, borderWidth: 1, borderColor: '#C9CDD6', paddingHorizontal: space[3], fontFamily: 'Inter_400Regular', fontSize: 15, color: color.text },
  roleRow: { flexDirection: 'row', alignItems: 'center', gap: space[3], paddingVertical: space[1] },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, borderColor: '#B6BBC6' },
  radioOn: { borderColor: color.navy, borderWidth: 6 },
});

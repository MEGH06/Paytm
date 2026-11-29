import React, { useEffect } from 'react';
import { ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bell } from 'lucide-react-native';
import { Card, Divider, T, TopBar, api, color, space, when } from '@paytm-clone/ui';
import { useApi } from '../lib/useApi';

type N = { id: string; title: string; body: string; at: string; read: boolean };

export default function Notifications() {
  const insets = useSafeAreaInsets();
  const { data } = useApi<{ notifications: N[] }>('/c/notifications');
  useEffect(() => {
    api.post('/c/notifications/read').catch(() => {});
  }, []);
  const list = data?.notifications || [];
  return (
    <View style={{ flex: 1, backgroundColor: color.bg, paddingTop: insets.top }}>
      <TopBar title="Notifications" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: space[4] }}>
        <Card padded={false}>
          {list.map((n, i) => (
            <View key={n.id}>
              <View style={{ flexDirection: 'row', gap: space[3], padding: space[4] }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, marginTop: 7, backgroundColor: n.read ? 'transparent' : color.cyan }} />
                <View style={{ flex: 1 }}>
                  <T size="base" weight="semibold">
                    {n.title}
                  </T>
                  <T size="md" color={color.textSecondary} style={{ marginTop: 2 }}>
                    {n.body}
                  </T>
                  <T size="xs" color={color.textMuted} style={{ marginTop: space[1] }}>
                    {when(n.at)}
                  </T>
                </View>
              </View>
              {i < list.length - 1 ? <Divider inset={36} /> : null}
            </View>
          ))}
          {data && list.length === 0 ? (
            <View style={{ alignItems: 'center', padding: space[8] }}>
              <Bell size={28} color={color.textMuted} />
              <T size="md" color={color.textSecondary} style={{ marginTop: space[2] }}>
                No notifications
              </T>
            </View>
          ) : null}
        </Card>
      </ScrollView>
    </View>
  );
}

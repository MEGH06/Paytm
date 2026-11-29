import React from 'react';
import { View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NotInDemo } from '@paytm-clone/ui';

export default function NotInDemoScreen() {
  const { title = 'This feature' } = useLocalSearchParams<{ title?: string }>();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <NotInDemo title={title} onBack={() => router.back()} />
    </View>
  );
}

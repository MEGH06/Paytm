import React from 'react';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { JodBanner, SaathiProvider, color, startJodLive } from '@paytm-clone/ui';
import { View } from 'react-native';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [loaded, error] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });

  React.useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);
  React.useEffect(() => startJodLive('customer'), []);

  if (!loaded && !error) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SaathiProvider app="customer" suggestions={['How much did I spend this month?', 'राहुल को 500 रुपये भेजने हैं', 'मेरा मोबाइल रिचार्ज कर दो', 'What bills are due soon?']}>
      <View style={{ flex: 1 }}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg }, animation: 'slide_from_right' }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="scan" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
        <Stack.Screen name="pay-anyone" options={{ presentation: 'modal' }} />
        <Stack.Screen name="success" options={{ animation: 'fade', gestureEnabled: false }} />
      </Stack>
      <JodBanner audience="customer" onOpen={(n) => n.missionId && router.push({ pathname: '/jod/[id]', params: { id: n.missionId } })} />
      </View>
      </SaathiProvider>
    </SafeAreaProvider>
  );
}

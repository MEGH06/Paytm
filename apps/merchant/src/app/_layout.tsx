import React from 'react';
import { View } from 'react-native';
import { Stack, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts, Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { JodBanner, SaathiProvider, color, speakJod, startJodLive } from '@paytm-clone/ui';
import { SoundboxProvider } from '../lib/soundbox';
import { PaymentToast } from '../components/PaymentToast';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [loaded, error] = useFonts({ Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold });

  React.useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);
  React.useEffect(() => startJodLive('merchant:m_sharma'), []);

  if (!loaded && !error) return null;

  return (
    <SafeAreaProvider>
      <SoundboxProvider>
        <SaathiProvider app="merchant" suggestions={['आज का धंधा कैसा रहा?', 'Who still owes me money?', 'What is my business growth?', 'आज कितने पेमेंट आए?']}>
        <StatusBar style="dark" />
        <View style={{ flex: 1 }}>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg }, animation: 'slide_from_right' }}>
            <Stack.Screen name="index" />
            <Stack.Screen name="menu" options={{ animation: 'slide_from_left' }} />
          </Stack>
          <PaymentToast />
          <JodBanner
            audience="merchant:m_sharma"
            onArrive={(n) => n.speak && speakJod(n.body)}
            onOpen={(n) => (n.orderId ? router.push({ pathname: '/jod/order/[id]', params: { id: n.orderId } }) : n.negotiationId ? router.push({ pathname: '/jod/[id]', params: { id: n.negotiationId } }) : router.push('/jod'))}
          />
        </View>
        </SaathiProvider>
      </SoundboxProvider>
    </SafeAreaProvider>
  );
}

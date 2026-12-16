import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useThemeStore } from '@/store/useThemeStore';
import { getThemePalette } from '@/theme/tokens';

import { BiometricLockScreen, PrivacyBlurOverlay } from '@/components';
import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import '@/global.css';
import { useFinPulseMockStore } from '@/store';

SplashScreen.preventAutoHideAsync().catch(() => {});

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

export default function RootLayout() {
  const mode = useThemeStore((s) => s.mode);
  const privacyShieldEnabled = useFinPulseMockStore(
    (s) => s.privacyShieldEnabled
  );
  const biometricLocked = useFinPulseMockStore((s) => s.biometricLocked);
  const setBiometricLocked = useFinPulseMockStore((s) => s.setBiometricLocked);
  const palette = getThemePalette(mode);

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  const navTheme = {
    ...(mode === 'dark' ? DarkTheme : DefaultTheme),
    colors: {
      ...(mode === 'dark' ? DarkTheme.colors : DefaultTheme.colors),
      background: palette.bg.primary,
      card: palette.bg.surface,
      text: palette.text.primary,
      border: palette.border.subtle,
      primary: palette.accent.brand,
    },
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <GluestackUIProvider mode={mode}>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider value={navTheme}>
            <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: palette.bg.primary },
              }}
            >
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen
                name="chart/[symbol]"
                options={{ headerShown: false, animation: 'slide_from_right' }}
              />
              <Stack.Screen
                name="auth"
                options={{ headerShown: false, presentation: 'modal' }}
              />
              <Stack.Screen
                name="instrument/[symbol]"
                options={{ headerShown: false }}
              />
              <Stack.Screen
                name="modals/filter"
                options={{ presentation: 'modal', headerShown: false }}
              />
              <Stack.Screen
                name="modals/ratio-info"
                options={{ presentation: 'modal', headerShown: false }}
              />
              <Stack.Screen
                name="modals/scenario-switcher"
                options={{ presentation: 'modal', headerShown: false }}
              />
              <Stack.Screen
                name="modals/add-watchlist"
                options={{ presentation: 'modal', headerShown: false }}
              />
            </Stack>
            <BiometricLockScreen
              visible={biometricLocked}
              onUnlockBiometric={() => setBiometricLocked(false)}
              onSubmitPin={(pin) => {
                if (pin === '123456' || pin.length === 6) {
                  setBiometricLocked(false);
                  return true;
                }
                return false;
              }}
            />
            <PrivacyBlurOverlay enabled={privacyShieldEnabled} />
          </ThemeProvider>
        </QueryClientProvider>
      </GluestackUIProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

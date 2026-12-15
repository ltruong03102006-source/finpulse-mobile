import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { vpbankWsService } from '@/services/vpbankWsService';
import { useThemeStore } from '@/store/useThemeStore';
import { getThemePalette } from '@/theme/tokens';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import '@/global.css';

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
  const palette = getThemePalette(mode);

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
    vpbankWsService.connect();
    return () => {
      vpbankWsService.disconnect();
    };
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
          </ThemeProvider>
        </QueryClientProvider>
      </GluestackUIProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

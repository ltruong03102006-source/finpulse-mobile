import { Shield } from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import { AppState, type AppStateStatus, Platform, StyleSheet, View } from 'react-native';

import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';

let cachedBlurViewModule: React.ComponentType<any> | null | undefined;

function getOptionalBlurView(): React.ComponentType<any> | null {
  if (Platform.OS === 'web') return null;
  if (cachedBlurViewModule !== undefined) return cachedBlurViewModule;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cachedBlurViewModule = require('expo-blur')?.BlurView ?? null;
  } catch {
    cachedBlurViewModule = null;
  }
  return cachedBlurViewModule ?? null;
}

export interface PrivacyBlurOverlayProps {
  enabled?: boolean;
  forceActive?: boolean;
}

/**
 * AppState privacy shield that blurs sensitive portfolio/order screens
 * whenever the app enters `inactive` or `background`.
 */
export function PrivacyBlurOverlay({
  enabled = true,
  forceActive = false,
}: PrivacyBlurOverlayProps) {
  const tokens = useSemanticTokens();
  const [appState, setAppState] = useState<AppStateStatus>(
    (AppState.currentState as AppStateStatus | null | undefined) ?? 'active'
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      setAppState(next);
    });
    return () => sub.remove();
  }, []);

  const isShielded =
    forceActive ||
    (enabled && (appState === 'inactive' || appState === 'background'));

  if (!isShielded) return null;

  const BlurViewModule = getOptionalBlurView();

  return (
    <View style={styles.overlay} pointerEvents="auto">
      {BlurViewModule ? (
        <BlurViewModule
          intensity={85}
          tint={tokens.mode === 'dark' ? 'dark' : 'light'}
          style={StyleSheet.absoluteFill}
        />
      ) : (
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor:
                tokens.mode === 'dark'
                  ? 'rgba(11, 15, 23, 0.94)'
                  : 'rgba(248, 250, 252, 0.94)',
            },
          ]}
        />
      )}

      <VStack className="items-center gap-2 px-6">
        <Shield size={40} color={tokens.brand} />
        <Text
          style={[
            typeScale.subtitle,
            { color: tokens.textPrimary, fontWeight: '800', textAlign: 'center' },
          ]}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          FinPulse đang được bảo vệ
        </Text>
        <Text
          style={[
            typeScale.caption,
            { color: tokens.textSecondary, textAlign: 'center' },
          ]}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          Nội dung tài khoản được ẩn khi chuyển ứng dụng.
        </Text>
      </VStack>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

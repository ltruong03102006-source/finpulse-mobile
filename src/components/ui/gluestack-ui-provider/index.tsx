import React, { useEffect } from 'react';
import { Appearance, ColorSchemeName, View, ViewProps } from 'react-native';
import { OverlayProvider } from '@gluestack-ui/core/overlay/creator';
import { ToastProvider } from '@gluestack-ui/core/toast/creator';

import { UiThemeModeProvider, type UiThemeMode } from '../../theme/tokens';

export type ModeType = 'light' | 'dark' | 'system';

export function GluestackUIProvider({
  mode = 'system',
  ...props
}: {
  mode?: ModeType;
  children?: React.ReactNode;
  style?: ViewProps['style'];
}) {
  useEffect(() => {
    Appearance.setColorScheme(mode as ColorSchemeName);
  }, [mode]);

  const resolvedMode: UiThemeMode =
    mode === 'light' ? 'light' : mode === 'dark' ? 'dark' : 'dark';

  return (
    <UiThemeModeProvider value={resolvedMode}>
      <View
        style={[
          { flex: 1, height: '100%', width: '100%' },
          props.style,
        ]}
      >
        <OverlayProvider>
          <ToastProvider>{props.children}</ToastProvider>
        </OverlayProvider>
      </View>
    </UiThemeModeProvider>
  );
}

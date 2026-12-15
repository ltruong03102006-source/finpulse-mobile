import { RefreshCw, WifiOff } from 'lucide-react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { Box } from '../ui/box';
import { Button, ButtonText } from '../ui/button';
import { HStack } from '../ui/hstack';
import { Text } from '../ui/text';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';
import type { SessionPhase } from '../types/uiModels';

export interface SessionStatusBannerProps {
  phase: SessionPhase;
  variant?: 'compact' | 'banner';
  message?: string;
  onRetry?: () => void;
}

const PHASE_LABELS: Record<SessionPhase, string> = {
  PRE: 'Trước giờ mở cửa',
  ATO: 'Khớp lệnh định kỳ mở cửa (ATO)',
  CONTINUOUS: 'Khớp lệnh liên tục',
  BREAK: 'Nghỉ trưa',
  ATC: 'Khớp lệnh định kỳ đóng cửa (ATC)',
  CLOSED: 'Thị trường đã đóng cửa',
  OFFLINE: 'Mất kết nối dữ liệu trực tuyến',
  RECONNECTING: 'Đang khôi phục kết nối dữ liệu...',
};

/**
 * Trading session / connectivity indicator supporting minimal header dot (`compact`)
 * and full diagnostic status bar (`banner`).
 */
export function SessionStatusBanner({
  phase,
  variant = 'banner',
  message,
  onRetry,
}: SessionStatusBannerProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  const tone = (() => {
    switch (phase) {
      case 'CONTINUOUS':
        return { fg: marketColors.up, bg: marketColors.upBg };
      case 'ATO':
      case 'ATC':
      case 'RECONNECTING':
        return { fg: marketColors.ref, bg: marketColors.refBg };
      case 'OFFLINE':
        return { fg: marketColors.down, bg: marketColors.downBg };
      case 'PRE':
      case 'BREAK':
      case 'CLOSED':
      default:
        return { fg: marketColors.neutral, bg: marketColors.neutralBg };
    }
  })();

  if (variant === 'compact') {
    return (
      <HStack className="items-center gap-1.5">
        <Box
          style={[
            styles.dot,
            { backgroundColor: tone.fg },
          ]}
        />
        {message ? (
          <Text
            style={[typeScale.micro, { color: tokens.textSecondary, fontWeight: '600' }]}
            numberOfLines={1}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {message}
          </Text>
        ) : null}
      </HStack>
    );
  }

  return (
    <Box
      style={[
        styles.banner,
        {
          backgroundColor: tone.bg,
          borderColor: tone.fg,
        },
      ]}
    >
      <HStack className="items-center justify-between gap-2">
        <HStack className="items-center gap-2 flex-1">
          {phase === 'OFFLINE' ? (
            <WifiOff size={15} color={tone.fg} />
          ) : phase === 'RECONNECTING' ? (
            <RefreshCw size={15} color={tone.fg} />
          ) : (
            <Box style={[styles.dot, { backgroundColor: tone.fg }]} />
          )}
          <Text
            style={[
              typeScale.caption,
              { color: tokens.textPrimary, fontWeight: '700', flex: 1 },
            ]}
            numberOfLines={2}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {message ?? PHASE_LABELS[phase]}
          </Text>
        </HStack>

        {onRetry && (phase === 'OFFLINE' || phase === 'RECONNECTING') ? (
          <Button
            size="sm"
            variant="outline"
            onPress={onRetry}
            style={{
              minHeight: touchTarget.minHeight,
              borderColor: tone.fg,
              backgroundColor: tokens.bgSurface,
            }}
          >
            <ButtonText
              style={[typeScale.caption, { color: tone.fg, fontWeight: '700' }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Thử lại
            </ButtonText>
          </Button>
        ) : null}
      </HStack>
    </Box>
  );
}

const styles = StyleSheet.create({
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  banner: {
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
});

import {
  Bell,
  BellRing,
  Calendar,
  CheckCircle2,
  Moon,
  ShieldCheck,
  Volume2,
  Wallet,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Box } from '../ui/box';
import { HStack } from '../ui/hstack';
import { Switch } from '../ui/switch';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import {
  getSoftCardStyle,
  radius,
  spacing,
  useSemanticTokens,
} from '../theme/tokens';
import {
  TEXT_FONT_MULTIPLIER,
  tabularNumsStyle,
  typeScale,
} from '../theme/typography';
import type { PushPreferencesState } from '../types/uiModels';

export type { PushPreferencesState };

export const DEFAULT_PUSH_PREFERENCES: PushPreferencesState = {
  enabled: true,
  orders: true,
  cash: true,
  priceAlerts: true,
  events: true,
  security: true,
  soundEnabled: true,
  quietHoursEnabled: false,
  quietHoursRange: '22:00 – 07:00',
};

export interface PushPreferencesPanelProps {
  value?: PushPreferencesState;
  defaultValue?: PushPreferencesState;
  onChange?: (next: PushPreferencesState) => void;
  title?: string;
  variant?: 'card' | 'flat';
}

/**
 * Push Notification channel & quiet-hours settings panel with master toggle,
 * per-category switches, and full Light/Dark theme token support.
 */
export function PushPreferencesPanel({
  value,
  defaultValue = DEFAULT_PUSH_PREFERENCES,
  onChange,
  title = 'Cài đặt thông báo đẩy (Push)',
  variant = 'card',
}: PushPreferencesPanelProps) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();
  const [internalState, setInternalState] =
    useState<PushPreferencesState>(defaultValue);

  const prefs = value ?? internalState;

  const updateField = <K extends keyof PushPreferencesState>(
    key: K,
    nextVal: PushPreferencesState[K]
  ) => {
    const next: PushPreferencesState = { ...prefs, [key]: nextVal };
    if (value === undefined) {
      setInternalState(next);
    }
    onChange?.(next);
  };

  const channels: Array<{
    key: 'orders' | 'cash' | 'priceAlerts' | 'events' | 'security';
    label: string;
    subtitle: string;
    icon: React.ReactNode;
    iconBg: string;
  }> = [
    {
      key: 'orders',
      label: 'Khớp lệnh & Trạng thái lệnh',
      subtitle: 'Khớp toàn phần, khớp 1 phần, hủy/từ chối lệnh',
      icon: <CheckCircle2 size={16} color={marketColors.up} />,
      iconBg: marketColors.upBg,
    },
    {
      key: 'cash',
      label: 'Biến động tiền & Thanh toán T+',
      subtitle: 'Nộp/rút VietQR, tiền bán về T+2, cổ tức tiền',
      icon: <Wallet size={16} color={tokens.brand} />,
      iconBg: tokens.brandSoft,
    },
    {
      key: 'priceAlerts',
      label: 'Cảnh báo giá & Khối lượng',
      subtitle: 'Giá chạm ngưỡng, tăng/giảm mạnh, đột biến KL',
      icon: <BellRing size={16} color={marketColors.ref} />,
      iconBg: marketColors.refBg,
    },
    {
      key: 'events',
      label: 'Tin tức, Cổ tức & Sự kiện',
      subtitle: 'Ngày GDKHQ, ĐHĐCĐ, quyền mua phát hành thêm',
      icon: <Calendar size={16} color={marketColors.ceil} />,
      iconBg: marketColors.ceilBg,
    },
    {
      key: 'security',
      label: 'Bảo mật & Thiết bị đăng nhập',
      subtitle: 'Đăng nhập từ thiết bị lạ, đổi mật khẩu/PIN',
      icon: <ShieldCheck size={16} color={marketColors.down} />,
      iconBg: marketColors.downBg,
    },
  ];

  const isCard = variant === 'card';

  const body = (
    <VStack>
      {/* Master Push Toggle */}
      <HStack
        style={[
          styles.masterRow,
          !isCard ? styles.flatInset : undefined,
        ]}
      >
        <HStack className="items-center gap-2.5 flex-1">
          <Box
            style={[
              styles.masterIcon,
              { backgroundColor: tokens.brandSoft },
            ]}
          >
            <Bell size={18} color={tokens.brand} />
          </Box>
          <VStack className="flex-1 gap-0.5">
            <Text
              style={[
                typeScale.bodySmall,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              numberOfLines={1}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {title}
            </Text>
            <Text
              style={[typeScale.micro, { color: tokens.textMuted }]}
              numberOfLines={1}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {prefs.enabled
                ? 'Đang bật nhận thông báo đẩy realtime'
                : 'Đang tạm tắt toàn bộ thông báo đẩy'}
            </Text>
          </VStack>
        </HStack>

        <Switch
          value={prefs.enabled}
          onValueChange={(v) => updateField('enabled', v)}
        />
      </HStack>

      <View
        style={[
          styles.divider,
          !isCard ? styles.indentedDivider : undefined,
          { backgroundColor: tokens.borderSubtle },
        ]}
      />

      {/* Category Channels */}
      <VStack style={{ opacity: prefs.enabled ? 1 : 0.45 }}>
        {channels.map((ch, idx) => (
          <React.Fragment key={ch.key}>
            <HStack
              style={[
                styles.row,
                !isCard ? styles.flatInset : undefined,
              ]}
            >
              <Box style={[styles.rowIcon, { backgroundColor: ch.iconBg }]}>
                {ch.icon}
              </Box>
              <VStack className="flex-1 gap-0.5">
                <Text
                  style={[
                    typeScale.bodySmall,
                    { color: tokens.textPrimary, fontWeight: '600' },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {ch.label}
                </Text>
                <Text
                  style={[typeScale.micro, { color: tokens.textMuted }]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
                >
                  {ch.subtitle}
                </Text>
              </VStack>
              <Switch
                disabled={!prefs.enabled}
                value={prefs[ch.key]}
                onValueChange={(v) => updateField(ch.key, v)}
              />
            </HStack>
            {idx < channels.length - 1 ? (
              <View
                style={[
                  styles.divider,
                  !isCard ? styles.indentedDivider : undefined,
                  { backgroundColor: tokens.borderSubtle },
                ]}
              />
            ) : null}
          </React.Fragment>
        ))}
      </VStack>

      <View
        style={[
          styles.divider,
          !isCard ? styles.indentedDivider : undefined,
          { backgroundColor: tokens.borderSubtle },
        ]}
      />

      {/* Sound & Quiet Hours */}
      <VStack style={{ opacity: prefs.enabled ? 1 : 0.45 }}>
        <HStack
          style={[
            styles.row,
            !isCard ? styles.flatInset : undefined,
          ]}
        >
          <Box
            style={[
              styles.rowIcon,
              { backgroundColor: tokens.bgElevated },
            ]}
          >
            <Volume2 size={16} color={tokens.textSecondary} />
          </Box>
          <VStack className="flex-1 gap-0.5">
            <Text
              style={[
                typeScale.bodySmall,
                { color: tokens.textPrimary, fontWeight: '600' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Âm thanh & Rung
            </Text>
            <Text
              style={[typeScale.micro, { color: tokens.textMuted }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Phát âm báo khi có lệnh khớp hoặc cảnh báo giá
            </Text>
          </VStack>
          <Switch
            disabled={!prefs.enabled}
            value={prefs.soundEnabled}
            onValueChange={(v) => updateField('soundEnabled', v)}
          />
        </HStack>

        <View
          style={[
            styles.divider,
            !isCard ? styles.indentedDivider : undefined,
            { backgroundColor: tokens.borderSubtle },
          ]}
        />

        <HStack
          style={[
            styles.row,
            !isCard ? styles.flatInset : undefined,
          ]}
        >
          <Box
            style={[
              styles.rowIcon,
              { backgroundColor: tokens.bgElevated },
            ]}
          >
            <Moon size={16} color={tokens.textSecondary} />
          </Box>
          <VStack className="flex-1 gap-0.5">
            <Text
              style={[
                typeScale.bodySmall,
                { color: tokens.textPrimary, fontWeight: '700' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Giờ yên tĩnh
            </Text>
            <Text
              style={[
                typeScale.micro,
                tabularNumsStyle,
                { color: tokens.textMuted },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {`Tắt âm báo ngoài giờ (${prefs.quietHoursRange ?? '22:00 – 07:00'})`}
            </Text>
          </VStack>
          <Switch
            disabled={!prefs.enabled}
            value={prefs.quietHoursEnabled}
            onValueChange={(v) => updateField('quietHoursEnabled', v)}
          />
        </HStack>
      </VStack>
    </VStack>
  );

  if (!isCard) {
    return body;
  }

  return <Box style={getSoftCardStyle(tokens)}>{body}</Box>;
}

const styles = StyleSheet.create({
  masterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    minHeight: 54,
    paddingVertical: 12,
  },
  masterIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  indentedDivider: {
    marginLeft: spacing.lg + 32 + spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: 54,
    paddingVertical: 12,
  },
  flatInset: {
    paddingHorizontal: spacing.lg,
  },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

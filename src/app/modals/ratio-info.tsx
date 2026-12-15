import { useLocalSearchParams, useRouter } from 'expo-router';
import { X } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Badge, BadgeText } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';

const RATIO_DESCRIPTIONS: Record<string, string> = {
  eps_ttm: 'Thu nhập trên mỗi cổ phần 4 quý gần nhất (TTM).',
  pe_ttm: 'Hệ số Giá / Thu nhập (Price to Earnings TTM).',
  pb: 'Hệ số Giá / Giá trị sổ sách (Price to Book).',
  roe_ttm: 'Tỷ suất sinh lời trên vốn chủ sở hữu bình quân (TTM).',
  roa_ttm: 'Tỷ suất sinh lời trên tổng tài sản bình quân (TTM).',
  gross_margin_ttm: 'Biên lợi nhuận gộp 4 quý gần nhất.',
  net_margin_ttm: 'Biên lợi nhuận ròng 4 quý gần nhất.',
  revenue_growth_yoy: 'Tăng trưởng doanh thu cùng kỳ năm trước (YoY).',
  net_income_growth_yoy: 'Tăng trưởng lợi nhuận sau thuế cùng kỳ năm trước (YoY).',
};

export default function RatioInfoModalScreen() {
  const router = useRouter();
  const { palette } = usePalette();
  const params = useLocalSearchParams<{
    code?: string;
    value?: string;
    unit?: string;
    formulaVersion?: string;
    reason?: string;
  }>();

  const code = params.code ?? 'pe_ttm';
  const hasReason = Boolean(params.reason && params.reason.trim().length > 0);

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.safe, { backgroundColor: palette.bg.primary }]}
    >
      <View
        style={[
          styles.header,
          { borderBottomColor: palette.border.subtle },
        ]}
      >
        <Text style={[styles.title, { color: palette.text.primary }]}>
          Chi tiết Chỉ số Tài chính
        </Text>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <X size={20} color={palette.text.secondary} />
        </Pressable>
      </View>

      <View style={styles.content}>
        <Card
          style={[
            styles.card,
            {
              backgroundColor: palette.bg.surface,
              borderColor: palette.border.subtle,
            },
          ]}
        >
          <Text style={[styles.label, { color: palette.text.muted }]}>
            MÃ CHỈ SỐ
          </Text>
          <Text style={[styles.value, { color: palette.text.primary }]}>
            {code.toUpperCase()}
          </Text>

          <Text style={[styles.desc, { color: palette.text.secondary }]}>
            {RATIO_DESCRIPTIONS[code] ?? 'Chỉ số phân tích tài chính chuẩn hóa.'}
          </Text>

          <View style={styles.badgeRow}>
            <Badge
              style={{
                backgroundColor: palette.accent.brandSoft,
                borderRadius: 9999,
                paddingHorizontal: 10,
                paddingVertical: 4,
              }}
            >
              <BadgeText
                style={{
                  color: palette.accent.brand,
                  fontSize: 11,
                  fontWeight: '700',
                  textTransform: 'none',
                }}
              >
                {`Công thức ${params.formulaVersion ?? 'v1'}`}
              </BadgeText>
            </Badge>
            <Badge
              style={{
                backgroundColor: hasReason
                  ? palette.stock.refBg
                  : palette.stock.upBg,
                borderRadius: 9999,
                paddingHorizontal: 10,
                paddingVertical: 4,
              }}
            >
              <BadgeText
                style={{
                  color: hasReason ? palette.stock.ref : palette.stock.up,
                  fontSize: 11,
                  fontWeight: '700',
                  textTransform: 'none',
                }}
              >
                {params.value
                  ? `Giá trị: ${params.value}${params.unit ?? ''}`
                  : 'Chưa có dữ liệu'}
              </BadgeText>
            </Badge>
          </View>

          <Text style={[styles.label, { color: palette.text.muted }]}>
            TRẠNG THÁI TÍNH TOÁN
          </Text>
          <Text
            style={[
              styles.desc,
              {
                color: hasReason
                  ? palette.accent.warning
                  : palette.text.secondary,
              },
            ]}
          >
            {hasReason
              ? `Chi tiết: ${params.reason}`
              : 'Dữ liệu đầu vào đầy đủ theo chuẩn báo cáo tài chính TTM.'}
          </Text>
        </Card>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontSize: typography.sizes.lg, fontWeight: '800' },
  content: { padding: spacing.lg },
  card: {
    gap: spacing.sm,
    borderRadius: 14,
    borderWidth: 1,
    padding: spacing.md + 2,
  },
  label: { fontSize: typography.sizes.xs, fontWeight: '700', marginTop: 4 },
  value: { fontSize: typography.sizes.xl, fontWeight: '800' },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  desc: { fontSize: typography.sizes.sm, lineHeight: 20 },
});

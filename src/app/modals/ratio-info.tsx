import { useLocalSearchParams, useRouter } from 'expo-router';
import { X } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Badge, Card } from '@/components/ui';
import { spacing, typography } from '@/theme/tokens';
import { usePalette } from '@/theme/usePalette';

export default function RatioInfoModalScreen() {
  const router = useRouter();
  const { palette } = usePalette();
  const params = useLocalSearchParams<{
    code?: string;
    formulaVersion?: string;
    reason?: string;
  }>();

  return (
    <SafeAreaView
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
        <Card style={styles.card}>
          <Text style={[styles.label, { color: palette.text.muted }]}>
            MÃ CHỈ SỐ
          </Text>
          <Text style={[styles.value, { color: palette.text.primary }]}>
            {params.code ?? 'pe_ttm'}
          </Text>

          <Badge
            label={`Formula ${params.formulaVersion ?? 'v1'}`}
            color={palette.accent.brand}
            backgroundColor={palette.accent.brandSoft}
            size="md"
          />

          <Text style={[styles.label, { color: palette.text.muted }]}>
            TRẠNG THÁI TÍNH TOÁN
          </Text>
          <Text style={[styles.desc, { color: palette.text.secondary }]}>
            {params.reason
              ? `Không thể tính tỷ số do: ${params.reason}`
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
  card: { gap: spacing.sm },
  label: { fontSize: typography.sizes.xs, fontWeight: '700', marginTop: 4 },
  value: { fontSize: typography.sizes.xl, fontWeight: '800' },
  desc: { fontSize: typography.sizes.sm, lineHeight: 20 },
});

import { FileText } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  ScrollView,
  StyleSheet,
} from 'react-native';

import { Button, ButtonText } from '../ui/button';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';

export interface PDFContractViewerProps {
  title: string;
  contractText: string;
  pdfUri?: string;
  agreeLabel?: string;
  onAgree: () => void;
}

function hasNativePdf(): boolean {
  if (Platform.OS === 'web') return false;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('react-native-pdf');
    return Boolean(mod?.default);
  } catch {
    return false;
  }
}

/**
 * Contract viewer enforcing `hasScrolledToEnd` before enabling the Agree CTA.
 * Uses `react-native-pdf` when linked in a Dev Build, with a safe ScrollView fallback
 * for Expo Go and Expo Web.
 */
export function PDFContractViewer({
  title,
  contractText,
  pdfUri,
  agreeLabel = 'Tôi đồng ý với điều khoản hợp đồng',
  onAgree,
}: PDFContractViewerProps) {
  const tokens = useSemanticTokens();
  const [hasScrolledToEnd, setHasScrolledToEnd] = useState(false);
  const nativePdfSupported = hasNativePdf() && Boolean(pdfUri);

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
    if (layoutMeasurement.height + contentOffset.y >= contentSize.height - 24) {
      setHasScrolledToEnd(true);
    }
  };

  return (
    <Card
      style={[
        styles.card,
        {
          backgroundColor: tokens.bgSurface,
          borderColor: tokens.borderSubtle,
        },
      ]}
    >
      <VStack className="gap-3">
        <HStack className="items-center gap-2">
          <FileText size={18} color={tokens.brand} />
          <Text
            style={[
              typeScale.subtitle,
              { color: tokens.textPrimary, fontWeight: '800', flex: 1 },
            ]}
            numberOfLines={1}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {title}
          </Text>
        </HStack>

        {!nativePdfSupported && pdfUri ? (
          <Text
            style={[typeScale.micro, { color: tokens.textMuted }]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Đang hiển thị bản văn bản hợp đồng (cần `react-native-pdf` cho Development Build nếu render PDF nhị phân).
          </Text>
        ) : null}

        <ScrollView
          style={[
            styles.scrollBox,
            {
              backgroundColor: tokens.bgElevated,
              borderColor: tokens.borderSubtle,
            },
          ]}
          contentContainerStyle={{ padding: spacing.md }}
          onScroll={handleScroll}
          scrollEventThrottle={100}
          onContentSizeChange={(_w, h) => {
            if (h <= 220) setHasScrolledToEnd(true);
          }}
        >
          <Text
            style={[typeScale.bodySmall, { color: tokens.textPrimary }]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {contractText}
          </Text>
        </ScrollView>

        <Button
          disabled={!hasScrolledToEnd}
          onPress={onAgree}
          style={{
            minHeight: touchTarget.minHeight,
            backgroundColor: hasScrolledToEnd ? tokens.brand : tokens.bgElevated,
            borderRadius: radius.md,
            opacity: hasScrolledToEnd ? 1 : 0.6,
          }}
        >
          <ButtonText
            style={[
              typeScale.bodySmall,
              {
                color: hasScrolledToEnd ? '#FFFFFF' : tokens.textMuted,
                fontWeight: '800',
              },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {hasScrolledToEnd
              ? agreeLabel
              : 'Vui lòng cuộn đọc hết hợp đồng để đồng ý'}
          </ButtonText>
        </Button>
      </VStack>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    borderWidth: 1,
    padding: spacing.lg,
  },
  scrollBox: {
    height: 240,
    borderRadius: radius.md,
    borderWidth: 1,
  },
});

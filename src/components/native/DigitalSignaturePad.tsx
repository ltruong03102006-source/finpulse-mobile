import { Eraser, PenTool } from 'lucide-react-native';
import React, { useRef, useState } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { Button, ButtonText } from '../ui/button';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';

export interface DigitalSignaturePadProps {
  title?: string;
  height?: number;
  onExportSignature: (base64SvgDataUri: string) => void;
}

function encodeBase64Safe(input: string): string {
  try {
    if (typeof btoa === 'function') {
      return btoa(unescape(encodeURIComponent(input)));
    }
  } catch {
    // Fallback below
  }
  return input;
}

/**
 * Pure SVG touch/mouse signature canvas supporting Clear and Base64 SVG export
 * across iOS, Android, and Expo Web without native build dependencies.
 */
export function DigitalSignaturePad({
  title = 'Ký tên điện tử',
  height = 170,
  onExportSignature,
}: DigitalSignaturePadProps) {
  const tokens = useSemanticTokens();
  const [paths, setPaths] = useState<string[]>([]);
  const currentPathRef = useRef<string>('');
  const [activePath, setActivePath] = useState<string>('');

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (evt) => {
        const { locationX, locationY } = evt.nativeEvent;
        const start = `M ${locationX.toFixed(1)} ${locationY.toFixed(1)}`;
        currentPathRef.current = start;
        setActivePath(start);
      },
      onPanResponderMove: (evt) => {
        const { locationX, locationY } = evt.nativeEvent;
        const next = `${currentPathRef.current} L ${locationX.toFixed(1)} ${locationY.toFixed(1)}`;
        currentPathRef.current = next;
        setActivePath(next);
      },
      onPanResponderRelease: () => {
        const finalized = currentPathRef.current;
        if (finalized) {
          setPaths((prev) => [...prev, finalized]);
        }
        currentPathRef.current = '';
        setActivePath('');
      },
    })
  ).current;

  const hasStroke = paths.length > 0 || activePath.length > 0;

  const handleClear = () => {
    currentPathRef.current = '';
    setActivePath('');
    setPaths([]);
  };

  const handleExport = () => {
    if (paths.length === 0) return;
    const svgXml = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="${height}">${paths
      .map(
        (d) =>
          `<path d="${d}" fill="none" stroke="#0F172A" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`
      )
      .join('')}</svg>`;
    const encoded = encodeBase64Safe(svgXml);
    onExportSignature(`data:image/svg+xml;base64,${encoded}`);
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
        <HStack className="items-center justify-between">
          <HStack className="items-center gap-2">
            <PenTool size={16} color={tokens.brand} />
            <Text
              style={[
                typeScale.subtitle,
                { color: tokens.textPrimary, fontWeight: '800' },
              ]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              {title}
            </Text>
          </HStack>

          <Text
            style={[typeScale.micro, { color: tokens.textMuted }]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Dùng tay ký vào khung bên dưới
          </Text>
        </HStack>

        <View
          {...panResponder.panHandlers}
          style={[
            styles.canvas,
            {
              height,
              backgroundColor: '#FFFFFF',
              borderColor: tokens.borderStrong,
            },
          ]}
        >
          <Svg width="100%" height={height}>
            {paths.map((d, i) => (
              <Path
                key={i}
                d={d}
                fill="none"
                stroke="#0F172A"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
            {activePath ? (
              <Path
                d={activePath}
                fill="none"
                stroke="#0F172A"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : null}
          </Svg>

          {!hasStroke ? (
            <View pointerEvents="none" style={styles.placeholderOverlay}>
              <Text
                style={[typeScale.caption, { color: '#94A3B8' }]}
                maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
              >
                Khu vực ký tay
              </Text>
            </View>
          ) : null}
        </View>

        <HStack className="gap-2">
          <Button
            variant="outline"
            onPress={handleClear}
            style={{
              flex: 1,
              minHeight: touchTarget.minHeight,
              borderColor: tokens.borderStrong,
              borderRadius: radius.md,
            }}
          >
            <Eraser size={16} color={tokens.textPrimary} />
            <ButtonText
              style={[typeScale.bodySmall, { color: tokens.textPrimary, fontWeight: '700' }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Xóa
            </ButtonText>
          </Button>

          <Button
            disabled={paths.length === 0}
            onPress={handleExport}
            style={{
              flex: 2,
              minHeight: touchTarget.minHeight,
              backgroundColor: tokens.brand,
              borderRadius: radius.md,
              opacity: paths.length > 0 ? 1 : 0.5,
            }}
          >
            <ButtonText
              style={[typeScale.bodySmall, { color: '#FFFFFF', fontWeight: '800' }]}
              maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
            >
              Lưu chữ ký
            </ButtonText>
          </Button>
        </HStack>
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
  canvas: {
    width: '100%',
    borderRadius: radius.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    overflow: 'hidden',
    position: 'relative',
  },
  placeholderOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

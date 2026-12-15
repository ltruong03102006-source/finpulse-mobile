import { AlertTriangle, RotateCcw } from 'lucide-react-native';
import React from 'react';
import { StyleSheet } from 'react-native';

import { Button, ButtonText } from '../ui/button';
import { Card } from '../ui/card';
import { HStack } from '../ui/hstack';
import { Text } from '../ui/text';
import { VStack } from '../ui/vstack';
import { useMarketColors } from '../theme/marketColors';
import { radius, spacing, touchTarget, useSemanticTokens } from '../theme/tokens';
import { TEXT_FONT_MULTIPLIER, typeScale } from '../theme/typography';

export interface WidgetErrorBoundaryProps {
  children: React.ReactNode;
  title?: string;
  description?: string;
  onReset?: () => void;
}

interface WidgetErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

function WidgetErrorFallback({
  title,
  description,
  errorMessage,
  onRetry,
}: {
  title: string;
  description?: string;
  errorMessage: string | null;
  onRetry: () => void;
}) {
  const tokens = useSemanticTokens();
  const marketColors = useMarketColors();

  return (
    <Card
      style={[
        styles.card,
        {
          backgroundColor: tokens.bgSurface,
          borderColor: marketColors.down,
        },
      ]}
    >
      <VStack className="gap-2.5">
        <HStack className="items-center gap-2">
          <AlertTriangle size={18} color={marketColors.down} />
          <Text
            style={[
              typeScale.bodySmall,
              { color: marketColors.down, fontWeight: '800' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            {title}
          </Text>
        </HStack>

        <Text
          style={[typeScale.caption, { color: tokens.textSecondary }]}
          maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
        >
          {description ??
            errorMessage ??
            'Không thể hiển thị thành phần này. Vui lòng thử tải lại.'}
        </Text>

        <Button
          size="sm"
          variant="outline"
          onPress={onRetry}
          style={{
            alignSelf: 'flex-start',
            minHeight: touchTarget.minHeight,
            borderColor: marketColors.down,
            backgroundColor: marketColors.downBg,
            borderRadius: radius.full,
          }}
        >
          <RotateCcw size={14} color={marketColors.down} />
          <ButtonText
            style={[
              typeScale.caption,
              { color: marketColors.down, fontWeight: '700' },
            ]}
            maxFontSizeMultiplier={TEXT_FONT_MULTIPLIER}
          >
            Thử lại
          </ButtonText>
        </Button>
      </VStack>
    </Card>
  );
}

/**
 * Widget-level React Error Boundary preventing a single chart or native wrapper
 * error from crashing the surrounding trading screen.
 */
export class WidgetErrorBoundary extends React.Component<
  WidgetErrorBoundaryProps,
  WidgetErrorBoundaryState
> {
  constructor(props: WidgetErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: null };
  }

  static getDerivedStateFromError(error: unknown): WidgetErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error instanceof Error ? error.message : String(error),
    };
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: null });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      return (
        <WidgetErrorFallback
          title={this.props.title ?? 'Khối hiển thị gặp sự cố'}
          description={this.props.description}
          errorMessage={this.state.errorMessage}
          onRetry={this.handleReset}
        />
      );
    }
    return this.props.children;
  }
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    padding: spacing.md + 2,
  },
});

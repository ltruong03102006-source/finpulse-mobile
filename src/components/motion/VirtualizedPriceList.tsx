import React from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { StateEmptyError } from '../shell/StateEmptyError';
import { spacing, useSemanticTokens } from '../theme/tokens';

// Dynamic FlashList loader with safe FlatList fallback for Web / unlinked runtimes.
let cachedFlashListComponent: React.ComponentType<any> | null | undefined;

function getOptionalFlashList(): React.ComponentType<any> | null {
  if (cachedFlashListComponent !== undefined) return cachedFlashListComponent;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cachedFlashListComponent = require('@shopify/flash-list')?.FlashList ?? null;
  } catch {
    cachedFlashListComponent = null;
  }
  return cachedFlashListComponent ?? null;
}

export interface VirtualizedPriceListProps<TItem> {
  data: ReadonlyArray<TItem>;
  renderItem: (info: { item: TItem; index: number }) => React.ReactElement | null;
  keyExtractor: (item: TItem, index: number) => string;
  isLoading?: boolean;
  isRefreshing?: boolean;
  error?: string | null;
  onRefresh?: () => void;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  emptyIcon?: React.ReactNode;
  stickyHeader?: React.ReactNode;
  ListHeaderComponent?: React.ReactElement | null;
  ListFooterComponent?: React.ReactElement | null;
  onEndReached?: () => void;
  onEndReachedThreshold?: number;
  contentContainerStyle?: StyleProp<ViewStyle>;
  listEmptyStyle?: StyleProp<ViewStyle>;
  listFooterStyle?: StyleProp<ViewStyle>;
  extraData?: unknown;
  useFlatListFallback?: boolean;
}

/**
 * High-performance virtualized market list powered by `@shopify/flash-list`
 * with automatic FlatList fallback and unified loading/empty/error states.
 */
export function VirtualizedPriceList<TItem>({
  data,
  renderItem,
  keyExtractor,
  isLoading = false,
  isRefreshing = false,
  error = null,
  onRefresh,
  onRetry,
  emptyTitle = 'Chưa có dữ liệu',
  emptyDescription = 'Không tìm thấy mã chứng khoán phù hợp.',
  emptyActionLabel,
  onEmptyAction,
  emptyIcon,
  stickyHeader,
  ListHeaderComponent,
  ListFooterComponent,
  onEndReached,
  onEndReachedThreshold = 0.3,
  contentContainerStyle,
  listEmptyStyle,
  listFooterStyle,
  extraData,
  useFlatListFallback = false,
}: VirtualizedPriceListProps<TItem>) {
  const tokens = useSemanticTokens();

  if (isLoading && data.length === 0) {
    return (
      <View style={styles.stateWrap}>
        {stickyHeader}
        <StateEmptyError mode="loading" skeletonVariant="row" skeletonCount={6} />
      </View>
    );
  }

  if (error && data.length === 0) {
    return (
      <View style={[styles.stateWrap, styles.padded]}>
        {stickyHeader}
        <StateEmptyError
          mode="error"
          description={error}
          onAction={onRetry ?? onRefresh}
        />
      </View>
    );
  }

  const FlashListComponent = useFlatListFallback ? null : getOptionalFlashList();
  const ListImpl = FlashListComponent ?? FlatList;

  const refreshControl = onRefresh ? (
    <RefreshControl
      refreshing={isRefreshing}
      onRefresh={onRefresh}
      tintColor={tokens.brand}
    />
  ) : undefined;

  return (
    <View style={styles.container}>
      {stickyHeader}
      <ListImpl
        data={data as TItem[]}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        extraData={extraData}
        refreshControl={refreshControl}
        ListHeaderComponent={ListHeaderComponent}
        ListFooterComponent={ListFooterComponent}
        ListFooterComponentStyle={listFooterStyle}
        ListEmptyComponentStyle={listEmptyStyle}
        ListEmptyComponent={
          <View style={styles.padded}>
            <StateEmptyError
              mode="empty"
              title={emptyTitle}
              description={emptyDescription}
              actionLabel={emptyActionLabel}
              onAction={onEmptyAction}
              icon={emptyIcon}
            />
          </View>
        }
        onEndReached={onEndReached}
        onEndReachedThreshold={onEndReachedThreshold}
        contentContainerStyle={contentContainerStyle}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  stateWrap: {
    flex: 1,
  },
  padded: {
    padding: spacing.lg,
  },
});

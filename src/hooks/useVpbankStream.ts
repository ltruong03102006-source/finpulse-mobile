import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';

import { vpbankWsService } from '@/services/vpbankWsService';

/**
 * Dynamically synchronizes VPBankS WS `stockInfo` subscriptions
 * whenever the hosting screen gains focus or its visible symbols change.
 */
export function useSyncStreamSymbols(symbols: string[]): void {
  const key = symbols.join(',');

  useFocusEffect(
    useCallback(() => {
      if (symbols.length > 0) {
        vpbankWsService.syncSubscriptions(symbols);
      }
    }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  );
}

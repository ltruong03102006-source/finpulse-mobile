import { create } from 'zustand';
import type { DataSourceMode, QaScenarioId } from '@/types';

interface ScenarioState {
  scenario: QaScenarioId;
  dataSourceMode: DataSourceMode;
  enableSimulatedBands: boolean;
  mockLiveTickerEnabled: boolean;
  setScenario: (scenario: QaScenarioId) => void;
  setDataSourceMode: (mode: DataSourceMode) => void;
  setEnableSimulatedBands: (enabled: boolean) => void;
  setMockLiveTickerEnabled: (enabled: boolean) => void;
  resetQaSettings: () => void;
}

export const useScenarioStore = create<ScenarioState>()((set) => ({
  scenario: 'default',
  dataSourceMode: 'demo_seed',
  enableSimulatedBands: false,
  mockLiveTickerEnabled: false,
  setScenario: (scenario) => set({ scenario }),
  setDataSourceMode: (dataSourceMode) => set({ dataSourceMode }),
  setEnableSimulatedBands: (enableSimulatedBands) => set({ enableSimulatedBands }),
  setMockLiveTickerEnabled: (mockLiveTickerEnabled) =>
    set({ mockLiveTickerEnabled }),
  resetQaSettings: () =>
    set({
      scenario: 'default',
      dataSourceMode: 'demo_seed',
      enableSimulatedBands: false,
      mockLiveTickerEnabled: false,
    }),
}));

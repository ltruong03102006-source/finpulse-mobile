import { Tabs } from 'expo-router';
import React from 'react';

import {
  BottomTabBar,
  type BottomTabConfig,
  type TradingTabKey,
} from '@/components';
import { useFinPulseMockStore } from '@/store';

const ROUTE_TO_TAB_KEY: Record<string, TradingTabKey> = {
  index: 'home',
  signals: 'market',
  trade: 'trade',
  portfolio: 'assets',
  account: 'orders',
};

const TAB_KEY_TO_ROUTE: Record<TradingTabKey, string> = {
  home: 'index',
  market: 'signals',
  trade: 'trade',
  assets: 'portfolio',
  orders: 'account',
};

export default function TabsLayout() {
  const orders = useFinPulseMockStore((s) => s.orders);
  const notifications = useFinPulseMockStore((s) => s.notifications);

  const pendingOrdersCount = orders.filter(
    (o) => o.status === 'PENDING' || o.status === 'PARTIAL'
  ).length;
  const unreadCount = notifications.filter((n) => !n.read).length;

  const tabsConfig: BottomTabConfig[] = [
    { key: 'home', label: 'Thị trường' },
    { key: 'market', label: 'Phân tích' },
    {
      key: 'trade',
      label: 'Đặt lệnh',
      badgeCount: pendingOrdersCount > 0 ? pendingOrdersCount : undefined,
    },
    { key: 'assets', label: 'Tài sản' },
    {
      key: 'orders',
      label: 'Tài khoản',
      badgeCount: unreadCount > 0 ? unreadCount : undefined,
    },
  ];

  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={({ state, navigateToTab }) => {
        const activeRouteName = state.routes[state.index]?.name ?? 'index';
        const activeTab: TradingTabKey =
          ROUTE_TO_TAB_KEY[activeRouteName] ?? 'home';

        return (
          <BottomTabBar
            activeTab={activeTab}
            tabs={tabsConfig}
            onSelectTab={(tabKey) => {
              const targetRouteName = TAB_KEY_TO_ROUTE[tabKey];
              const targetRoute = state.routes.find(
                (r) => r.name === targetRouteName
              );
              if (targetRoute) {
                navigateToTab(targetRoute.key);
              }
            }}
          />
        );
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Thị trường' }} />
      <Tabs.Screen name="signals" options={{ title: 'Phân tích' }} />
      <Tabs.Screen name="trade" options={{ title: 'Đặt lệnh' }} />
      <Tabs.Screen name="portfolio" options={{ title: 'Tài sản' }} />
      <Tabs.Screen name="account" options={{ title: 'Tài khoản' }} />
      <Tabs.Screen name="watchlist" options={{ href: null }} />
      <Tabs.Screen name="events" options={{ href: null }} />
    </Tabs>
  );
}

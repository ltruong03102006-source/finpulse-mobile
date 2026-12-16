# Hướng Dẫn Tích Hợp Bộ UI Kit Di Động (`src/components/`)

Thư mục `src/components/` được đóng gói **độc lập 100% (Portable UI Kit)** (gồm **82** component nghiệp vụ, **31** nhóm primitive `gluestack-ui` trong `ui/`, cùng hệ thống `theme/`, `utils/` và `types/` — xem chi tiết hành vi từng thành phần tại [`COMPONENTS_CATALOG.md`](./COMPONENTS_CATALOG.md)):
- Toàn bộ import nội bộ dùng đường dẫn tương đối (`../ui/...`, `../theme/...`, `../utils/...`), không phụ thuộc alias `@/`.
- Không import bất kỳ store, API service, dữ liệu mock, router (`expo-router`, `@react-navigation/*`) hay file nào nằm ngoài `src/components/`.
- Cổng export gốc [`index.ts`](./index.ts) đã re-export đầy đủ **295** symbol gồm toàn bộ Phần 1 + Phần 2 + nhóm giao dịch/tiền/loading bổ sung (`OrderRowCard`, `WithdrawCashPanel`, `CashTransactionRow`, `LoadingOverlay`, `WidgetErrorBoundary`, `OrderBookSkeleton`), `GluestackUIProvider`, `Skeleton`, `SkeletonText`, `Spinner`, `uiModels.ts`, `marketColors.ts`, `tokens.ts`, `typography.ts`, `format.ts` và `vnMarketRules.ts`.
- Các thư viện native nặng hoặc cần Development Build đều được nạp động qua `try { require(...) } catch {}` trong hàm lazy loader kèm UI fallback bằng React Native / SVG thuần, giúp Metro Bundler build mượt kể cả khi repo mới chỉ cài bộ gói cơ bản.

---

## 1. Cài đặt các gói bắt buộc

Đây là danh sách đầy đủ các thư viện được import tĩnh bên trong `src/components/` (đối chiếu từ `package.json` của dự án chuẩn Expo 58 / React Native 0.88 / NativeWind v5 + Tailwind CSS v4 + Gluestack UI v5):

```bash
# 1) Core React Native / Expo UI & Animation / Vector / Math
npx expo install react-native-svg react-native-reanimated react-native-worklets react-native-gesture-handler react-native-safe-area-context

# 2) Gluestack UI v5, Icons, NativeWind v5 & Tailwind CSS v4
npm install @gluestack-ui/core @gluestack-ui/utils @expo/html-elements @legendapp/motion lucide-react-native big.js tailwind-variants nativewind@^5.0.0-preview.2 react-native-css

# 3) Peer packages bắt buộc để Metro resolve Gluestack UI v5 (react-stately)
npm install @react-stately/checkbox @react-stately/collections @react-stately/radio @react-stately/slider @react-stately/toggle @react-stately/utils

# 4) Dev dependencies (Tailwind CSS v4 PostCSS + types)
npm install -D tailwindcss @tailwindcss/postcss @types/big.js
```

> **Lưu ý về phiên bản tham chiếu đã kiểm thử:**
> - `nativewind`: `^5.0.0-preview.2`, `react-native-css`: `^3.0.4`, `tailwindcss`: `^4.2.0`, `@tailwindcss/postcss`: `^4.2.0`
> - `@gluestack-ui/core`: `^5.0.0-alpha.0`, `@gluestack-ui/utils`: `^5.0.1-alpha.0`
> - `react-native-reanimated`: `4.7.1`, `react-native-worklets`: `0.13.0`, `react-native-gesture-handler`: `~3.3.0`, `react-native-svg`: `^15.15.3`
> - Nếu dự án đích chưa dùng danh sách hiệu năng cao hoặc WebView chart, 2 gói `@shopify/flash-list` và `react-native-webview` có thể cài ở nhóm tùy chọn dưới (hoặc cài ngay để bật FlashList và TradingView Lightweight Charts trên native):
>   ```bash
>   npx expo install @shopify/flash-list react-native-webview
>   ```

---

## 2. Danh sách các gói native & mở rộng tùy chọn

Các file trong `src/components/charts/`, `src/components/motion/` và `src/components/native/` **không** import tĩnh các gói dưới đây ở đầu file; thay vào đó dùng `try { require(...) } catch {}` trong hàm getter nên repo đích không bị lỗi `Unable to resolve module` nếu chưa cài:

| Gói | Component sử dụng | Hành vi Fallback khi chưa cài / chạy trên Web hoặc Expo Go | Lệnh cài (nếu cần) |
| :--- | :--- | :--- | :--- |
| `@shopify/flash-list` | `VirtualizedPriceList` | Tự động lùi về `FlatList` chuẩn | `npx expo install @shopify/flash-list` |
| `react-native-webview` | `CandlestickChart` | Tự động render biểu đồ nến & volume tương tác bằng SVG | `npx expo install react-native-webview` |
| `react-native-qrcode-svg` | `VietQRDepositCard` | Tự động render ma trận QR dự phòng bằng SVG | `npm install react-native-qrcode-svg` |
| `expo-clipboard` | `VietQRDepositCard` | Dùng `navigator.clipboard` trên Web hoặc bỏ qua an toàn | `npx expo install expo-clipboard` |
| `expo-haptics` | `SwipeToConfirmButton` | Bỏ qua phản hồi rung an toàn trên Web / thiết bị thiếu module | `npx expo install expo-haptics` |
| `expo-blur` | `PrivacyBlurOverlay` | Phủ nền bán trong suốt (`rgba`) che nội dung nhạy cảm | `npx expo install expo-blur` |
| `expo-local-authentication` | `BiometricLockScreen` | Hiển thị luồng mở khóa bằng mã PIN dự phòng | `npx expo install expo-local-authentication` |
| `react-native-vision-camera` | `IDCameraScanner`, `LivenessCheckView` | Hiển thị khung hướng dẫn căn CCCD / khuôn mặt giả lập an toàn (cần Dev Build khi bật camera thật) | `npm install react-native-vision-camera` |
| `react-native-nfc-manager` | `NFCReaderSheet` | Hiển thị `Actionsheet` mô phỏng hướng dẫn áp chip NFC (cần Dev Build khi bật NFC thật) | `npm install react-native-nfc-manager` |
| `react-native-pdf` | `PDFContractViewer` | Hiển thị trình đọc văn bản điều khoản qua `ScrollView` giữ nguyên khóa `hasScrolledToEnd` (cần Dev Build cho PDF native) | `npm install react-native-pdf` |

---

## 3. Cấu hình Gluestack, NativeWind & Bundler

Thư mục `src/components/config-templates/` chứa sẵn các file cấu hình mẫu trích xuất nguyên bản từ dự án:
- [`config-templates/global.css`](./config-templates/global.css)
- [`config-templates/postcss.config.mjs`](./config-templates/postcss.config.mjs)
- [`config-templates/babel.config.js`](./config-templates/babel.config.js)
- [`config-templates/metro.config.js`](./config-templates/metro.config.js)
- [`config-templates/tailwind.config.js`](./config-templates/tailwind.config.js) *(tùy chọn tương thích nếu repo đích dùng Tailwind CSS v3 + NativeWind v4)*

### 3.1. `src/global.css` (Biến màu semantic Light/Dark mode + Tailwind v4 CSS-first)

```css
@import "tailwindcss/theme.css" layer(theme);
@import "tailwindcss/preflight.css" layer(base);
@import "tailwindcss/utilities.css";
@import "nativewind/theme";

@theme {
  --text-2xs: 0.6875rem;
  --text-2xs--line-height: 1.4;
}

@layer theme {
  :root {
    --primary: 37 99 235;
    --primary-foreground: 255 255 255;
    --card: 255 255 255;
    --secondary: 241 245 249;
    --secondary-foreground: 15 23 42;
    --background: 248 250 252;
    --popover: 255 255 255;
    --popover-foreground: 15 23 42;
    --muted: 241 245 249;
    --muted-foreground: 100 116 139;
    --destructive: 220 38 38;
    --foreground: 15 23 42;
    --border: 226 232 240;
    --input: 226 232 240;
    --ring: 37 99 235;
    --accent: 241 245 249;
    --accent-foreground: 15 23 42;

    --bg-0: 248 250 252;
    --bg-50: 255 255 255;
    --bg-100: 241 245 249;
    --typo-900: 15 23 42;
    --typo-600: 71 85 105;
    --typo-400: 100 116 139;
    --outline-100: 226 232 240;
    --outline-200: 203 213 225;
  }

  @media (prefers-color-scheme: dark) {
    :root {
      --primary: 59 130 246;
      --primary-foreground: 255 255 255;
      --card: 19 26 38;
      --secondary: 28 37 54;
      --secondary-foreground: 248 250 252;
      --background: 11 15 23;
      --popover: 19 26 38;
      --popover-foreground: 248 250 252;
      --muted: 28 37 54;
      --muted-foreground: 148 163 184;
      --destructive: 248 113 113;
      --foreground: 248 250 252;
      --border: 30 41 59;
      --input: 30 41 59;
      --ring: 59 130 246;
      --accent: 28 37 54;
      --accent-foreground: 248 250 252;

      --bg-0: 11 15 23;
      --bg-50: 19 26 38;
      --bg-100: 28 37 54;
      --typo-900: 248 250 252;
      --typo-600: 148 163 184;
      --typo-400: 100 116 139;
      --outline-100: 30 41 59;
      --outline-200: 51 65 85;
    }
  }

  :root.dark {
    --primary: 59 130 246;
    --primary-foreground: 255 255 255;
    --card: 19 26 38;
    --secondary: 28 37 54;
    --secondary-foreground: 248 250 252;
    --background: 11 15 23;
    --popover: 19 26 38;
    --popover-foreground: 248 250 252;
    --muted: 28 37 54;
    --muted-foreground: 148 163 184;
    --destructive: 248 113 113;
    --foreground: 248 250 252;
    --border: 30 41 59;
    --input: 30 41 59;
    --ring: 59 130 246;
    --accent: 28 37 54;
    --accent-foreground: 248 250 252;

    --bg-0: 11 15 23;
    --bg-50: 19 26 38;
    --bg-100: 28 37 54;
    --typo-900: 248 250 252;
    --typo-600: 148 163 184;
    --typo-400: 100 116 139;
    --outline-100: 30 41 59;
    --outline-200: 51 65 85;
  }

  :root.light {
    --primary: 37 99 235;
    --primary-foreground: 255 255 255;
    --card: 255 255 255;
    --secondary: 241 245 249;
    --secondary-foreground: 15 23 42;
    --background: 248 250 252;
    --popover: 255 255 255;
    --popover-foreground: 15 23 42;
    --muted: 241 245 249;
    --muted-foreground: 100 116 139;
    --destructive: 220 38 38;
    --foreground: 15 23 42;
    --border: 226 232 240;
    --input: 226 232 240;
    --ring: 37 99 235;
    --accent: 241 245 249;
    --accent-foreground: 15 23 42;

    --bg-0: 248 250 252;
    --bg-50: 255 255 255;
    --bg-100: 241 245 249;
    --typo-900: 15 23 42;
    --typo-600: 71 85 105;
    --typo-400: 100 116 139;
    --outline-100: 226 232 240;
    --outline-200: 203 213 225;
  }
}

@theme inline {
  --color-primary: rgb(var(--primary));
  --color-primary-foreground: rgb(var(--primary-foreground));
  --color-card: rgb(var(--card));
  --color-secondary: rgb(var(--secondary));
  --color-secondary-foreground: rgb(var(--secondary-foreground));
  --color-background: rgb(var(--background));
  --color-popover: rgb(var(--popover));
  --color-popover-foreground: rgb(var(--popover-foreground));
  --color-muted: rgb(var(--muted));
  --color-muted-foreground: rgb(var(--muted-foreground));
  --color-destructive: rgb(var(--destructive));
  --color-foreground: rgb(var(--foreground));
  --color-border: rgb(var(--border));
  --color-input: rgb(var(--input));
  --color-ring: rgb(var(--ring));
  --color-accent: rgb(var(--accent));
  --color-accent-foreground: rgb(var(--accent-foreground));

  --color-background-0: rgb(var(--bg-0));
  --color-background-50: rgb(var(--bg-50));
  --color-background-100: rgb(var(--bg-100));
  --color-typography-900: rgb(var(--typo-900));
  --color-typography-600: rgb(var(--typo-600));
  --color-typography-400: rgb(var(--typo-400));
  --color-outline-100: rgb(var(--outline-100));
  --color-outline-200: rgb(var(--outline-200));
}
```

### 3.2. `postcss.config.mjs` (cho Tailwind CSS v4)

```js
export default {
  plugins: {
    '@tailwindcss/postcss': {},
  },
};
```

### 3.3. `babel.config.js`

```js
module.exports = function (api) {
  api.cache(true);

  return {
    presets: [['babel-preset-expo'], 'nativewind/babel'],
    plugins: [
      // Với Reanimated v4+, đặt 'react-native-worklets/plugin' ở cuối mảng plugins.
      // (Nếu repo đích dùng Reanimated v3.x, thay bằng 'react-native-reanimated/plugin')
      'react-native-worklets/plugin',
    ],
  };
};
```

### 3.4. `metro.config.js`

```js
const { getDefaultConfig } = require('expo/metro-config');
const { withNativewind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

module.exports = withNativewind(config, { inlineRem: 16 });
```

### 3.5. `tailwind.config.js` (chỉ dùng nếu repo đích chạy NativeWind v4 + Tailwind CSS v3)

Dự án gốc dùng NativeWind v5 + Tailwind CSS v4 (cấu hình trực tiếp trong `global.css` và `postcss.config.mjs`, không cần `tailwind.config.js`). Nếu repo mới của bạn đang dùng Tailwind CSS v3, sao chép file mẫu `src/components/config-templates/tailwind.config.js` vào thư mục gốc của repo đích.

---

## 4. Bọc Root Layout & Tích hợp TabBar (`app/_layout.tsx` / `app/(tabs)/_layout.tsx`)

### 4.1. Root Layout (`app/_layout.tsx` hoặc `App.tsx`)

Đảm bảo file entry gốc import `global.css` một lần duy nhất và bọc toàn bộ ứng dụng bằng `GestureHandlerRootView`, `SafeAreaProvider` và `GluestackUIProvider` (có thể đặt thêm `BiometricLockScreen` và `PrivacyBlurOverlay` ở đây):

```tsx
import React, { useState } from 'react';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  BiometricLockScreen,
  GluestackUIProvider,
  PrivacyBlurOverlay,
} from '../components'; // hoặc './src/components'
import '../global.css';

export default function RootLayout() {
  const [locked, setLocked] = useState(false);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <GluestackUIProvider mode="dark">
          <Stack screenOptions={{ headerShown: false }} />
          <BiometricLockScreen
            visible={locked}
            onUnlockBiometric={() => setLocked(false)}
            onSubmitPin={(pin) => {
              const ok = pin.length === 6;
              if (ok) setLocked(false);
              return ok;
            }}
          />
          <PrivacyBlurOverlay enabled />
        </GluestackUIProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
```

### 4.2. Gắn `BottomTabBar` vào Expo Router SDK 58 (`app/(tabs)/_layout.tsx`)

> **Lưu ý quan trọng:** Trên **Expo Router SDK 58**, callback `tabBar` của `<Tabs />` truyền `{ state, navigateToTab }` (không truyền `navigation.navigate`). Hãy gọi `navigateToTab(targetRoute.key)`:

```tsx
import { Tabs } from 'expo-router';
import React from 'react';
import { BottomTabBar, type BottomTabConfig, type TradingTabKey } from '../../components';

const ROUTE_TO_TAB: Record<string, TradingTabKey> = {
  index: 'home',
  signals: 'market',
  trade: 'trade',
  portfolio: 'assets',
  account: 'orders',
};

const TAB_TO_ROUTE: Record<TradingTabKey, string> = {
  home: 'index',
  market: 'signals',
  trade: 'trade',
  assets: 'portfolio',
  orders: 'account',
};

const TABS: BottomTabConfig[] = [
  { key: 'home', label: 'Thị trường' },
  { key: 'market', label: 'Phân tích' },
  { key: 'trade', label: 'Đặt lệnh' },
  { key: 'assets', label: 'Tài sản' },
  { key: 'orders', label: 'Tài khoản' },
];

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={({ state, navigateToTab }) => {
        const activeRoute = state.routes[state.index]?.name ?? 'index';
        return (
          <BottomTabBar
            activeTab={ROUTE_TO_TAB[activeRoute] ?? 'home'}
            tabs={TABS}
            onSelectTab={(tabKey) => {
              const target = state.routes.find((r) => r.name === TAB_TO_ROUTE[tabKey]);
              if (target) navigateToTab(target.key);
            }}
          />
        );
      }}
    />
  );
}
```

Ví dụ import các thành phần mới & cốt lõi ở màn hình bất kỳ:

```tsx
import {
  CandlestickChart,
  CashTransactionRow,
  LoadingOverlay,
  OrderBookWidget,
  OrderRowCard,
  OrderTicketPanel,
  PriceText,
  Skeleton,
  Spinner,
  VirtualizedPriceList,
  WatchlistRow,
  WidgetErrorBoundary,
  WithdrawCashPanel,
  estimateOrderCosts,
  stepPriceByTick,
} from '../components';
```

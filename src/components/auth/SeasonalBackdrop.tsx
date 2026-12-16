import React from 'react';
import { ImageBackground, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
} from 'react-native-svg';

import type { SeasonalThemeConfig } from './seasonalThemes';

export interface SeasonalBackdropProps {
  theme: SeasonalThemeConfig;
  customBackgroundImage?: ImageSourcePropType;
}

/**
 * Full-bleed offline seasonal SVG backdrop with gradient + minimalist theme motifs.
 * Falls back cleanly to a custom ImageBackground when customBackgroundImage is provided.
 */
export function SeasonalBackdrop({
  theme,
  customBackgroundImage,
}: SeasonalBackdropProps) {
  if (customBackgroundImage) {
    return (
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <ImageBackground
          source={customBackgroundImage}
          resizeMode="cover"
          style={StyleSheet.absoluteFill}
        >
          <View style={styles.customScrim} />
        </ImageBackground>
      </View>
    );
  }

  const [c0, c1, c2] = theme.gradientColors;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 390 844"
        preserveAspectRatio="xMidYMid slice"
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <LinearGradient id="fpAuthBgGrad" x1="0" y1="0" x2="0.2" y2="1">
            <Stop offset="0%" stopColor={c0} />
            <Stop offset="52%" stopColor={c1} />
            <Stop offset="100%" stopColor={c2} />
          </LinearGradient>
        </Defs>

        <Rect x="0" y="0" width="390" height="844" fill="url(#fpAuthBgGrad)" />

        {/* Soft ambient radial glow behind top logo */}
        <Circle
          cx="195"
          cy="145"
          r="165"
          fill={theme.accentColor}
          fillOpacity={0.09}
        />

        {theme.id === 'christmas_newyear' ? (
          <G>
            {/* Falling snowflakes */}
            <Circle cx="46" cy="96" r="2.2" fill="#FFFFFF" fillOpacity={0.55} />
            <Circle cx="118" cy="64" r="1.6" fill="#FFFFFF" fillOpacity={0.45} />
            <Circle cx="292" cy="82" r="2.4" fill="#FFFFFF" fillOpacity={0.55} />
            <Circle cx="348" cy="144" r="1.8" fill="#FFFFFF" fillOpacity={0.5} />
            <Circle cx="72" cy="212" r="1.8" fill="#FFFFFF" fillOpacity={0.4} />
            <Circle cx="316" cy="256" r="2.1" fill="#FFFFFF" fillOpacity={0.45} />
            <Circle cx="34" cy="390" r="1.6" fill="#FFFFFF" fillOpacity={0.35} />
            <Circle cx="362" cy="435" r="2.2" fill="#FFFFFF" fillOpacity={0.4} />
            <Circle cx="94" cy="605" r="1.9" fill="#FFFFFF" fillOpacity={0.32} />
            <Circle cx="288" cy="642" r="2.3" fill="#FFFFFF" fillOpacity={0.38} />

            {/* Minimalist pine trees on lower edges */}
            <G opacity={0.22}>
              <Polygon points="44,715 16,785 72,785" fill="#A7F3D0" />
              <Polygon points="44,685 21,742 67,742" fill="#A7F3D0" />
              <Polygon points="84,736 63,788 105,788" fill="#6EE7B7" />
              <Polygon points="344,705 312,785 376,785" fill="#A7F3D0" />
              <Polygon points="344,672 319,736 369,736" fill="#A7F3D0" />
            </G>

            {/* Minimalist gift box silhouette */}
            <G opacity={0.24} transform="translate(298, 750)">
              <Rect x="0" y="6" width="28" height="24" rx="3" fill="#FDE68A" />
              <Rect x="-2" y="2" width="32" height="6" rx="2" fill="#FBBF24" />
              <Rect x="12" y="2" width="4" height="28" fill="#F59E0B" />
            </G>
          </G>
        ) : null}

        {theme.id === 'tet_lunar' ? (
          <G>
            {/* Minimalist firework bursts */}
            <G opacity={0.26} stroke="#FDE68A" strokeWidth="1.5" strokeLinecap="round">
              <Line x1="68" y1="120" x2="68" y2="96" />
              <Line x1="68" y1="120" x2="88" y2="108" />
              <Line x1="68" y1="120" x2="88" y2="134" />
              <Line x1="68" y1="120" x2="48" y2="108" />
              <Line x1="68" y1="120" x2="48" y2="134" />
              <Line x1="322" y1="168" x2="322" y2="142" />
              <Line x1="322" y1="168" x2="344" y2="156" />
              <Line x1="322" y1="168" x2="344" y2="182" />
              <Line x1="322" y1="168" x2="300" y2="156" />
              <Line x1="322" y1="168" x2="300" y2="182" />
            </G>
            {/* Apricot blossom petals */}
            <G opacity={0.24} fill="#FCD34D">
              <Circle cx="46" cy="706" r="7" />
              <Circle cx="58" cy="712" r="7" />
              <Circle cx="52" cy="722" r="7" />
              <Circle cx="40" cy="717" r="7" />
              <Circle cx="334" cy="692" r="8" />
              <Circle cx="348" cy="700" r="8" />
              <Circle cx="340" cy="712" r="8" />
              <Circle cx="326" cy="704" r="8" />
            </G>
            <Path
              d="M0 780 Q 110 735 215 768 T 390 740"
              fill="none"
              stroke="#FBBF24"
              strokeOpacity={0.18}
              strokeWidth="2"
            />
          </G>
        ) : null}

        {theme.id === 'bull_market' ? (
          <G>
            {/* Subtle upward trend chart grid + wave */}
            <Line
              x1="0"
              y1="620"
              x2="390"
              y2="620"
              stroke="#93C5FD"
              strokeOpacity={0.12}
              strokeDasharray="6 6"
            />
            <Line
              x1="0"
              y1="690"
              x2="390"
              y2="690"
              stroke="#93C5FD"
              strokeOpacity={0.12}
              strokeDasharray="6 6"
            />
            <Path
              d="M-10 760 L64 718 L118 732 L195 660 L254 684 L334 592 L400 548"
              fill="none"
              stroke="#38BDF8"
              strokeOpacity={0.28}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <Path
              d="M-10 760 L64 718 L118 732 L195 660 L254 684 L334 592 L400 548 L400 844 L-10 844 Z"
              fill="#38BDF8"
              fillOpacity={0.07}
            />
          </G>
        ) : null}

        {theme.id === 'classic_dark' ? (
          <G>
            <Circle
              cx="330"
              cy="690"
              r="140"
              fill={theme.accentColor}
              fillOpacity={0.07}
            />
            <Line
              x1="28"
              y1="190"
              x2="362"
              y2="190"
              stroke="#64748B"
              strokeOpacity={0.14}
              strokeDasharray="4 8"
            />
            <Line
              x1="28"
              y1="680"
              x2="362"
              y2="680"
              stroke="#64748B"
              strokeOpacity={0.14}
              strokeDasharray="4 8"
            />
          </G>
        ) : null}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  customScrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(6, 12, 24, 0.45)',
  },
});

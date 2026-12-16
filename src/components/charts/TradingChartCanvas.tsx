import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
} from 'react';
import { Platform, StyleSheet, View } from 'react-native';

import { buildDrawingPrimitivesRuntimeScript } from './drawingPrimitives';
import { LIGHTWEIGHT_CHARTS_BUNDLE } from './lightweightBundle';
import type {
  ChartBridgeInboundCommand,
  ChartBridgeOutboundMessage,
  ChartDrawingItem,
  ChartDrawingTool,
  ChartIndicatorsPayload,
  ChartRenderMode,
  ChartThemePalette,
  NormalizedChartBar,
  NormalizedChartMarker,
} from './chartTypes';

export interface TradingChartCanvasHandle {
  sendCommand: (command: ChartBridgeInboundCommand) => void;
  fitContent: () => void;
}

export interface TradingChartCanvasProps {
  bars: NormalizedChartBar[];
  mode: ChartRenderMode;
  theme: ChartThemePalette;
  referencePrice?: number | null;
  separateVolumePane?: boolean;
  indicators?: ChartIndicatorsPayload;
  markers?: NormalizedChartMarker[];
  drawings?: ChartDrawingItem[];
  drawingTool?: ChartDrawingTool;
  magnetEnabled?: boolean;
  drawingsLocked?: boolean;
  drawingsHidden?: boolean;
  autoScale?: boolean;
  showGrid?: boolean;
  panEnabled?: boolean;
  watermarkText?: string;
  height: number;
  onCrosshairTimeChange?: (time: string | number | null) => void;
  onDrawingsChange?: (drawings: ChartDrawingItem[]) => void;
  onDrawingDraftChange?: (step: 0 | 1, tool: ChartDrawingTool) => void;
  onRangeClamped?: (message: string) => void;
  onReady?: () => void;
  onError?: (message: string) => void;
}

let cachedWebViewModule: React.ComponentType<any> | null | undefined;

function getNativeWebView(): React.ComponentType<any> | null {
  if (Platform.OS === 'web') return null;
  if (cachedWebViewModule !== undefined) return cachedWebViewModule;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cachedWebViewModule = require('react-native-webview')?.WebView ?? null;
  } catch {
    cachedWebViewModule = null;
  }
  return cachedWebViewModule ?? null;
}

function buildOfflineChartHtml(
  initialTheme: ChartThemePalette,
  canvasId: string
): string {
  const safeTheme = JSON.stringify(initialTheme);
  const safeCanvasId = JSON.stringify(canvasId);
  const drawingRuntimeScript = buildDrawingPrimitivesRuntimeScript();

  return `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"/>
<style>
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background: ${initialTheme.bg};
    -webkit-user-select: none;
    user-select: none;
    touch-action: none;
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  }
  #chart {
    width: 100%;
    height: 100%;
    touch-action: none;
  }
</style>
<script>${LIGHTWEIGHT_CHARTS_BUNDLE}</script>
<script>${drawingRuntimeScript}</script>
</head>
<body>
<div id="chart"></div>
<script>
(function () {
  var CANVAS_ID = ${safeCanvasId};
  function postOut(payload) {
    var msg = Object.assign({ source: 'FINPULSE_LWC', canvasId: CANVAS_ID }, payload);
    var encoded = JSON.stringify(msg);
    if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
      window.ReactNativeWebView.postMessage(encoded);
    } else if (window.parent && window.parent !== window) {
      window.parent.postMessage(encoded, '*');
    }
  }

  try {
    var LWC = window.LightweightCharts;
    if (!LWC || !LWC.createChart) {
      postOut({ type: 'ERROR', message: 'LightweightCharts unavailable' });
      return;
    }

    var el = document.getElementById('chart');
    var theme = ${safeTheme};
    var currentMode = 'candle';
    var currentSeparateVolume = false;
    var currentBars = [];
    var currentRefPrice = null;
    var currentIndicators = null;
    var currentMarkers = [];

    var mainSeries = null;
    var volumeSeries = null;
    var volumeMaSeries = null;
    var refPriceLine = null;
    var markersPlugin = null;
    var drawingCtrl = null;
    var watermarkPlugin = null;
    var currentShowGrid = true;
    var currentPanEnabled = true;
    var currentDrawingTool = 'NONE';
    var currentDrawingsLocked = false;
    var isEditDragging = false;
    var currentHasDecimals = false;
    var currentWatermark = '';

    var overlaySeries = {
      sma5: null,
      sma10: null,
      sma20: null,
      sma50: null,
      ema12: null,
      ema26: null,
      bollUpper: null,
      bollMiddle: null,
      bollLower: null,
    };
    var rsiSeries = null;
    var macdSeries = {
      hist: null,
      macd: null,
      signal: null,
    };
    var activeIndicatorSig = '';

    function toRgba(color, alpha) {
      if (typeof color !== 'string') return 'rgba(37, 99, 235, ' + alpha + ')';
      var hex = color.replace('#', '').trim();
      if (hex.length === 3) {
        hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
      }
      if (hex.length !== 6) return color;
      var r = parseInt(hex.slice(0, 2), 16);
      var g = parseInt(hex.slice(2, 4), 16);
      var b = parseInt(hex.slice(4, 6), 16);
      return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
    }

    function getIndicatorPalette() {
      var isDark = theme.mode === 'dark';
      return {
        sma5: isDark ? '#38BDF8' : '#0284C7',
        sma10: isDark ? '#F472B6' : '#DB2777',
        sma20: isDark ? '#FBBF24' : '#D97706',
        sma50: isDark ? '#A78BFA' : '#7C3AED',
        ema12: isDark ? '#38BDF8' : '#0284C7',
        ema26: isDark ? '#C084FC' : '#7C3AED',
        bollBand: isDark ? '#2DD4BF' : '#0D9488',
        bollMid: toRgba(theme.textMuted, 0.8),
        rsi: isDark ? '#A78BFA' : '#7C3AED',
        macdLine: theme.brand,
        macdSignal: isDark ? '#FBBF24' : '#EA580C',
      };
    }

    function stripTrailingZeros(fixedStr) {
      return String(fixedStr).replace(/\\.?0+$/, '');
    }

    function formatCompactAxisValue(val, isVolume) {
      var n = Number(val);
      if (!isFinite(n)) return '';
      if (n === 0 || Math.abs(n) < 1e-9) return '0';
      var abs = Math.abs(n);
      if (abs >= 1000000000) {
        return stripTrailingZeros((n / 1000000000).toFixed(2)) + 'b';
      }
      if (abs >= 1000000) {
        return stripTrailingZeros((n / 1000000).toFixed(2)) + 'm';
      }
      if (isVolume) {
        if (abs >= 1000) {
          return stripTrailingZeros((n / 1000).toFixed(1)) + 'k';
        }
        return String(Math.round(n));
      }
      if (currentHasDecimals || abs < 500) {
        return n.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        });
      }
      return Math.round(n).toLocaleString('en-US');
    }

    function formatVnPrice(price) {
      return formatCompactAxisValue(price, false);
    }

    function formatCompactVol(val) {
      return formatCompactAxisValue(val, true);
    }

    function formatDecimal(val) {
      var n = Number(val);
      if (!isFinite(n)) return '';
      if (Math.abs(n) >= 1000) {
        return Math.round(n).toLocaleString('en-US');
      }
      return n.toFixed(1);
    }

    function normalizeTime(time) {
      if (time == null) return null;
      if (typeof time === 'object' && time.year != null) {
        var m = String(time.month).padStart(2, '0');
        var d = String(time.day).padStart(2, '0');
        return time.year + '-' + m + '-' + d;
      }
      return time;
    }

    function formatUtcPlus7Tick(time) {
      if (time == null) return '';
      if (typeof time === 'object' && time.year != null) {
        return String(time.day).padStart(2, '0') + '/' + String(time.month).padStart(2, '0');
      }
      if (typeof time === 'string' && /^\\d{4}-\\d{2}-\\d{2}$/.test(time)) {
        var parts = time.split('-');
        return parts[2] + '/' + parts[1];
      }
      var ms = typeof time === 'number' ? time * 1000 : Date.parse(String(time));
      if (!isFinite(ms)) return String(time);
      try {
        return new Intl.DateTimeFormat('vi-VN', {
          timeZone: 'Asia/Ho_Chi_Minh',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(new Date(ms));
      } catch (e) {
        return String(time);
      }
    }

    function formatUtcPlus7Tooltip(time) {
      if (time == null) return '';
      if (typeof time === 'object' && time.year != null) {
        return (
          String(time.day).padStart(2, '0') +
          '/' +
          String(time.month).padStart(2, '0') +
          '/' +
          time.year
        );
      }
      if (typeof time === 'string' && /^\\d{4}-\\d{2}-\\d{2}$/.test(time)) {
        var parts = time.split('-');
        return parts[2] + '/' + parts[1] + '/' + parts[0];
      }
      var ms = typeof time === 'number' ? time * 1000 : Date.parse(String(time));
      if (!isFinite(ms)) return String(time);
      try {
        return new Intl.DateTimeFormat('vi-VN', {
          timeZone: 'Asia/Ho_Chi_Minh',
          day: '2-digit',
          month: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        }).format(new Date(ms));
      } catch (e) {
        return String(time);
      }
    }

    var chart = LWC.createChart(el, {
      autoSize: true,
      layout: {
        background: { type: 'solid', color: theme.bg },
        textColor: theme.textMuted,
        fontSize: 11,
        attributionLogo: false,
      },
      grid: {
        vertLines: { color: toRgba(theme.grid, 0.55) },
        horzLines: { color: toRgba(theme.grid, 0.55) },
      },
      crosshair: {
        mode: LWC.CrosshairMode.Normal,
        vertLine: {
          color: toRgba(theme.textMuted, 0.7),
          width: 1,
          style: LWC.LineStyle.Dashed,
          labelBackgroundColor: theme.brand,
        },
        horzLine: {
          color: toRgba(theme.textMuted, 0.7),
          width: 1,
          style: LWC.LineStyle.Dashed,
          labelBackgroundColor: theme.brand,
        },
      },
      rightPriceScale: {
        visible: true,
        borderColor: theme.border,
        scaleMargins: { top: 0.08, bottom: 0.22 },
      },
      timeScale: {
        borderColor: theme.border,
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 4,
        barSpacing: 9,
        minBarSpacing: 3,
        tickMarkFormatter: function (time) {
          return formatUtcPlus7Tick(time);
        },
      },
      localization: {
        locale: 'vi-VN',
        priceFormatter: function (val) {
          return formatCompactAxisValue(val, false);
        },
        timeFormatter: function (time) {
          return formatUtcPlus7Tooltip(time);
        },
      },
      handleScroll: {
        mouseWheel: true,
        pressedMouseMove: true,
        horzTouchDrag: true,
        vertTouchDrag: false,
      },
      handleScale: {
        axisPressedMouseMove: true,
        mouseWheel: true,
        pinch: true,
      },
    });

    function safeRemoveSeries(s) {
      if (!s) return null;
      try {
        chart.removeSeries(s);
      } catch (e) {}
      return null;
    }

    function clearIndicatorSeries(removeExtraPanes) {
      overlaySeries.sma5 = safeRemoveSeries(overlaySeries.sma5);
      overlaySeries.sma10 = safeRemoveSeries(overlaySeries.sma10);
      overlaySeries.sma20 = safeRemoveSeries(overlaySeries.sma20);
      overlaySeries.sma50 = safeRemoveSeries(overlaySeries.sma50);
      overlaySeries.ema12 = safeRemoveSeries(overlaySeries.ema12);
      overlaySeries.ema26 = safeRemoveSeries(overlaySeries.ema26);
      overlaySeries.bollUpper = safeRemoveSeries(overlaySeries.bollUpper);
      overlaySeries.bollMiddle = safeRemoveSeries(overlaySeries.bollMiddle);
      overlaySeries.bollLower = safeRemoveSeries(overlaySeries.bollLower);

      rsiSeries = safeRemoveSeries(rsiSeries);

      macdSeries.hist = safeRemoveSeries(macdSeries.hist);
      macdSeries.macd = safeRemoveSeries(macdSeries.macd);
      macdSeries.signal = safeRemoveSeries(macdSeries.signal);

      activeIndicatorSig = '';

      if (removeExtraPanes) {
        try {
          var panes = chart.panes();
          while (panes.length > 1) {
            chart.removePane(panes.length - 1);
            panes = chart.panes();
          }
        } catch (e) {}
      }
    }

    function clearMainSeries() {
      clearIndicatorSeries(true);
      if (markersPlugin) {
        try {
          markersPlugin.detach();
        } catch (e) {}
        markersPlugin = null;
      }
      if (refPriceLine && mainSeries) {
        try {
          mainSeries.removePriceLine(refPriceLine);
        } catch (e) {}
        refPriceLine = null;
      }
      mainSeries = safeRemoveSeries(mainSeries);
      volumeSeries = safeRemoveSeries(volumeSeries);
      volumeMaSeries = safeRemoveSeries(volumeMaSeries);
    }

    function applyRefPriceLine() {
      if (!mainSeries) return;
      if (refPriceLine) {
        try {
          mainSeries.removePriceLine(refPriceLine);
        } catch (e) {}
        refPriceLine = null;
      }
      if (
        currentMode === 'line' &&
        typeof currentRefPrice === 'number' &&
        isFinite(currentRefPrice) &&
        currentRefPrice > 0
      ) {
        refPriceLine = mainSeries.createPriceLine({
          price: currentRefPrice,
          color: theme.ref,
          lineWidth: 1,
          lineStyle: LWC.LineStyle.Dashed,
          axisLabelVisible: true,
          title: 'TC',
        });
      }
    }

    function applyMarkers(markers) {
      currentMarkers = Array.isArray(markers) ? markers : [];
      if (!mainSeries || !LWC.createSeriesMarkers) return;

      var mapped = currentMarkers.map(function (m) {
        var isBuy = m.side === 'BUY';
        return {
          time: m.time,
          position: isBuy ? 'belowBar' : 'aboveBar',
          color: isBuy ? theme.up : theme.down,
          shape: isBuy ? 'arrowUp' : 'arrowDown',
          text: m.text || (isBuy ? 'M' : 'B'),
        };
      });

      if (!markersPlugin) {
        markersPlugin = LWC.createSeriesMarkers(mainSeries, mapped);
      } else {
        markersPlugin.setMarkers(mapped);
      }
    }

    function ensureSeriesForMode(mode, separateVolume) {
      var nextSeparate = Boolean(separateVolume);
      if (mainSeries && currentMode === mode && currentSeparateVolume === nextSeparate) {
        return;
      }
      clearMainSeries();
      currentMode = mode;
      currentSeparateVolume = nextSeparate;

      if (mode === 'line') {
        chart.priceScale('right').applyOptions({
          scaleMargins: { top: 0.08, bottom: 0.06 },
        });
        mainSeries = chart.addSeries(LWC.AreaSeries, {
          lineColor: theme.brand,
          topColor: toRgba(theme.brand, 0.34),
          bottomColor: toRgba(theme.brand, 0.02),
          lineWidth: 2,
          priceLineVisible: true,
          lastValueVisible: true,
          crosshairMarkerVisible: true,
          crosshairMarkerRadius: 4,
          priceFormat: {
            type: 'custom',
            minMove: 1,
            formatter: function (val) {
              return formatCompactAxisValue(val, false);
            },
          },
        }, 0);
      } else {
        chart.priceScale('right').applyOptions({
          scaleMargins: { top: 0.08, bottom: nextSeparate ? 0.06 : 0.22 },
        });
        mainSeries = chart.addSeries(LWC.CandlestickSeries, {
          upColor: theme.up,
          downColor: theme.down,
          borderUpColor: theme.up,
          borderDownColor: theme.down,
          wickUpColor: theme.up,
          wickDownColor: theme.down,
          priceLineVisible: true,
          lastValueVisible: true,
          priceFormat: {
            type: 'custom',
            minMove: 1,
            formatter: function (val) {
              return formatCompactAxisValue(val, false);
            },
          },
        }, 0);
      }

      if (nextSeparate) {
        volumeSeries = chart.addSeries(LWC.HistogramSeries, {
          priceFormat: {
            type: 'custom',
            minMove: 1,
            formatter: function (val) {
              return formatCompactAxisValue(val, true);
            },
          },
          lastValueVisible: false,
          priceLineVisible: false,
        }, 1);
        volumeMaSeries = chart.addSeries(LWC.AreaSeries, {
          lineColor: theme.mode === 'dark' ? '#38BDF8' : '#0284C7',
          topColor: toRgba(theme.mode === 'dark' ? '#38BDF8' : '#0284C7', 0.24),
          bottomColor: toRgba(theme.mode === 'dark' ? '#38BDF8' : '#0284C7', 0.02),
          lineWidth: 1.5,
          lastValueVisible: false,
          priceLineVisible: false,
          crosshairMarkerVisible: false,
          priceFormat: {
            type: 'custom',
            minMove: 1,
            formatter: function (val) {
              return formatCompactAxisValue(val, true);
            },
          },
        }, 1);
      } else if (mode === 'candle') {
        volumeSeries = chart.addSeries(LWC.HistogramSeries, {
          priceFormat: {
            type: 'custom',
            minMove: 1,
            formatter: function (val) {
              return formatCompactAxisValue(val, true);
            },
          },
          priceScaleId: '',
          lastValueVisible: false,
          priceLineVisible: false,
        });
        volumeSeries.priceScale().applyOptions({
          scaleMargins: { top: 0.8, bottom: 0 },
        });
      }

      applyRefPriceLine();
      applyMarkers(currentMarkers);
      if (drawingCtrl) {
        drawingCtrl.attachToSeries(mainSeries);
      }
    }

    function applyIndicators(indicators) {
      currentIndicators = indicators || { activeIndicators: [] };
      if (!mainSeries) return;

      var activeList = Array.isArray(currentIndicators.activeIndicators)
        ? currentIndicators.activeIndicators
        : [];
      var showMa = activeList.indexOf('MA') >= 0;
      var hasMa5 = showMa && Array.isArray(currentIndicators.sma5) && currentIndicators.sma5.length > 0;
      var hasMa10 = showMa && Array.isArray(currentIndicators.sma10) && currentIndicators.sma10.length > 0;
      var showMa50 = activeList.indexOf('MA50') >= 0;
      var showEma = activeList.indexOf('EMA') >= 0;
      var showBoll = activeList.indexOf('BOLL') >= 0;
      var showRsi = activeList.indexOf('RSI') >= 0;
      var showMacd = activeList.indexOf('MACD') >= 0;

      var sig = [
        showMa ? 'MA' : '',
        hasMa5 ? 'MA5' : '',
        hasMa10 ? 'MA10' : '',
        showMa50 ? 'MA50' : '',
        showEma ? 'EMA' : '',
        showBoll ? 'BOLL' : '',
        showRsi ? 'RSI' : '',
        showMacd ? 'MACD' : '',
      ].join('|');

      var indColors = getIndicatorPalette();

      if (sig !== activeIndicatorSig) {
        clearIndicatorSeries(false);
        var basePanes = currentSeparateVolume ? 2 : 1;
        var desiredPanes = basePanes + (showRsi ? 1 : 0) + (showMacd ? 1 : 0);

        try {
          var existingPanes = chart.panes();
          while (existingPanes.length > desiredPanes) {
            chart.removePane(existingPanes.length - 1);
            existingPanes = chart.panes();
          }
        } catch (e) {}

        var commonOverlayOpts = {
          lineWidth: 1.5,
          priceLineVisible: false,
          lastValueVisible: false,
          crosshairMarkerVisible: false,
        };

        if (hasMa5) {
          overlaySeries.sma5 = chart.addSeries(
            LWC.LineSeries,
            Object.assign({}, commonOverlayOpts, { color: indColors.sma5 }),
            0
          );
        }

        if (hasMa10) {
          overlaySeries.sma10 = chart.addSeries(
            LWC.LineSeries,
            Object.assign({}, commonOverlayOpts, { color: indColors.sma10 }),
            0
          );
        }

        if (showMa) {
          overlaySeries.sma20 = chart.addSeries(
            LWC.LineSeries,
            Object.assign({}, commonOverlayOpts, { color: indColors.sma20 }),
            0
          );
        }

        if (showMa50) {
          overlaySeries.sma50 = chart.addSeries(
            LWC.LineSeries,
            Object.assign({}, commonOverlayOpts, { color: indColors.sma50 }),
            0
          );
        }

        if (showEma) {
          overlaySeries.ema12 = chart.addSeries(
            LWC.LineSeries,
            Object.assign({}, commonOverlayOpts, { color: indColors.ema12 }),
            0
          );
          overlaySeries.ema26 = chart.addSeries(
            LWC.LineSeries,
            Object.assign({}, commonOverlayOpts, { color: indColors.ema26 }),
            0
          );
        }

        if (showBoll) {
          overlaySeries.bollUpper = chart.addSeries(
            LWC.LineSeries,
            Object.assign({}, commonOverlayOpts, {
              color: indColors.bollBand,
              lineWidth: 1.2,
            }),
            0
          );
          overlaySeries.bollMiddle = chart.addSeries(
            LWC.LineSeries,
            Object.assign({}, commonOverlayOpts, {
              color: indColors.bollMid,
              lineWidth: 1,
              lineStyle: LWC.LineStyle.Dashed,
            }),
            0
          );
          overlaySeries.bollLower = chart.addSeries(
            LWC.LineSeries,
            Object.assign({}, commonOverlayOpts, {
              color: indColors.bollBand,
              lineWidth: 1.2,
            }),
            0
          );
        }

        var nextPaneIdx = currentSeparateVolume ? 2 : 1;

        if (showRsi) {
          var rsiPane = nextPaneIdx;
          nextPaneIdx += 1;
          rsiSeries = chart.addSeries(
            LWC.LineSeries,
            {
              color: indColors.rsi,
              lineWidth: 1.5,
              priceLineVisible: false,
              lastValueVisible: true,
              priceFormat: { type: 'custom', formatter: formatDecimal, minMove: 0.1 },
              autoscaleInfoProvider: function () {
                return { priceRange: { minValue: 0, maxValue: 100 } };
              },
            },
            rsiPane
          );
          rsiSeries.priceScale().applyOptions({
            scaleMargins: { top: 0.12, bottom: 0.12 },
          });
          rsiSeries.createPriceLine({
            price: 70,
            color: toRgba(theme.down, 0.7),
            lineWidth: 1,
            lineStyle: LWC.LineStyle.Dashed,
            axisLabelVisible: true,
            title: '70',
          });
          rsiSeries.createPriceLine({
            price: 30,
            color: toRgba(theme.up, 0.7),
            lineWidth: 1,
            lineStyle: LWC.LineStyle.Dashed,
            axisLabelVisible: true,
            title: '30',
          });
        }

        if (showMacd) {
          var macdPane = nextPaneIdx;
          macdSeries.hist = chart.addSeries(
            LWC.HistogramSeries,
            {
              priceLineVisible: false,
              lastValueVisible: false,
              priceFormat: { type: 'custom', formatter: formatDecimal, minMove: 1 },
            },
            macdPane
          );
          macdSeries.macd = chart.addSeries(
            LWC.LineSeries,
            {
              color: indColors.macdLine,
              lineWidth: 1.5,
              priceLineVisible: false,
              lastValueVisible: true,
              priceFormat: { type: 'custom', formatter: formatDecimal, minMove: 1 },
            },
            macdPane
          );
          macdSeries.signal = chart.addSeries(
            LWC.LineSeries,
            {
              color: indColors.macdSignal,
              lineWidth: 1.3,
              priceLineVisible: false,
              lastValueVisible: false,
              priceFormat: { type: 'custom', formatter: formatDecimal, minMove: 1 },
            },
            macdPane
          );
        }

        try {
          var allPanes = chart.panes();
          if (currentSeparateVolume) {
            if (allPanes.length === 2) {
              allPanes[0].setStretchFactor(0.74);
              allPanes[1].setStretchFactor(0.26);
            } else if (allPanes.length === 3) {
              allPanes[0].setStretchFactor(0.56);
              allPanes[1].setStretchFactor(0.22);
              allPanes[2].setStretchFactor(0.22);
            } else if (allPanes.length >= 4) {
              allPanes[0].setStretchFactor(0.48);
              allPanes[1].setStretchFactor(0.18);
              allPanes[2].setStretchFactor(0.17);
              allPanes[3].setStretchFactor(0.17);
            }
          } else {
            if (allPanes.length === 1) {
              allPanes[0].setStretchFactor(1);
            } else if (allPanes.length === 2) {
              allPanes[0].setStretchFactor(0.7);
              allPanes[1].setStretchFactor(0.3);
            } else if (allPanes.length >= 3) {
              allPanes[0].setStretchFactor(0.56);
              allPanes[1].setStretchFactor(0.22);
              allPanes[2].setStretchFactor(0.22);
            }
          }
        } catch (e) {}

        activeIndicatorSig = sig;
      }

      if (hasMa5 && overlaySeries.sma5) {
        overlaySeries.sma5.setData(currentIndicators.sma5 || []);
      }
      if (hasMa10 && overlaySeries.sma10) {
        overlaySeries.sma10.setData(currentIndicators.sma10 || []);
      }
      if (showMa && overlaySeries.sma20) {
        overlaySeries.sma20.setData(currentIndicators.sma20 || []);
      }
      if (showMa50 && overlaySeries.sma50) {
        overlaySeries.sma50.setData(currentIndicators.sma50 || []);
      }
      if (showEma && overlaySeries.ema12 && overlaySeries.ema26) {
        overlaySeries.ema12.setData(currentIndicators.ema12 || []);
        overlaySeries.ema26.setData(currentIndicators.ema26 || []);
      }
      if (
        showBoll &&
        overlaySeries.bollUpper &&
        overlaySeries.bollMiddle &&
        overlaySeries.bollLower
      ) {
        var b = currentIndicators.boll || { upper: [], middle: [], lower: [] };
        overlaySeries.bollUpper.setData(b.upper || []);
        overlaySeries.bollMiddle.setData(b.middle || []);
        overlaySeries.bollLower.setData(b.lower || []);
      }
      if (showRsi && rsiSeries) {
        rsiSeries.setData(currentIndicators.rsi14 || []);
      }
      if (showMacd && macdSeries.hist && macdSeries.macd && macdSeries.signal) {
        var m = currentIndicators.macd || { macdLine: [], signalLine: [], histogram: [] };
        macdSeries.hist.setData(
          (m.histogram || []).map(function (pt) {
            return {
              time: pt.time,
              value: pt.value,
              color: pt.isPositive ? toRgba(theme.up, 0.65) : toRgba(theme.down, 0.65),
            };
          })
        );
        macdSeries.macd.setData(m.macdLine || []);
        macdSeries.signal.setData(m.signalLine || []);
      }
      if (volumeMaSeries && currentIndicators.volumeMa20) {
        volumeMaSeries.setData(currentIndicators.volumeMa20);
      }
    }

    function toBarSortKey(t) {
      if (typeof t === 'number') return t;
      var ms = Date.parse(String(t));
      return isFinite(ms) ? Math.floor(ms / 1000) : 0;
    }

    function normalizeIncomingBars(bars) {
      if (!Array.isArray(bars)) return [];
      var byTime = new Map();
      for (var i = 0; i < bars.length; i++) {
        var b = bars[i];
        if (
          !b ||
          !isFinite(b.open) ||
          !isFinite(b.high) ||
          !isFinite(b.low) ||
          !isFinite(b.close)
        ) {
          continue;
        }
        var t = normalizeTime(b.time);
        if (t == null) continue;
        byTime.set(t, {
          time: t,
          open: Number(b.open),
          high: Number(b.high),
          low: Number(b.low),
          close: Number(b.close),
          volume: isFinite(b.volume) ? Number(b.volume) : 0,
        });
      }
      var list = Array.from(byTime.values());
      list.sort(function (a, b) {
        return toBarSortKey(a.time) - toBarSortKey(b.time);
      });
      return list;
    }

    function renderAllData(bars, mode, refPrice, separateVolume, indicators, markers, fitContent) {
      currentBars = normalizeIncomingBars(bars);
      currentHasDecimals = currentBars.some(function (b) {
        return (
          Math.abs(b.close - Math.round(b.close)) > 0.001 ||
          Math.abs(b.open - Math.round(b.open)) > 0.001
        );
      });
      if (refPrice !== undefined) {
        currentRefPrice = refPrice;
      }
      if (markers !== undefined) {
        currentMarkers = Array.isArray(markers) ? markers : [];
      }
      ensureSeriesForMode(mode, separateVolume !== undefined ? separateVolume : currentSeparateVolume);

      if (mode === 'line') {
        mainSeries.setData(
          currentBars.map(function (b) {
            return { time: b.time, value: b.close };
          })
        );
        applyRefPriceLine();
      } else {
        mainSeries.setData(
          currentBars.map(function (b) {
            var flat = b.close === b.open;
            if (flat) {
              return {
                time: b.time,
                open: b.open,
                high: b.high,
                low: b.low,
                close: b.close,
                color: theme.ref,
                borderColor: theme.ref,
                wickColor: theme.ref,
              };
            }
            return {
              time: b.time,
              open: b.open,
              high: b.high,
              low: b.low,
              close: b.close,
            };
          })
        );
      }

      if (volumeSeries) {
        volumeSeries.setData(
          currentBars.map(function (b) {
            var volColor =
              b.close > b.open
                ? toRgba(theme.up, 0.5)
                : b.close < b.open
                  ? toRgba(theme.down, 0.5)
                  : toRgba(theme.ref, 0.5);
            return { time: b.time, value: b.volume, color: volColor };
          })
        );
      }

      if (indicators !== undefined) {
        applyIndicators(indicators);
      } else if (currentIndicators) {
        applyIndicators(currentIndicators);
      }

      applyMarkers(currentMarkers);

      if (fitContent !== false && currentBars.length > 0) {
        if (currentBars.length > 55) {
          chart.timeScale().setVisibleLogicalRange({
            from: Math.max(0, currentBars.length - 55),
            to: currentBars.length + 3,
          });
        } else {
          chart.timeScale().fitContent();
        }
      }
    }

    function applyGridAndPan() {
      var allowChartDrag =
        currentPanEnabled &&
        !isEditDragging &&
        (currentDrawingsLocked ||
          currentDrawingTool === 'NONE' ||
          currentDrawingTool === 'HORIZONTAL_LINE');
      chart.applyOptions({
        grid: {
          vertLines: {
            color: toRgba(theme.grid, 0.55),
            visible: currentShowGrid,
          },
          horzLines: {
            color: toRgba(theme.grid, 0.55),
            visible: currentShowGrid,
          },
        },
        handleScroll: {
          mouseWheel: currentPanEnabled,
          pressedMouseMove: allowChartDrag,
          horzTouchDrag: allowChartDrag,
          vertTouchDrag: false,
        },
        handleScale: {
          axisPressedMouseMove: currentPanEnabled,
          mouseWheel: currentPanEnabled,
          pinch: currentPanEnabled,
        },
      });
    }

    function applyWatermark(text) {
      currentWatermark = typeof text === 'string' ? text.trim() : '';
      if (!LWC.createTextWatermark) return;
      try {
        if (!currentWatermark) {
          if (watermarkPlugin) {
            watermarkPlugin.detach();
            watermarkPlugin = null;
          }
          return;
        }
        var firstPane = chart.panes()[0];
        if (!firstPane) return;
        var opts = {
          horzAlign: 'center',
          vertAlign: 'center',
          lines: [
            {
              text: currentWatermark,
              color: toRgba(theme.textMuted, theme.mode === 'dark' ? 0.14 : 0.11),
              fontSize: 22,
              fontStyle: 'bold',
            },
          ],
        };
        if (!watermarkPlugin) {
          watermarkPlugin = LWC.createTextWatermark(firstPane, opts);
        } else {
          watermarkPlugin.applyOptions(opts);
        }
      } catch (e) {}
    }

    function applyTheme(nextTheme) {
      theme = nextTheme;
      document.documentElement.style.background = theme.bg;
      document.body.style.background = theme.bg;
      chart.applyOptions({
        layout: {
          background: { type: 'solid', color: theme.bg },
          textColor: theme.textMuted,
        },
        grid: {
          vertLines: {
            color: toRgba(theme.grid, 0.55),
            visible: currentShowGrid,
          },
          horzLines: {
            color: toRgba(theme.grid, 0.55),
            visible: currentShowGrid,
          },
        },
        rightPriceScale: { borderColor: theme.border },
        timeScale: { borderColor: theme.border },
        crosshair: {
          vertLine: {
            color: toRgba(theme.textMuted, 0.7),
            labelBackgroundColor: theme.brand,
          },
          horzLine: {
            color: toRgba(theme.textMuted, 0.7),
            labelBackgroundColor: theme.brand,
          },
        },
      });
      activeIndicatorSig = '';
      renderAllData(
        currentBars,
        currentMode,
        currentRefPrice,
        currentSeparateVolume,
        currentIndicators,
        currentMarkers,
        false
      );
      applyWatermark(currentWatermark);
      if (drawingCtrl) {
        drawingCtrl.refreshTheme();
      }
    }

    function dispatch(cmd) {
      if (!cmd || !cmd.type) return;
      try {
      if (cmd.type === 'SET_DATA') {
        renderAllData(
          cmd.payload.bars,
          cmd.payload.mode,
          cmd.payload.referencePrice,
          cmd.payload.separateVolumePane,
          cmd.payload.indicators,
          cmd.payload.markers,
          cmd.payload.fitContent
        );
        if (cmd.payload.autoScale !== undefined) {
          chart.priceScale('right').applyOptions({ autoScale: Boolean(cmd.payload.autoScale) });
        }
        if (cmd.payload.showGrid !== undefined) {
          currentShowGrid = Boolean(cmd.payload.showGrid);
        }
        if (cmd.payload.panEnabled !== undefined) {
          currentPanEnabled = Boolean(cmd.payload.panEnabled);
        }
        if (cmd.payload.drawingTool !== undefined) {
          currentDrawingTool = cmd.payload.drawingTool || 'NONE';
        }
        if (cmd.payload.drawingsLocked !== undefined) {
          currentDrawingsLocked = Boolean(cmd.payload.drawingsLocked);
        }
        applyGridAndPan();
        if (cmd.payload.watermarkText !== undefined) {
          applyWatermark(cmd.payload.watermarkText);
        }
        if (drawingCtrl) {
          if (cmd.payload.drawings !== undefined) {
            drawingCtrl.setDrawings(cmd.payload.drawings);
          }
          if (cmd.payload.drawingTool !== undefined) {
            drawingCtrl.setTool(cmd.payload.drawingTool);
          }
          if (cmd.payload.magnetEnabled !== undefined) {
            drawingCtrl.setMagnet(cmd.payload.magnetEnabled);
          }
          if (cmd.payload.drawingsLocked !== undefined) {
            drawingCtrl.setLocked(cmd.payload.drawingsLocked);
          }
          if (cmd.payload.drawingsHidden !== undefined) {
            drawingCtrl.setHidden(cmd.payload.drawingsHidden);
          }
        }
      } else if (cmd.type === 'UPDATE_TICK') {
        var b = cmd.payload.bar;
        if (!b || !isFinite(b.open) || !isFinite(b.high) || !isFinite(b.low) || !isFinite(b.close)) {
          return;
        }
        if (!mainSeries || cmd.payload.mode !== currentMode || currentBars.length === 0) {
          if (currentBars.length > 0) {
            renderAllData(
              currentBars,
              cmd.payload.mode,
              currentRefPrice,
              currentSeparateVolume,
              cmd.payload.indicators,
              cmd.payload.markers,
              false
            );
          }
          return;
        }
        var lastBar = currentBars[currentBars.length - 1];
        if (toBarSortKey(b.time) < toBarSortKey(lastBar.time)) {
          return;
        }
        if (lastBar.time === b.time) {
          currentBars[currentBars.length - 1] = b;
        } else {
          currentBars.push(b);
        }
        if (currentMode === 'line') {
          mainSeries.update({ time: b.time, value: b.close });
        } else {
          if (b.close === b.open) {
            mainSeries.update({
              time: b.time,
              open: b.open,
              high: b.high,
              low: b.low,
              close: b.close,
              color: theme.ref,
              borderColor: theme.ref,
              wickColor: theme.ref,
            });
          } else {
            mainSeries.update({
              time: b.time,
              open: b.open,
              high: b.high,
              low: b.low,
              close: b.close,
            });
          }
          if (volumeSeries) {
            var vc =
              b.close > b.open
                ? toRgba(theme.up, 0.48)
                : b.close < b.open
                  ? toRgba(theme.down, 0.48)
                  : toRgba(theme.ref, 0.48);
            volumeSeries.update({ time: b.time, value: b.volume, color: vc });
          }
        }
        if (cmd.payload.indicators) {
          applyIndicators(cmd.payload.indicators);
        }
        if (cmd.payload.markers) {
          applyMarkers(cmd.payload.markers);
        }
      } else if (cmd.type === 'SET_INDICATORS') {
        applyIndicators(cmd.payload.indicators);
      } else if (cmd.type === 'SET_MARKERS') {
        applyMarkers(cmd.payload.markers);
      } else if (cmd.type === 'SET_DRAWING_TOOL') {
        currentDrawingTool = cmd.payload.tool || 'NONE';
        applyGridAndPan();
        if (drawingCtrl) {
          drawingCtrl.setTool(cmd.payload.tool);
        }
      } else if (cmd.type === 'SET_DRAWINGS') {
        if (drawingCtrl) {
          drawingCtrl.setDrawings(cmd.payload.drawings);
        }
      } else if (cmd.type === 'SET_MAGNET') {
        if (drawingCtrl) {
          drawingCtrl.setMagnet(cmd.payload.enabled);
        }
      } else if (cmd.type === 'SET_DRAWING_LOCKED') {
        currentDrawingsLocked = Boolean(cmd.payload.locked);
        applyGridAndPan();
        if (drawingCtrl) {
          drawingCtrl.setLocked(cmd.payload.locked);
        }
      } else if (cmd.type === 'SET_DRAWINGS_HIDDEN') {
        if (drawingCtrl) {
          drawingCtrl.setHidden(cmd.payload.hidden);
        }
      } else if (cmd.type === 'SET_AUTO_SCALE') {
        chart.priceScale('right').applyOptions({
          autoScale: Boolean(cmd.payload.autoScale),
        });
      } else if (cmd.type === 'SET_GRID') {
        currentShowGrid = Boolean(cmd.payload.visible);
        applyGridAndPan();
      } else if (cmd.type === 'SET_PAN_ENABLED') {
        currentPanEnabled = Boolean(cmd.payload.enabled);
        applyGridAndPan();
      } else if (cmd.type === 'SET_WATERMARK') {
        applyWatermark(cmd.payload.text);
      } else if (cmd.type === 'SET_VISIBLE_RANGE') {
        if (cmd.payload.fitContent) {
          chart.timeScale().fitContent();
        } else if (
          typeof cmd.payload.fromDate === 'string' &&
          typeof cmd.payload.toDate === 'string'
        ) {
          if (!currentBars || currentBars.length === 0) return;
          var totalBars = currentBars.length;
          var parseUtc7YmdHhmm = function (ymdStr, hhmmStr, isEnd) {
            var m = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(String(ymdStr || '').trim());
            if (!m) return NaN;
            var yr = Number(m[1]);
            var mo = Number(m[2]) - 1;
            var dy = Number(m[3]);
            var tm = /^(\\d{1,2}):(\\d{2})$/.exec(String(hhmmStr || '').trim());
            var hr = tm ? Number(tm[1]) : (isEnd ? 23 : 0);
            var mn = tm ? Number(tm[2]) : (isEnd ? 59 : 0);
            var sc = isEnd ? 59 : 0;
            return Math.floor(Date.UTC(yr, mo, dy, hr - 7, mn, sc) / 1000);
          };
          var fromTimeStr =
            typeof cmd.payload.fromTime === 'string' && cmd.payload.fromTime
              ? cmd.payload.fromTime
              : '00:00';
          var toTimeStr =
            typeof cmd.payload.toTime === 'string' && cmd.payload.toTime
              ? cmd.payload.toTime
              : '23:59';
          var fromSec = parseUtc7YmdHhmm(cmd.payload.fromDate, fromTimeStr, false);
          if (!isFinite(fromSec) && cmd.payload.fromDateTime) {
            fromSec = Date.parse(cmd.payload.fromDateTime) / 1000;
          }
          var toSec = parseUtc7YmdHhmm(cmd.payload.toDate, toTimeStr, true);
          if (!isFinite(toSec) && cmd.payload.toDateTime) {
            toSec = Date.parse(cmd.payload.toDateTime) / 1000;
          }
          if (!isFinite(fromSec) || !isFinite(toSec)) {
            chart.timeScale().fitContent();
            return;
          }
          var toBarStartSec = function (t) {
            if (typeof t === 'number') return t;
            var parsed = parseUtc7YmdHhmm(t, '00:00', false);
            if (isFinite(parsed)) return parsed;
            var ms = Date.parse(String(t));
            return isFinite(ms) ? Math.floor(ms / 1000) : NaN;
          };
          var toBarEndSec = function (t) {
            if (typeof t === 'number') return t;
            var parsed = parseUtc7YmdHhmm(t, '23:59', true);
            if (isFinite(parsed)) return parsed;
            var ms = Date.parse(String(t));
            return isFinite(ms) ? Math.floor(ms / 1000) : NaN;
          };
          var firstSec = toBarStartSec(currentBars[0].time);
          var lastSec = toBarEndSec(currentBars[totalBars - 1].time);

          var applySafeIndexRange = function (startIdx, endIdx) {
            var sIdx = Math.max(0, Math.min(totalBars - 1, startIdx));
            var eIdx = Math.max(sIdx, Math.min(totalBars - 1, endIdx));
            if (eIdx - sIdx + 1 < Math.min(totalBars, 12)) {
              sIdx = Math.max(0, eIdx - 14);
              if (eIdx - sIdx + 1 < Math.min(totalBars, 12)) {
                eIdx = Math.min(totalBars - 1, sIdx + 14);
              }
            }
            if (totalBars <= 2 || eIdx - sIdx < 2) {
              chart.timeScale().fitContent();
              return;
            }
            try {
              chart.timeScale().setVisibleRange({
                from: currentBars[sIdx].time,
                to: currentBars[eIdx].time,
              });
              var vr = chart.timeScale().getVisibleLogicalRange
                ? chart.timeScale().getVisibleLogicalRange()
                : null;
              if (!vr || !isFinite(vr.from) || !isFinite(vr.to) || (vr.to - vr.from) < 1.5) {
                chart.timeScale().setVisibleLogicalRange({
                  from: Math.max(-0.5, sIdx - 0.5),
                  to: Math.min(totalBars + 2, eIdx + 1.5),
                });
              }
            } catch (e) {
              try {
                chart.timeScale().setVisibleLogicalRange({
                  from: Math.max(-0.5, sIdx - 0.5),
                  to: Math.min(totalBars + 2, eIdx + 1.5),
                });
              } catch (e2) {
                chart.timeScale().fitContent();
              }
            }
          };

          if (!isFinite(firstSec) || !isFinite(lastSec)) {
            chart.timeScale().fitContent();
          } else if (toSec < firstSec) {
            applySafeIndexRange(0, Math.min(totalBars - 1, 14));
            postOut({
              type: 'RANGE_CLAMPED',
              message: 'Khoảng thời gian sớm hơn dữ liệu nến, đã tự co về vùng đầu.',
            });
          } else if (fromSec > lastSec) {
            applySafeIndexRange(Math.max(0, totalBars - 15), totalBars - 1);
            postOut({
              type: 'RANGE_CLAMPED',
              message: 'Khoảng thời gian muộn hơn nến mới nhất, đã co về cuối dữ liệu.',
            });
          } else {
            var fromIdx = -1;
            var toIdx = -1;
            for (var bi = 0; bi < totalBars; bi++) {
              if (toBarEndSec(currentBars[bi].time) >= fromSec) {
                fromIdx = bi;
                break;
              }
            }
            for (var bj = totalBars - 1; bj >= 0; bj--) {
              if (toBarStartSec(currentBars[bj].time) <= toSec) {
                toIdx = bj;
                break;
              }
            }
            if (fromIdx < 0) fromIdx = 0;
            if (toIdx < 0) toIdx = totalBars - 1;
            if (toIdx < fromIdx) {
              var midIdx = Math.max(0, Math.min(totalBars - 1, fromIdx));
              fromIdx = Math.max(0, midIdx - 12);
              toIdx = Math.min(totalBars - 1, midIdx + 2);
            }
            applySafeIndexRange(fromIdx, toIdx);
            if (fromSec < firstSec || toSec > lastSec) {
              postOut({
                type: 'RANGE_CLAMPED',
                message: 'Một phần khoảng ngày ngoài phạm vi nến, đã co về biên dữ liệu gần nhất.',
              });
            }
          }
        } else if (
          typeof cmd.payload.from === 'number' &&
          typeof cmd.payload.to === 'number'
        ) {
          chart.timeScale().setVisibleLogicalRange({
            from: cmd.payload.from,
            to: cmd.payload.to,
          });
        }
      } else if (cmd.type === 'SET_MODE') {
        renderAllData(
          currentBars,
          cmd.payload.mode,
          cmd.payload.referencePrice,
          currentSeparateVolume,
          currentIndicators,
          currentMarkers,
          true
        );
      } else if (cmd.type === 'SET_THEME') {
        applyTheme(cmd.payload.theme);
      } else if (cmd.type === 'FIT_CONTENT') {
        chart.timeScale().fitContent();
      }
      } catch (dispatchErr) {
        postOut({
          type: 'ERROR',
          message:
            dispatchErr && dispatchErr.message
              ? String(dispatchErr.message)
              : 'Chart dispatch failed',
        });
      }
    }

    if (window.__FINPULSE_DRAWINGS__ && window.__FINPULSE_DRAWINGS__.createController) {
      drawingCtrl = window.__FINPULSE_DRAWINGS__.createController({
        getChart: function () { return chart; },
        getTheme: function () { return theme; },
        getBars: function () { return currentBars; },
        normalizeTime: normalizeTime,
        formatPrice: function (v) { return formatCompactAxisValue(v, false); },
        setPanLockedForEdit: function (lockedForEdit) {
          isEditDragging = Boolean(lockedForEdit);
          applyGridAndPan();
        },
        postOut: postOut,
      });
    }

    window.__FINPULSE_CHART__ = { dispatch: dispatch };

    window.addEventListener('message', function (ev) {
      try {
        var parsed = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data;
        dispatch(parsed);
      } catch (e) {}
    });

    chart.subscribeClick(function (param) {
      if (drawingCtrl) {
        drawingCtrl.handleClick(param);
      }
    });

    if (chart.subscribeDblClick) {
      chart.subscribeDblClick(function (param) {
        if (drawingCtrl) {
          drawingCtrl.handleClick(param);
        }
      });
    }

    function getLocalPoint(clientX, clientY) {
      var rect = el.getBoundingClientRect();
      return {
        x: clientX - rect.left,
        y: clientY - rect.top,
      };
    }

    var lastTouchAt = 0;

    el.addEventListener(
      'touchstart',
      function (ev) {
        lastTouchAt = Date.now();
        if (!drawingCtrl || !ev.touches || ev.touches.length !== 1) return;
        var pt = getLocalPoint(ev.touches[0].clientX, ev.touches[0].clientY);
        drawingCtrl.handlePointerDown(pt.x, pt.y);
      },
      { passive: true }
    );
    el.addEventListener(
      'touchmove',
      function (ev) {
        lastTouchAt = Date.now();
        if (!drawingCtrl || !ev.touches || ev.touches.length !== 1) return;
        var pt = getLocalPoint(ev.touches[0].clientX, ev.touches[0].clientY);
        drawingCtrl.handlePointerMove(pt.x, pt.y);
      },
      { passive: true }
    );
    el.addEventListener(
      'touchend',
      function (ev) {
        lastTouchAt = Date.now();
        if (!drawingCtrl || !ev.changedTouches || !ev.changedTouches[0]) return;
        var pt = getLocalPoint(
          ev.changedTouches[0].clientX,
          ev.changedTouches[0].clientY
        );
        drawingCtrl.handlePointerUp(pt.x, pt.y);
      },
      { passive: true }
    );
    el.addEventListener('mousedown', function (ev) {
      if (Date.now() - lastTouchAt < 600) return;
      if (!drawingCtrl || ev.button !== 0) return;
      var pt = getLocalPoint(ev.clientX, ev.clientY);
      drawingCtrl.handlePointerDown(pt.x, pt.y);
    });
    el.addEventListener('mousemove', function (ev) {
      if (Date.now() - lastTouchAt < 600) return;
      if (!drawingCtrl) return;
      var pt = getLocalPoint(ev.clientX, ev.clientY);
      drawingCtrl.handlePointerMove(pt.x, pt.y);
    });
    window.addEventListener('mouseup', function (ev) {
      if (Date.now() - lastTouchAt < 600) return;
      if (!drawingCtrl) return;
      var pt = getLocalPoint(ev.clientX, ev.clientY);
      drawingCtrl.handlePointerUp(pt.x, pt.y);
    });

    chart.subscribeCrosshairMove(function (param) {
      if (drawingCtrl) {
        drawingCtrl.handleCrosshairMove(param);
      }
      if (!param || param.time == null || !param.point || param.point.x < 0 || param.point.y < 0) {
        postOut({ type: 'CROSSHAIR', time: null });
        return;
      }
      postOut({ type: 'CROSSHAIR', time: normalizeTime(param.time) });
    });

    if (typeof ResizeObserver !== 'undefined') {
      var ro = new ResizeObserver(function (entries) {
        if (!entries || !entries[0]) return;
        var rect = entries[0].contentRect;
        if (rect && rect.width > 0 && rect.height > 0) {
          chart.applyOptions({
            width: Math.floor(rect.width),
            height: Math.floor(rect.height),
          });
        }
      });
      ro.observe(el);
    }

    postOut({ type: 'READY' });
  } catch (err) {
    postOut({
      type: 'ERROR',
      message: err && err.message ? String(err.message) : 'Chart init failed',
    });
  }
})();
</script>
</body>
</html>`;
}

let canvasCounter = 0;

function isIncrementalTick(
  prevBars: NormalizedChartBar[],
  nextBars: NormalizedChartBar[]
): boolean {
  if (prevBars.length === 0 || nextBars.length === 0) return false;
  if (
    nextBars.length !== prevBars.length &&
    nextBars.length !== prevBars.length + 1
  ) {
    return false;
  }
  const sharedCheckCount =
    nextBars.length === prevBars.length
      ? prevBars.length - 1
      : prevBars.length;
  for (let i = 0; i < sharedCheckCount; i++) {
    if (prevBars[i].chartTime !== nextBars[i].chartTime) {
      return false;
    }
  }
  if (
    nextBars.length === prevBars.length &&
    prevBars[prevBars.length - 1].chartTime !==
      nextBars[nextBars.length - 1].chartTime
  ) {
    return false;
  }
  return true;
}

/**
 * Portable WebView (iOS/Android) + iframe (Web) wrapper around offline TradingView Lightweight Charts v5,
 * supporting overlay/sub-pane indicators, BUY/SELL markers, theme sync, and incremental Live Ticks.
 */
export const TradingChartCanvas = forwardRef<
  TradingChartCanvasHandle,
  TradingChartCanvasProps
>(function TradingChartCanvas(
  {
    bars,
    mode,
    theme,
    referencePrice = null,
    separateVolumePane = false,
    indicators,
    markers,
    drawings,
    drawingTool = 'NONE',
    magnetEnabled = false,
    drawingsLocked = false,
    drawingsHidden = false,
    autoScale = true,
    showGrid = true,
    panEnabled = true,
    watermarkText = '',
    height,
    onCrosshairTimeChange,
    onDrawingsChange,
    onDrawingDraftChange,
    onRangeClamped,
    onReady,
    onError,
  },
  ref
) {
  const webViewRef = useRef<any>(null);
  const iframeRef = useRef<any>(null);
  const readyRef = useRef(false);
  const queueRef = useRef<ChartBridgeInboundCommand[]>([]);

  const canvasId = useMemo(() => {
    canvasCounter += 1;
    return `fp-lwc-${canvasCounter}`;
  }, []);

  const initialThemeRef = useRef<ChartThemePalette>(theme);
  const initialHtml = useMemo(
    () => buildOfflineChartHtml(initialThemeRef.current, canvasId),
    [canvasId]
  );

  const postToSurface = useCallback((cmd: ChartBridgeInboundCommand) => {
    if (Platform.OS === 'web') {
      const targetWin = iframeRef.current?.contentWindow;
      if (targetWin?.postMessage) {
        targetWin.postMessage(JSON.stringify(cmd), '*');
      }
      return;
    }
    if (webViewRef.current?.injectJavaScript) {
      const serialized = JSON.stringify(cmd);
      webViewRef.current.injectJavaScript(
        `window.__FINPULSE_CHART__&&window.__FINPULSE_CHART__.dispatch(${serialized});true;`
      );
    }
  }, []);

  const flushQueue = useCallback(() => {
    if (!readyRef.current || queueRef.current.length === 0) return;
    const pending = queueRef.current.splice(0, queueRef.current.length);
    for (const cmd of pending) {
      postToSurface(cmd);
    }
  }, [postToSurface]);

  const sendCommand = useCallback(
    (cmd: ChartBridgeInboundCommand) => {
      if (!readyRef.current) {
        if (cmd.type === 'SET_DATA') {
          queueRef.current = queueRef.current.filter(
            (q) =>
              q.type !== 'SET_DATA' &&
              q.type !== 'UPDATE_TICK' &&
              q.type !== 'SET_INDICATORS' &&
              q.type !== 'SET_MARKERS'
          );
        } else if (cmd.type === 'SET_INDICATORS') {
          queueRef.current = queueRef.current.filter(
            (q) => q.type !== 'SET_INDICATORS'
          );
        } else if (cmd.type === 'SET_MARKERS') {
          queueRef.current = queueRef.current.filter(
            (q) => q.type !== 'SET_MARKERS'
          );
        }
        queueRef.current.push(cmd);
        return;
      }
      postToSurface(cmd);
    },
    [postToSurface]
  );

  useImperativeHandle(
    ref,
    () => ({
      sendCommand,
      fitContent: () => sendCommand({ type: 'FIT_CONTENT' }),
    }),
    [sendCommand]
  );

  const handleOutboundMessage = useCallback(
    (raw: unknown) => {
      try {
        const msg = (
          typeof raw === 'string' ? JSON.parse(raw) : raw
        ) as ChartBridgeOutboundMessage & {
          source?: string;
          canvasId?: string;
        };
        if (msg?.source && msg.source !== 'FINPULSE_LWC') return;
        if (msg?.canvasId && msg.canvasId !== canvasId) return;

        if (msg.type === 'READY') {
          readyRef.current = true;
          flushQueue();
          onReady?.();
        } else if (msg.type === 'CROSSHAIR') {
          onCrosshairTimeChange?.(msg.time ?? null);
        } else if (msg.type === 'DRAWINGS_CHANGE') {
          onDrawingsChange?.(Array.isArray(msg.drawings) ? msg.drawings : []);
        } else if (msg.type === 'DRAWING_DRAFT') {
          onDrawingDraftChange?.(msg.step, msg.tool);
        } else if (msg.type === 'RANGE_CLAMPED') {
          onRangeClamped?.(msg.message);
        } else if (msg.type === 'ERROR') {
          onError?.(msg.message);
        }
      } catch {
        // Ignore unrelated or malformed bridge messages
      }
    },
    [
      canvasId,
      flushQueue,
      onCrosshairTimeChange,
      onDrawingsChange,
      onDrawingDraftChange,
      onRangeClamped,
      onReady,
      onError,
    ]
  );

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const listener = (ev: MessageEvent) => {
      handleOutboundMessage(ev.data);
    };
    window.addEventListener('message', listener);
    return () => window.removeEventListener('message', listener);
  }, [handleOutboundMessage]);

  const prevSnapshotRef = useRef<{
    bars: NormalizedChartBar[];
    mode: ChartRenderMode;
    themeKey: string;
    referencePrice: number | null;
    separateVolumePane: boolean;
    indicators?: ChartIndicatorsPayload;
    markers?: NormalizedChartMarker[];
    drawings?: ChartDrawingItem[];
    drawingTool?: ChartDrawingTool;
    magnetEnabled: boolean;
    drawingsLocked: boolean;
    drawingsHidden: boolean;
    autoScale: boolean;
    showGrid: boolean;
    panEnabled: boolean;
    watermarkText: string;
  } | null>(null);

  useEffect(() => {
    const themeKey = [
      theme.mode,
      theme.bg,
      theme.text,
      theme.grid,
      theme.up,
      theme.down,
      theme.ref,
      theme.brand,
    ].join('|');
    const normalizedRef =
      typeof referencePrice === 'number' && Number.isFinite(referencePrice)
        ? referencePrice
        : null;

    const prev = prevSnapshotRef.current;

    if (!prev) {
      sendCommand({
        type: 'SET_DATA',
        payload: {
          bars: bars.map((b) => ({
            time: b.chartTime,
            open: b.open,
            high: b.high,
            low: b.low,
            close: b.close,
            volume: b.volume,
          })),
          mode,
          referencePrice: normalizedRef,
          separateVolumePane,
          indicators,
          markers,
          drawings,
          drawingTool,
          magnetEnabled,
          drawingsLocked,
          drawingsHidden,
          autoScale,
          showGrid,
          panEnabled,
          watermarkText,
          fitContent: true,
        },
      });
      prevSnapshotRef.current = {
        bars,
        mode,
        themeKey,
        referencePrice: normalizedRef,
        separateVolumePane,
        indicators,
        markers,
        drawings,
        drawingTool,
        magnetEnabled,
        drawingsLocked,
        drawingsHidden,
        autoScale,
        showGrid,
        panEnabled,
        watermarkText,
      };
      return;
    }

    if (prev.themeKey !== themeKey) {
      sendCommand({ type: 'SET_THEME', payload: { theme } });
    }

    let didFullReset = false;
    let didIncrementalTick = false;

    if (
      prev.mode !== mode ||
      prev.separateVolumePane !== separateVolumePane
    ) {
      didFullReset = true;
      sendCommand({
        type: 'SET_DATA',
        payload: {
          bars: bars.map((b) => ({
            time: b.chartTime,
            open: b.open,
            high: b.high,
            low: b.low,
            close: b.close,
            volume: b.volume,
          })),
          mode,
          referencePrice: normalizedRef,
          separateVolumePane,
          indicators,
          markers,
          drawings,
          drawingTool,
          magnetEnabled,
          drawingsLocked,
          drawingsHidden,
          autoScale,
          showGrid,
          panEnabled,
          watermarkText,
          fitContent: true,
        },
      });
    } else if (
      prev.referencePrice === normalizedRef &&
      isIncrementalTick(prev.bars, bars)
    ) {
      didIncrementalTick = true;
      const latest = bars[bars.length - 1];
      sendCommand({
        type: 'UPDATE_TICK',
        payload: {
          bar: {
            time: latest.chartTime,
            open: latest.open,
            high: latest.high,
            low: latest.low,
            close: latest.close,
            volume: latest.volume,
          },
          mode,
          separateVolumePane,
          indicators,
          markers,
        },
      });
    } else if (
      prev.bars !== bars ||
      prev.referencePrice !== normalizedRef
    ) {
      didFullReset = true;
      sendCommand({
        type: 'SET_DATA',
        payload: {
          bars: bars.map((b) => ({
            time: b.chartTime,
            open: b.open,
            high: b.high,
            low: b.low,
            close: b.close,
            volume: b.volume,
          })),
          mode,
          referencePrice: normalizedRef,
          separateVolumePane,
          indicators,
          markers,
          drawings,
          drawingTool,
          magnetEnabled,
          drawingsLocked,
          drawingsHidden,
          autoScale,
          showGrid,
          panEnabled,
          watermarkText,
          fitContent: true,
        },
      });
    }

    if (!didFullReset) {
      if (!didIncrementalTick && prev.indicators !== indicators && indicators) {
        sendCommand({ type: 'SET_INDICATORS', payload: { indicators } });
      }
      if (!didIncrementalTick && prev.markers !== markers && markers) {
        sendCommand({ type: 'SET_MARKERS', payload: { markers } });
      }
      if (prev.drawings !== drawings && drawings !== undefined) {
        sendCommand({ type: 'SET_DRAWINGS', payload: { drawings } });
      }
      if (prev.drawingTool !== drawingTool) {
        sendCommand({
          type: 'SET_DRAWING_TOOL',
          payload: { tool: drawingTool },
        });
      }
      if (prev.magnetEnabled !== magnetEnabled) {
        sendCommand({
          type: 'SET_MAGNET',
          payload: { enabled: magnetEnabled },
        });
      }
      if (prev.drawingsLocked !== drawingsLocked) {
        sendCommand({
          type: 'SET_DRAWING_LOCKED',
          payload: { locked: drawingsLocked },
        });
      }
      if (prev.drawingsHidden !== drawingsHidden) {
        sendCommand({
          type: 'SET_DRAWINGS_HIDDEN',
          payload: { hidden: drawingsHidden },
        });
      }
      if (prev.autoScale !== autoScale) {
        sendCommand({
          type: 'SET_AUTO_SCALE',
          payload: { autoScale },
        });
      }
      if (prev.showGrid !== showGrid) {
        sendCommand({
          type: 'SET_GRID',
          payload: { visible: showGrid },
        });
      }
      if (prev.panEnabled !== panEnabled) {
        sendCommand({
          type: 'SET_PAN_ENABLED',
          payload: { enabled: panEnabled },
        });
      }
      if (prev.watermarkText !== watermarkText) {
        sendCommand({
          type: 'SET_WATERMARK',
          payload: { text: watermarkText },
        });
      }
    }

    prevSnapshotRef.current = {
      bars,
      mode,
      themeKey,
      referencePrice: normalizedRef,
      separateVolumePane,
      indicators,
      markers,
      drawings,
      drawingTool,
      magnetEnabled,
      drawingsLocked,
      drawingsHidden,
      autoScale,
      showGrid,
      panEnabled,
      watermarkText,
    };
  }, [
    bars,
    mode,
    theme,
    referencePrice,
    separateVolumePane,
    indicators,
    markers,
    drawings,
    drawingTool,
    magnetEnabled,
    drawingsLocked,
    drawingsHidden,
    autoScale,
    showGrid,
    panEnabled,
    watermarkText,
    sendCommand,
  ]);

  const WebViewComponent = getNativeWebView();

  return (
    <View
      pointerEvents={panEnabled ? 'auto' : 'none'}
      style={[styles.container, { height, backgroundColor: theme.bg }]}
    >
      {Platform.OS === 'web'
        ? React.createElement('iframe', {
            ref: iframeRef,
            title: canvasId,
            srcDoc: initialHtml,
            sandbox: 'allow-scripts allow-same-origin',
            style: {
              width: '100%',
              height: '100%',
              border: 'none',
              display: 'block',
              backgroundColor: theme.bg,
            },
          })
        : WebViewComponent ? (
            <WebViewComponent
              ref={webViewRef}
              originWhitelist={['*']}
              source={{ html: initialHtml }}
              style={[styles.webView, { backgroundColor: theme.bg }]}
              scrollEnabled={false}
              nestedScrollEnabled
              bounces={false}
              overScrollMode="never"
              showsHorizontalScrollIndicator={false}
              showsVerticalScrollIndicator={false}
              javaScriptEnabled
              domStorageEnabled
              onMessage={(ev: { nativeEvent?: { data?: string } }) => {
                handleOutboundMessage(ev.nativeEvent?.data);
              }}
              onError={(ev: { nativeEvent?: { description?: string } }) => {
                onError?.(
                  ev.nativeEvent?.description ?? 'WebView chart load failed'
                );
              }}
            />
          ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    width: '100%',
    overflow: 'hidden',
  },
  webView: {
    flex: 1,
  },
});

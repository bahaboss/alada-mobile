import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { GlassCard } from '../theme/GlassCard';
import { MotionNumber } from './MotionPrimitives';
import { useAccessibilityStore } from '../store/useAccessibilityStore';
import { useNeoTheme } from '../store/useThemeStore';

export interface SparklinePoint {
  value: number;
  label: string;
  displayValue?: string;
}

interface VitalsSparklineCardProps {
  icon: React.ReactNode;
  title?: string;
  value: string;
  numericValue?: number;
  unit: string;
  trendText: string;
  accentColor: string;
  gradientId: string;
  points?: SparklinePoint[];
  linePath?: string;
  areaPath?: string;
  times?: readonly string[];
}

/**
 * Fully interactive Neo-Glass Vitals Chart:
 * - Tapping any column selects that exact reading with haptic feedback
 * - Displays a live glowing active node, vertical guide line, and header tooltip
 * - Adapts automatically to Auto Light/Dark Neo-Glass theme
 */
export function VitalsSparklineCard({
  icon,
  title,
  value,
  numericValue,
  unit,
  trendText,
  accentColor,
  gradientId,
  points,
  linePath,
  areaPath,
  times = ['08:00', '12:00', '16:00', '20:00'],
}: VitalsSparklineCardProps) {
  const scaled = useAccessibilityStore((s) => s.scaled);
  const theme = useNeoTheme();
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  useEffect(() => {
    setSelectedIdx(null);
  }, [points]);

  const geometry = useMemo(() => {
    const safePoints = points && points.length >= 2 ? points : null;
    if (!safePoints) {
      return {
        coords: [] as Array<{ x: number; y: number }>,
        line: linePath ?? 'M 0 36 L 300 36',
        area: areaPath ?? 'M 0 36 L 300 36 L 300 72 L 0 72 Z',
        axisLabels: times,
      };
    }

    const vals = safePoints.map((p) => p.value);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const pad = Math.max(4, (max - min) * 0.22);
    const lo = min - pad;
    const hi = max + pad;
    const span = Math.max(1, hi - lo);

    const coords = safePoints.map((p, idx) => {
      const x = (idx / (safePoints.length - 1)) * 284 + 8;
      const y = 62 - ((p.value - lo) / span) * 48;
      return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
    });

    // Smooth cubic bezier path through points
    let line = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 1; i < coords.length; i++) {
      const prev = coords[i - 1];
      const cur = coords[i];
      const cx = Number(((prev.x + cur.x) / 2).toFixed(1));
      line += ` C ${cx} ${prev.y}, ${cx} ${cur.y}, ${cur.x} ${cur.y}`;
    }
    const last = coords[coords.length - 1];
    const area = `${line} L ${last.x} 72 L ${coords[0].x} 72 Z`;

    // Pick 4 evenly spaced axis labels
    const axisLabels = [
      safePoints[0].label,
      safePoints[Math.floor((safePoints.length - 1) * 0.33)].label,
      safePoints[Math.floor((safePoints.length - 1) * 0.66)].label,
      safePoints[safePoints.length - 1].label,
    ];

    return { coords, line, area, axisLabels };
  }, [points, linePath, areaPath, times]);

  const activePoint =
    selectedIdx !== null && points && points[selectedIdx] ? points[selectedIdx] : null;
  const activeCoord =
    selectedIdx !== null && geometry.coords[selectedIdx]
      ? geometry.coords[selectedIdx]
      : geometry.coords[geometry.coords.length - 1] ?? null;

  const shownDisplay = activePoint ? activePoint.displayValue ?? String(Math.round(activePoint.value)) : value;
  const shownBadge = activePoint ? activePoint.label : trendText;

  return (
    <GlassCard variant="default" radius={22} contentStyle={styles.cardInner}>
      <View style={styles.headerRow}>
        <View style={styles.metricLeft}>
          <View style={[styles.iconBadge, { backgroundColor: `${accentColor}1E` }]}>{icon}</View>
          <View>
            {title ? (
              <Text style={[styles.titleText, { color: theme.textMuted }]}>{title}</Text>
            ) : null}
            <View style={styles.valueRow}>
              {!activePoint && typeof numericValue === 'number' ? (
                <MotionNumber
                  value={Math.round(numericValue)}
                  style={[styles.bigValue, { color: theme.textPrimary, fontSize: scaled(23) }]}
                />
              ) : (
                <Text style={[styles.bigValue, { color: theme.textPrimary, fontSize: scaled(23) }]}>
                  {shownDisplay}
                </Text>
              )}
              {unit ? (
                <Text style={[styles.unitText, { color: theme.textMuted, fontSize: scaled(12) }]}>
                  {unit}
                </Text>
              ) : null}
            </View>
          </View>
        </View>
        <View
          style={[
            styles.trendPill,
            { backgroundColor: activePoint ? `${accentColor}22` : theme.vitalGreenSoft },
          ]}
        >
          <Text
            style={[
              styles.trendText,
              { color: activePoint ? accentColor : theme.vitalGreen, fontSize: scaled(11) },
            ]}
          >
            {shownBadge}
          </Text>
        </View>
      </View>

      {/* Interactive Chart Area */}
      <View style={styles.chartWrap}>
        <Svg width="100%" height={78} viewBox="0 0 300 72" preserveAspectRatio="none">
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={theme.isDark ? '#00B4FF' : accentColor} stopOpacity="0.34" />
              <Stop offset="100%" stopColor={theme.isDark ? '#FF2A54' : accentColor} stopOpacity="0.02" />
            </LinearGradient>
            <LinearGradient id={`${gradientId}-stroke`} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0%" stopColor={theme.isDark ? '#FF2A54' : accentColor} />
              <Stop offset="100%" stopColor={theme.isDark ? '#00B4FF' : accentColor} />
            </LinearGradient>
          </Defs>
          <Path d={geometry.area} fill={`url(#${gradientId})`} />
          <Path
            d={geometry.line}
            fill="none"
            stroke={`url(#${gradientId}-stroke)`}
            strokeWidth={2.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {activeCoord && (
            <>
              <Line
                x1={activeCoord.x}
                y1={6}
                x2={activeCoord.x}
                y2={70}
                stroke={accentColor}
                strokeWidth={1.2}
                strokeDasharray="3 3"
                opacity={0.55}
              />
              <Circle cx={activeCoord.x} cy={activeCoord.y} r={8} fill={accentColor} opacity={0.22} />
              <Circle
                cx={activeCoord.x}
                cy={activeCoord.y}
                r={4.2}
                fill={accentColor}
                stroke="#FFFFFF"
                strokeWidth={2}
              />
            </>
          )}
        </Svg>

        {/* Transparent Tappable Hit Columns Over Every Data Point */}
        {points && points.length >= 2 && (
          <View style={styles.hitOverlay}>
            {points.map((pt, idx) => (
              <Pressable
                key={`${pt.label}-${idx}`}
                onPress={() => {
                  Haptics.selectionAsync();
                  setSelectedIdx((cur) => (cur === idx ? null : idx));
                }}
                style={styles.hitColumn}
                accessibilityLabel={`${pt.label}: ${pt.displayValue ?? pt.value}`}
              />
            ))}
          </View>
        )}
      </View>

      <View style={styles.timeRow}>
        {geometry.axisLabels.map((t, i) => (
          <Text key={`${t}-${i}`} style={[styles.timeLabel, { color: theme.textSubtle }]}>
            {t}
          </Text>
        ))}
      </View>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  cardInner: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  metricLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  bigValue: {
    fontWeight: '800',
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  unitText: {
    fontWeight: '700',
  },
  trendPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
  },
  trendText: {
    fontWeight: '800',
  },
  chartWrap: {
    height: 78,
    width: '100%',
    position: 'relative',
  },
  hitOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
  },
  hitColumn: {
    flex: 1,
    height: '100%',
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  timeLabel: {
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
});

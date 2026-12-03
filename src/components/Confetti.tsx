import React, { useEffect, useMemo, useRef } from "react";
import { Animated, Easing, StyleSheet, View, useWindowDimensions } from "react-native";
import { playerColors, palette } from "@/theme/colors";

interface Props {
  /** Change this to fire a new burst. */
  fireKey: number | string | null;
  /** Number of pieces; use more for a win. */
  count?: number;
  duration?: number;
}

const COLORS = [
  playerColors.red.main,
  playerColors.green.main,
  playerColors.yellow.main,
  playerColors.blue.main,
  palette.accent,
  "#FFFFFF",
];

/** Lightweight confetti burst (no extra packages): pieces shoot up and drift down. */
export default function Confetti({ fireKey, count = 60, duration = 2200 }: Props) {
  const { width, height } = useWindowDimensions();
  const t = useRef(new Animated.Value(0)).current;

  const pieces = useMemo(
    () =>
      Array.from({ length: count }).map((_, i) => ({
        startX: width / 2 + (Math.random() - 0.5) * 80,
        endX: Math.random() * width,
        peakY: height * (0.15 + Math.random() * 0.3),
        size: 6 + Math.random() * 7,
        round: Math.random() > 0.6,
        turns: (Math.random() - 0.5) * 6,
        color: COLORS[i % COLORS.length],
      })),
    [fireKey, width, height, count]
  );

  useEffect(() => {
    if (fireKey === null) return;
    t.setValue(0);
    Animated.timing(t, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true }).start();
  }, [fireKey]);

  if (fireKey === null) return null;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p, i) => {
        const translateX = t.interpolate({ inputRange: [0, 0.3, 1], outputRange: [p.startX, (p.startX + p.endX) / 2, p.endX] });
        const translateY = t.interpolate({
          inputRange: [0, 0.3, 1],
          outputRange: [height * 0.62, p.peakY, height + 40],
          easing: Easing.inOut(Easing.quad),
        });
        const rotate = t.interpolate({ inputRange: [0, 1], outputRange: ["0deg", `${p.turns * 360}deg`] });
        const opacity = t.interpolate({ inputRange: [0, 0.05, 0.85, 1], outputRange: [0, 1, 1, 0] });
        return (
          <Animated.View
            key={i}
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: p.size,
              height: p.round ? p.size : p.size * 0.45,
              borderRadius: p.round ? p.size : 2,
              backgroundColor: p.color,
              opacity,
              transform: [{ translateX }, { translateY }, { rotate }],
            }}
          />
        );
      })}
    </View>
  );
}

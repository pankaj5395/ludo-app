import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import type { PlayerColor } from "@/theme/colors";
import { playerColors, palette } from "@/theme/colors";

interface Props {
  /** Face to show when not rolling. null shows a blank, ready-to-roll die. */
  value: number | null;
  onRoll?: () => void;
  disabled?: boolean;
  /** True while a roll is in flight (tumbles until it turns false). */
  rolling?: boolean;
  /** Changes on every completed roll so remote / computer rolls tumble too. */
  rollKey?: number | string;
  color?: PlayerColor;
  size?: number;
  /** Draw attention: the local player may roll now. */
  ready?: boolean;
}

const PIPS: Record<number, [number, number][]> = {
  1: [[1, 1]],
  2: [[0, 2], [2, 0]],
  3: [[0, 2], [1, 1], [2, 0]],
  4: [[0, 0], [0, 2], [2, 0], [2, 2]],
  5: [[0, 0], [0, 2], [1, 1], [2, 0], [2, 2]],
  6: [[0, 0], [1, 0], [2, 0], [0, 2], [1, 2], [2, 2]],
};

const TUMBLE_MS = 520;

export default function Dice({ value, onRoll, disabled, rolling, rollKey, color, size = 56, ready }: Props) {
  const spin = useRef(new Animated.Value(0)).current;
  const hop = useRef(new Animated.Value(0)).current;
  const press = useRef(new Animated.Value(1)).current;
  const glow = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;
  const wasTumbling = useRef(false);
  const [face, setFace] = useState<number | null>(value);
  const [tumbling, setTumbling] = useState(false);
  const firstKey = useRef(true);

  // Tumble animation: shuffle faces + spin + hop.
  const tumble = (settle: boolean) => {
    setTumbling(true);
    spin.setValue(0);
    hop.setValue(0);
    Animated.parallel([
      Animated.timing(spin, { toValue: 1, duration: TUMBLE_MS, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.sequence([
        Animated.timing(hop, { toValue: 1, duration: TUMBLE_MS * 0.45, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(hop, { toValue: 0, duration: TUMBLE_MS * 0.55, easing: Easing.bounce, useNativeDriver: true }),
      ]),
    ]).start();
    // Reveal the real face before the spin finishes so the value is readable early.
    if (settle) setTimeout(() => setTumbling(false), TUMBLE_MS * 0.6);
  };

  // Squash-and-pop as the die lands; bigger for a 6.
  const land = (big: boolean) => {
    pop.setValue(big ? 0.7 : 0.85);
    Animated.spring(pop, { toValue: 1, friction: big ? 3 : 4, tension: 180, useNativeDriver: true }).start();
  };

  useEffect(() => {
    if (rolling) tumble(false);
    else setTumbling(false);
  }, [rolling]);

  useEffect(() => {
    if (firstKey.current) {
      firstKey.current = false;
      return;
    }
    if (rollKey !== undefined && !rolling) tumble(true);
  }, [rollKey]);

  // Shuffle faces while tumbling.
  useEffect(() => {
    if (!tumbling) {
      setFace(value);
      if (wasTumbling.current && value) land(value === 6);
      wasTumbling.current = false;
      return;
    }
    wasTumbling.current = true;
    const id = setInterval(() => setFace(1 + Math.floor(Math.random() * 6)), 70);
    return () => clearInterval(id);
  }, [tumbling, value]);

  // Gentle breathing glow when it's the local player's turn to roll.
  useEffect(() => {
    if (!ready) {
      glow.stopAnimation();
      glow.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glow, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(glow, { toValue: 0, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [ready]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "720deg"] });
  const translateY = hop.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.35] });
  const glowScale = glow.interpolate({ inputRange: [0, 1], outputRange: [1, 1.18] });
  const glowOpacity = glow.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.8] });

  const c = color ? playerColors[color] : null;
  const pipColor = face === 1 || face === 6 ? (c?.dark ?? palette.background) : "#1C1538";
  const pips = face ? PIPS[face] : [];
  const pip = size * 0.15;

  return (
    <Pressable
      onPress={onRoll}
      disabled={disabled || !onRoll}
      onPressIn={() => Animated.spring(press, { toValue: 0.9, useNativeDriver: true }).start()}
      onPressOut={() => Animated.spring(press, { toValue: 1, friction: 4, useNativeDriver: true }).start()}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={face ? `Dice showing ${face}` : "Roll the dice"}
    >
      <View style={{ width: size * 1.25, height: size * 1.25, alignItems: "center", justifyContent: "center" }}>
        {ready && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.glow,
              {
                width: size * 1.25,
                height: size * 1.25,
                borderRadius: size,
                backgroundColor: c?.main ?? palette.accent,
                opacity: glowOpacity,
                transform: [{ scale: glowScale }],
              },
            ]}
          />
        )}
        <Animated.View
          style={{
            transform: [{ translateY }, { rotate }, { scale: press }, { scale: pop }],
            opacity: disabled && !tumbling && !ready ? 0.9 : 1,
          }}
        >
          <LinearGradient
            colors={["#FFFFFF", "#E9E4F7"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[
              styles.die,
              {
                width: size,
                height: size,
                borderRadius: size * 0.24,
                padding: size * 0.14,
                borderColor: c?.main ?? "#D8D2EE",
              },
            ]}
          >
            {!face && (
              <View style={styles.rollLabelWrap} pointerEvents="none">
                <Text style={[styles.rollLabel, { color: c?.main ?? palette.accentDeep, fontSize: size * 0.22 }]}>ROLL</Text>
              </View>
            )}
            <View style={styles.grid}>
              {Array.from({ length: 9 }).map((_, i) => {
                const row = Math.floor(i / 3);
                const col = i % 3;
                const on = pips.some(([r, cc]) => r === row && cc === col);
                return (
                  <View key={i} style={styles.cell}>
                    {on && (
                      <View
                        style={{
                          width: face === 1 ? pip * 1.35 : pip,
                          height: face === 1 ? pip * 1.35 : pip,
                          borderRadius: pip,
                          backgroundColor: pipColor,
                        }}
                      />
                    )}
                  </View>
                );
              })}
            </View>
          </LinearGradient>
        </Animated.View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  glow: { position: "absolute" },
  die: {
    borderWidth: 2,
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  rollLabelWrap: { ...StyleSheet.absoluteFillObject, alignItems: "center", justifyContent: "center" },
  rollLabel: { fontWeight: "900", letterSpacing: 1 },
  grid: { flex: 1, flexDirection: "row", flexWrap: "wrap" },
  cell: { width: "33.333%", height: "33.333%", alignItems: "center", justifyContent: "center" },
});

import React, { useEffect, useRef } from "react";
import { Animated, View, Text, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import type { PlayerColor } from "@/theme/colors";
import { playerColors, palette } from "@/theme/colors";
import EmoteBubble from "./EmoteBubble";

interface Props {
  name: string;
  color: PlayerColor;
  active: boolean;
  isComputer?: boolean;
  isYou?: boolean;
  /** 1-based finishing place once this player is done. */
  place?: number;
  tokensHome: number;
  /** Which side of the screen the card sits on; the dice box faces the board centre. */
  side: "left" | "right";
  /** The dice, shown inside the dice box when it's this player's turn. */
  dice?: React.ReactNode;
  /** Size of the dice box (square). */
  diceSlot: number;
  /** This player's most recent emote reaction, if any. */
  emote?: { emoji: string; at: number } | null;
}

const PLACE_LABEL = ["1st", "2nd", "3rd", "4th"];

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

/** Corner player card: square avatar + name, and a dice box with progress dots. */
export default function PlayerCorner({
  name,
  color,
  active,
  isComputer,
  isYou,
  place,
  tokensHome,
  side,
  dice,
  diceSlot,
  emote,
}: Props) {
  const c = playerColors[color];
  const glow = useRef(new Animated.Value(active ? 1 : 0)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(glow, { toValue: active ? 1 : 0, duration: 220, useNativeDriver: false }).start();
    if (!active) {
      pulse.stopAnimation();
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 650, useNativeDriver: false }),
        Animated.timing(pulse, { toValue: 0, duration: 650, useNativeDriver: false }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [active]);

  const avatarSize = Math.round(diceSlot * 0.95);
  const borderColor = glow.interpolate({ inputRange: [0, 1], outputRange: [palette.accent, "#7CFF6B"] });
  const avatarBorder = pulse.interpolate({ inputRange: [0, 1], outputRange: ["#4BE36A", "#C8FFB8"] });

  const avatar = (
    <View style={styles.avatarCol}>
      <EmoteBubble emoji={emote?.emoji ?? null} at={emote?.at ?? null} />
      <Animated.View
        style={[
          styles.avatarFrame,
          { width: avatarSize + 6, height: avatarSize + 6, borderColor: active ? avatarBorder : "rgba(255,255,255,0.85)" },
        ]}
      >
        <LinearGradient colors={c.gradient} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ width: avatarSize, height: avatarSize, borderRadius: 8, alignItems: "center", justifyContent: "center" }}>
          {isComputer ? (
            <Ionicons name="hardware-chip" size={avatarSize * 0.5} color="#FFFFFF" />
          ) : (
            <Text style={[styles.initials, { fontSize: avatarSize * 0.38 }]}>{initials(name)}</Text>
          )}
        </LinearGradient>
        {place ? (
          <View style={styles.placeBadge}>
            <Ionicons name="trophy" size={10} color={palette.onAccent} />
            <Text style={styles.placeText}>{PLACE_LABEL[place - 1] ?? `${place}th`}</Text>
          </View>
        ) : null}
      </Animated.View>
      <Text style={styles.name} numberOfLines={1}>
        {isYou ? "You" : name}
      </Text>
    </View>
  );

  const diceBox = (
    <View style={styles.diceCol}>
      <View
        style={[
          styles.diceBox,
          { width: diceSlot, height: diceSlot, backgroundColor: active ? "rgba(255,255,255,0.95)" : c.tint, borderColor: c.main },
        ]}
      >
        {dice}
      </View>
      <View style={styles.dots}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[styles.dot, i < tokensHome ? { backgroundColor: "#7CFF6B" } : { backgroundColor: "rgba(0,0,0,0.35)" }]} />
        ))}
      </View>
    </View>
  );

  return (
    <Animated.View style={[styles.card, { borderColor }, active && styles.cardActive]}>
      <LinearGradient colors={["#2F6BF0", "#1B3FB8"]} style={StyleSheet.absoluteFill} />
      <View style={[styles.row, side === "right" && styles.rowReverse]}>
        {avatar}
        {diceBox}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 3,
    overflow: "hidden",
    paddingHorizontal: 8,
    paddingTop: 8,
    paddingBottom: 6,
  },
  cardActive: {
    shadowColor: "#7CFF6B",
    shadowOpacity: 0.8,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 10,
  },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  rowReverse: { flexDirection: "row-reverse" },
  avatarCol: { alignItems: "center", maxWidth: 84 },
  avatarFrame: { borderWidth: 3, borderRadius: 11, alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF" },
  initials: { color: "#FFFFFF", fontWeight: "900", textShadowColor: "rgba(0,0,0,0.25)", textShadowRadius: 2 },
  placeBadge: {
    position: "absolute",
    bottom: -6,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    backgroundColor: palette.accent,
    borderRadius: 999,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  placeText: { color: palette.onAccent, fontSize: 9, fontWeight: "900" },
  name: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
    marginTop: 4,
    textShadowColor: "rgba(0,0,0,0.4)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  diceCol: { alignItems: "center" },
  diceBox: { borderRadius: 10, borderWidth: 2, alignItems: "center", justifyContent: "center", overflow: "visible" },
  dots: { flexDirection: "row", gap: 4, marginTop: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, borderWidth: 1, borderColor: "rgba(255,255,255,0.4)" },
});

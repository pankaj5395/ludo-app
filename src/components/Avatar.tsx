import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import type { PlayerColor } from "@/theme/colors";
import { playerColors, palette } from "@/theme/colors";

interface Props {
  name: string;
  color: PlayerColor;
  size?: number;
  isComputer?: boolean;
  ring?: boolean;
}

function initials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "?";
  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export default function Avatar({ name, color, size = 44, isComputer, ring }: Props) {
  const c = playerColors[color];
  const outer = size + (ring ? 8 : 0);
  return (
    <View
      style={[
        styles.ring,
        { width: outer, height: outer, borderRadius: outer / 2 },
        ring && { borderColor: c.main, borderWidth: 2.5 },
      ]}
    >
      <LinearGradient
        colors={c.gradient}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}
      >
        {isComputer ? (
          <Ionicons name="hardware-chip" size={size * 0.5} color="#FFFFFF" />
        ) : (
          <Text style={[styles.text, { fontSize: size * 0.38 }]}>{initials(name)}</Text>
        )}
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { alignItems: "center", justifyContent: "center", borderColor: "transparent" },
  circle: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.65)",
  },
  text: { color: palette.textPrimary, fontWeight: "900", textShadowColor: "rgba(0,0,0,0.25)", textShadowRadius: 2 },
});

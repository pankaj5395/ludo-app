import React, { useRef } from "react";
import { Animated, Pressable, Text, StyleSheet, ViewStyle, StyleProp, ActivityIndicator, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { palette } from "@/theme/colors";

interface Props {
  label: string;
  onPress: () => void;
  colors?: [string, string];
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  variant?: "solid" | "outline";
  icon?: keyof typeof Ionicons.glyphMap;
  /** Text color on solid buttons; defaults to dark text for the gold gradient. */
  textColor?: string;
  size?: "md" | "lg";
}

export default function GradientButton({
  label,
  onPress,
  colors = [palette.accent, palette.accentAlt],
  disabled,
  loading,
  style,
  variant = "solid",
  icon,
  textColor,
  size = "md",
}: Props) {
  const scale = useRef(new Animated.Value(1)).current;
  const pressIn = () => Animated.spring(scale, { toValue: 0.96, useNativeDriver: true, speed: 40 }).start();
  const pressOut = () => Animated.spring(scale, { toValue: 1, friction: 5, useNativeDriver: true }).start();
  const isGold = colors[0] === palette.accent;
  const fg = variant === "outline" ? palette.textPrimary : textColor ?? (isGold ? palette.onAccent : "#FFFFFF");
  const padV = size === "lg" ? 18 : 15;

  const content = loading ? (
    <ActivityIndicator color={fg} />
  ) : (
    <View style={styles.contentRow}>
      {icon && <Ionicons name={icon} size={size === "lg" ? 20 : 18} color={fg} />}
      <Text style={[styles.text, { color: fg, fontSize: size === "lg" ? 17 : 16 }]}>{label}</Text>
    </View>
  );

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <Pressable
        onPress={onPress}
        onPressIn={pressIn}
        onPressOut={pressOut}
        disabled={disabled || loading}
        accessibilityRole="button"
        accessibilityState={{ disabled: !!disabled }}
      >
        {variant === "outline" ? (
          <View style={[styles.outline, { paddingVertical: padV - 1 }, disabled && styles.disabled]}>{content}</View>
        ) : (
          <View style={[styles.solidShadow, disabled && styles.disabled]}>
            <LinearGradient
              colors={disabled ? ["#4E4878", "#3F3A66"] : colors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.gradient, { paddingVertical: padV }]}
            >
              <View style={styles.shine} pointerEvents="none" />
              {content}
            </LinearGradient>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  solidShadow: {
    borderRadius: 18,
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 5,
  },
  gradient: { borderRadius: 18, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  shine: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "50%",
    backgroundColor: "rgba(255,255,255,0.16)",
  },
  contentRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  text: { fontWeight: "800", letterSpacing: 0.3 },
  disabled: { opacity: 0.6 },
  outline: {
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: palette.borderStrong,
    backgroundColor: "rgba(255,255,255,0.05)",
  },
});

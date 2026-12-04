import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { palette } from "@/theme/colors";
import { EMOTES } from "@/game/emotes";

interface Props {
  /** Milliseconds until this player can send another emote (0 = ready now). */
  cooldownMs: number;
  onPick: (emoji: string) => void;
  size?: number;
}

/** Floating reaction button: an animated flower instead of a flat name/initial badge. */
export default function EmoteButton({ cooldownMs, onPick, size = 52 }: Props) {
  const ready = cooldownMs <= 0;
  const [open, setOpen] = useState(false);
  const sway = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!ready) {
      sway.stopAnimation();
      sway.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(sway, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(sway, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [ready]);

  useEffect(() => {
    Animated.spring(pop, { toValue: open ? 1 : 0, friction: 7, tension: 140, useNativeDriver: true }).start();
  }, [open]);

  useEffect(() => {
    if (!ready) setOpen(false);
  }, [ready]);

  const rotate = sway.interpolate({ inputRange: [0, 1], outputRange: ["-10deg", "10deg"] });
  const breathe = sway.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });
  const seconds = Math.ceil(cooldownMs / 1000);

  return (
    <View style={styles.wrap}>
      <Animated.View
        pointerEvents={open ? "auto" : "none"}
        style={[
          styles.popover,
          {
            opacity: pop,
            transform: [
              { translateY: pop.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) },
              { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) },
            ],
          },
        ]}
      >
        {EMOTES.map((e) => (
          <Pressable
            key={e}
            onPress={() => {
              onPick(e);
              setOpen(false);
            }}
            style={({ pressed }) => [styles.emojiBtn, pressed && styles.emojiBtnPressed]}
            hitSlop={4}
          >
            <Text style={styles.emojiText}>{e}</Text>
          </Pressable>
        ))}
      </Animated.View>

      <Pressable
        onPress={() => ready && setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityLabel={ready ? "Send a reaction" : `Reactions ready in ${seconds} seconds`}
        hitSlop={6}
      >
        <Animated.View
          style={[
            styles.fab,
            { width: size, height: size, borderRadius: size / 2 },
            !ready && styles.fabCooldown,
            ready && { transform: [{ rotate }, { scale: breathe }] },
          ]}
        >
          {ready ? (
            <LinearGradient colors={["#FFADDE", "#FF6FB8"]} style={[StyleSheet.absoluteFill, { borderRadius: size / 2 }]} />
          ) : null}
          {ready ? <Text style={{ fontSize: size * 0.48 }}>🌸</Text> : <Text style={styles.cooldownText}>{seconds}s</Text>}
        </Animated.View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center" },
  fab: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: palette.surfaceAlt,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.65)",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  fabCooldown: { borderColor: palette.border, opacity: 0.7 },
  cooldownText: { color: palette.textSecondary, fontSize: 12, fontWeight: "800" },
  popover: {
    position: "absolute",
    bottom: "100%",
    marginBottom: 10,
    flexDirection: "row",
    backgroundColor: palette.surface,
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 6,
    gap: 2,
    borderWidth: 1,
    borderColor: palette.borderStrong,
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  emojiBtn: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  emojiBtnPressed: { backgroundColor: palette.surfaceRaised },
  emojiText: { fontSize: 22 },
});

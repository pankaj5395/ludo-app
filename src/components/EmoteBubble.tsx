import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text } from "react-native";

interface Props {
  emoji: string | null;
  /** Timestamp the emote was sent — bump this to retrigger the pop animation. */
  at: number | null;
}

const DURATION = 1500;

/** A reaction emoji that pops up, floats upward, and fades away on its own. */
export default function EmoteBubble({ emoji, at }: Props) {
  const t = useRef(new Animated.Value(0)).current;
  const [visible, setVisible] = useState(false);
  const [shown, setShown] = useState<string | null>(null);
  const lastAt = useRef<number | null>(null);

  useEffect(() => {
    if (!emoji || !at || at === lastAt.current) return;
    lastAt.current = at;
    setShown(emoji);
    setVisible(true);
    t.setValue(0);
    Animated.timing(t, { toValue: 1, duration: DURATION, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(
      ({ finished }) => {
        if (finished) setVisible(false);
      }
    );
  }, [emoji, at]);

  if (!visible || !shown) return null;

  const translateY = t.interpolate({ inputRange: [0, 1], outputRange: [4, -42] });
  const opacity = t.interpolate({ inputRange: [0, 0.12, 0.75, 1], outputRange: [0, 1, 1, 0] });
  const scale = t.interpolate({ inputRange: [0, 0.14, 0.32, 1], outputRange: [0.4, 1.25, 1, 1] });

  return (
    <Animated.View pointerEvents="none" style={[styles.bubble, { opacity, transform: [{ translateY }, { scale }] }]}>
      <Text style={styles.emoji}>{shown}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    position: "absolute",
    top: -8,
    alignSelf: "center",
    zIndex: 20,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 2 },
  },
  emoji: { fontSize: 26 },
});

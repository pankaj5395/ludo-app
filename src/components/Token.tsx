import React, { useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, RadialGradient, LinearGradient, Stop, Ellipse, Path } from "react-native-svg";
import type { PlayerColor } from "@/theme/colors";
import { playerColors } from "@/theme/colors";

interface Props {
  color: PlayerColor;
  size: number;
  highlighted?: boolean;
}

let tokenSeq = 0;

/**
 * Pin-style pawn: a glossy map-pin head standing on a coloured ring.
 * The ring sits at the bottom of the box so the pin "stands" on its square.
 */
export default function Token({ color, size, highlighted }: Props) {
  const c = playerColors[color];
  const pulse = useRef(new Animated.Value(0)).current;
  // Unique per instance: on web, a shared id can resolve to a hidden screen's copy and render blank.
  const ids = useRef({ head: `pinHead-${color}-${++tokenSeq}`, body: `pinBody-${color}-${tokenSeq}` }).current;

  useEffect(() => {
    if (!highlighted) {
      pulse.stopAnimation();
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(pulse, { toValue: 1, duration: 800, easing: Easing.out(Easing.quad), useNativeDriver: true })
    );
    loop.start();
    return () => loop.stop();
  }, [highlighted]);

  const ringScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.25] });
  const ringOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.95, 0] });
  const bob = pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, -size * 0.12, 0] });

  return (
    <View style={{ width: size, height: size }}>
      {highlighted && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.ring,
            {
              width: size * 0.9,
              height: size * 0.42,
              left: size * 0.05,
              top: size * 0.6,
              borderRadius: size,
              opacity: ringOpacity,
              transform: [{ scale: ringScale }],
            },
          ]}
        />
      )}
      {/* Base ring stays on the square */}
      <Svg width={size} height={size} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
        <Ellipse cx={50} cy={84} rx={34} ry={14} fill="rgba(0,0,0,0.25)" />
        <Ellipse cx={50} cy={81} rx={32} ry={13} fill={c.dark} />
        <Ellipse cx={50} cy={80} rx={24} ry={9} fill="#FFFFFF" opacity={0.9} />
        <Ellipse cx={50} cy={80} rx={17} ry={6} fill={c.main} />
      </Svg>
      {/* Pin head bobs when movable */}
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateY: highlighted ? bob : 0 }] }]}>
        <Svg width={size} height={size} viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id={ids.head} cx="38%" cy="30%" r="70%">
              <Stop offset="0" stopColor={c.light} />
              <Stop offset="0.5" stopColor={c.main} />
              <Stop offset="1" stopColor={c.dark} />
            </RadialGradient>
            <LinearGradient id={ids.body} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#FFFFFF" />
              <Stop offset="0.6" stopColor="#E6E3F0" />
              <Stop offset="1" stopColor="#B9B4CC" />
            </LinearGradient>
          </Defs>
          {/* White pin shell: circle top tapering to a point on the ring */}
          <Path d="M50 80 C42 66 22 54 22 34 A28 28 0 1 1 78 34 C78 54 58 66 50 80 Z" fill={`url(#${ids.body})`} stroke="rgba(0,0,0,0.18)" strokeWidth={1.5} />
          <Circle cx={50} cy={34} r={20} fill={`url(#${ids.head})`} />
          <Ellipse cx={43} cy={26} rx={7} ry={4.5} fill="#FFFFFF" opacity={0.6} />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { position: "absolute", borderWidth: 3, borderColor: "#FFFFFF" },
});

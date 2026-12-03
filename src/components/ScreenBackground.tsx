import React from "react";
import { useSvgIds } from "@/theme/svgIds";
import { StyleSheet, View, ViewStyle, StyleProp } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import { backgroundGradient } from "@/theme/colors";

interface Props {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

/** Shared app backdrop: deep indigo gradient with two soft glows. */
export default function ScreenBackground({ children, style }: Props) {
  const ids = useSvgIds("glowA", "glowB");
  return (
    <LinearGradient colors={backgroundGradient} style={[styles.flex, style]}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <RadialGradient id={ids.glowA} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#8A5CFF" stopOpacity="0.35" />
              <Stop offset="1" stopColor="#8A5CFF" stopOpacity="0" />
            </RadialGradient>
            <RadialGradient id={ids.glowB} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor="#FFC93C" stopOpacity="0.14" />
              <Stop offset="1" stopColor="#FFC93C" stopOpacity="0" />
            </RadialGradient>
          </Defs>
          <Circle cx="10%" cy="8%" r="260" fill={`url(#${ids.glowA})`} />
          <Circle cx="95%" cy="92%" r="300" fill={`url(#${ids.glowB})`} />
        </Svg>
      </View>
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 } });

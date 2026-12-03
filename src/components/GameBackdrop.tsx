import React from "react";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Defs, Pattern, Rect, Circle, G } from "react-native-svg";
import { useSvgIds } from "@/theme/svgIds";

interface Props {
  children: React.ReactNode;
}

/** Game-table backdrop: bright blue with a faint tilted dice pattern and a gold screen border. */
export default function GameBackdrop({ children }: Props) {
  const ids = useSvgIds("dicePattern");
  return (
    <View style={styles.flex}>
      <LinearGradient colors={["#3A7BFF", "#1F4FD1", "#1A3399"]} style={StyleSheet.absoluteFill} />
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%">
          <Defs>
            <Pattern id={ids.dicePattern} width={120} height={120} patternUnits="userSpaceOnUse" patternTransform="rotate(-18)">
              <G opacity={0.1}>
                <Rect x={12} y={12} width={44} height={44} rx={10} fill="#FFFFFF" />
                <Circle cx={24} cy={24} r={4} fill="#1F4FD1" />
                <Circle cx={34} cy={34} r={4} fill="#1F4FD1" />
                <Circle cx={44} cy={44} r={4} fill="#1F4FD1" />
                <Rect x={70} y={70} width={36} height={36} rx={8} fill="#FFFFFF" />
                <Circle cx={80} cy={80} r={3.5} fill="#1F4FD1" />
                <Circle cx={96} cy={96} r={3.5} fill="#1F4FD1" />
              </G>
            </Pattern>
          </Defs>
          <Rect x={0} y={0} width="100%" height="100%" fill={`url(#${ids.dicePattern})`} />
        </Svg>
      </View>
      <LinearGradient
        colors={["rgba(10,20,80,0)", "rgba(10,20,80,0.45)"]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View style={styles.goldBorder} pointerEvents="none" />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, overflow: "hidden" },
  goldBorder: { ...StyleSheet.absoluteFillObject, borderWidth: 4, borderColor: "#F5B82E" },
});

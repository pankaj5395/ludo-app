import React from "react";
import { useSvgIds } from "@/theme/svgIds";
import { View, Text, StyleSheet } from "react-native";
import Svg, { Rect, Polygon, Circle, Defs, LinearGradient as SvgGradient, Stop } from "react-native-svg";
import { palette, playerColors } from "@/theme/colors";

interface Props {
  size?: number;
  showWordmark?: boolean;
  tagline?: string;
}

/** App mark: a tilted mini Ludo board in a gold frame, plus the wordmark. */
export default function Logo({ size = 96, showWordmark = true, tagline }: Props) {
  const ids = useSvgIds("logoFrame");
  const s = 100;
  return (
    <View style={styles.wrap}>
      <View style={[styles.markShadow, { width: size, height: size, borderRadius: size * 0.26 }]}>
        <Svg width={size} height={size} viewBox={`0 0 ${s} ${s}`}>
          <Defs>
            <SvgGradient id={ids.logoFrame} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#FFE28A" />
              <Stop offset="1" stopColor="#C27E12" />
            </SvgGradient>
          </Defs>
          <Rect x={0} y={0} width={s} height={s} rx={26} fill={`url(#${ids.logoFrame})`} />
          <Rect x={8} y={8} width={84} height={84} rx={19} fill="#FFFDF8" />
          <Rect x={12} y={12} width={32} height={32} rx={9} fill={playerColors.red.main} />
          <Rect x={56} y={12} width={32} height={32} rx={9} fill={playerColors.green.main} />
          <Rect x={12} y={56} width={32} height={32} rx={9} fill={playerColors.blue.main} />
          <Rect x={56} y={56} width={32} height={32} rx={9} fill={playerColors.yellow.main} />
          <Polygon points="44,44 56,44 50,50" fill={playerColors.green.main} />
          <Polygon points="56,44 56,56 50,50" fill={playerColors.yellow.main} />
          <Polygon points="56,56 44,56 50,50" fill={playerColors.blue.main} />
          <Polygon points="44,56 44,44 50,50" fill={playerColors.red.main} />
          {[
            [28, 28],
            [72, 28],
            [28, 72],
            [72, 72],
          ].map(([cx, cy]) => (
            <React.Fragment key={`${cx}-${cy}`}>
              <Circle cx={cx} cy={cy} r={9} fill="#FFFFFF" />
              <Circle cx={cx} cy={cy} r={4} fill="rgba(0,0,0,0.18)" />
            </React.Fragment>
          ))}
        </Svg>
      </View>
      {showWordmark && (
        <>
          <Text style={[styles.title, { fontSize: Math.max(24, size * 0.32) }]}>
            Ludo <Text style={styles.titleAccent}>Royale</Text>
          </Text>
          {!!tagline && <Text style={styles.tagline}>{tagline}</Text>}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center" },
  markShadow: {
    shadowColor: "#000",
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
    transform: [{ rotate: "-6deg" }],
  },
  title: { color: palette.textPrimary, fontWeight: "900", marginTop: 16, letterSpacing: 0.5 },
  titleAccent: { color: palette.accent },
  tagline: { color: palette.textSecondary, fontSize: 14, marginTop: 6, letterSpacing: 0.3 },
});

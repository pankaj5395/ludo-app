import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet, View } from "react-native";
import Svg, { Rect, Polygon, Circle, G, Path } from "react-native-svg";
import type { GameState, TokenState, PlayerColor } from "@/types";
import { playerColors, boardCellColor, boardLineColor } from "@/theme/colors";
import {
  GRID_SIZE,
  START_INDEX,
  SAFE_CELLS,
  TURN_ORDER,
  buildLoopGridCells,
  buildHomeColumnCells,
  isInHomeColumn,
  isFinished,
  STEPS_TO_FINISH,
  homeColumnIndex,
  loopIndexForSteps,
} from "@/game/board";
import Token from "./Token";

interface Props {
  game: GameState;
  onTokenPress: (tokenId: string) => void;
  size: number;
}

const LOOP_CELLS = buildLoopGridCells();

// Top-left corner (in cells) of each color's 6x6 base quadrant.
const QUADRANT: Record<PlayerColor, { row: number; col: number }> = {
  red: { row: 0, col: 0 },
  green: { row: 0, col: 9 },
  yellow: { row: 9, col: 9 },
  blue: { row: 9, col: 0 },
};

// Where finished tokens rest: the centroid of each color's center triangle.
const FINISH_POINT: Record<PlayerColor, { x: number; y: number }> = {
  red: { x: 6.55, y: 7.5 },
  green: { x: 7.5, y: 6.55 },
  yellow: { x: 8.45, y: 7.5 },
  blue: { x: 7.5, y: 8.45 },
};

const BASE_SLOTS = [
  { x: 2, y: 2 },
  { x: 4, y: 2 },
  { x: 2, y: 4 },
  { x: 4, y: 4 },
];

/** Center of a token in cell units. */
function tokenAnchor(token: TokenState): { x: number; y: number; key: string } {
  if (token.steps === -1) {
    const q = QUADRANT[token.color];
    const slot = BASE_SLOTS[Number(token.id.split("-")[1]) % 4];
    return { x: q.col + slot.x, y: q.row + slot.y, key: `base-${token.id}` };
  }
  if (isFinished(token.steps)) {
    const p = FINISH_POINT[token.color];
    return { ...p, key: `finish-${token.color}` };
  }
  const cell = isInHomeColumn(token.steps)
    ? buildHomeColumnCells(token.color)[homeColumnIndex(token.steps)]
    : LOOP_CELLS[loopIndexForSteps(token.color, token.steps)!];
  return { x: cell.col + 0.5, y: cell.row + 0.5, key: `${cell.row}-${cell.col}` };
}

// Small offsets so tokens sharing a square stay visible.
const STACK_OFFSETS: Record<number, { x: number; y: number }[]> = {
  1: [{ x: 0, y: 0 }],
  2: [{ x: -0.18, y: -0.1 }, { x: 0.18, y: 0.1 }],
  3: [{ x: -0.2, y: -0.16 }, { x: 0.2, y: -0.16 }, { x: 0, y: 0.18 }],
  4: [{ x: -0.2, y: -0.2 }, { x: 0.2, y: -0.2 }, { x: -0.2, y: 0.2 }, { x: 0.2, y: 0.2 }],
};

export default function LudoBoard({ game, onTokenPress, size }: Props) {
  const cell = size / GRID_SIZE;
  const activeColor = game.players[game.turnIndex]?.color;

  const placed = useMemo(() => {
    const groups = new Map<string, { token: TokenState; x: number; y: number }[]>();
    for (const token of game.tokens) {
      const a = tokenAnchor(token);
      const list = groups.get(a.key) ?? [];
      list.push({ token, x: a.x, y: a.y });
      groups.set(a.key, list);
    }
    const out: { token: TokenState; x: number; y: number; scale: number }[] = [];
    groups.forEach((list) => {
      const n = Math.min(list.length, 4);
      const offsets = STACK_OFFSETS[n] ?? STACK_OFFSETS[4];
      list.forEach((item, i) => {
        const o = offsets[i % offsets.length];
        out.push({ token: item.token, x: item.x + o.x, y: item.y + o.y, scale: n === 1 ? 1 : n === 2 ? 0.78 : 0.66 });
      });
    });
    // Pins overlap upward, so draw tokens lower on the board last.
    return out.sort((a, b) => a.y - b.y);
  }, [game.tokens]);

  const captureDelay = (game.lastRoll?.value ?? 1) * HOP_MS;

  // Detect captures (a token on the board sent back to base) to show a burst.
  const prevTokens = useRef(game.tokens);
  const [bursts, setBursts] = useState<{ id: string; x: number; y: number; color: string }[]>([]);
  useEffect(() => {
    const before = new Map(prevTokens.current.map((t) => [t.id, t]));
    const fresh: { id: string; x: number; y: number; color: string }[] = [];
    for (const t of game.tokens) {
      const old = before.get(t.id);
      if (old && old.steps >= 0 && old.steps < STEPS_TO_FINISH && t.steps === -1) {
        const a = tokenAnchor(old);
        const mover = game.tokens.find((m) => m.color !== t.color && tokenAnchor(m).key === a.key);
        fresh.push({ id: `${t.id}-${Date.now()}`, x: a.x, y: a.y, color: playerColors[mover?.color ?? t.color].main });
      }
    }
    if (fresh.length) {
      // Wait for the capturing token to finish hopping before the burst.
      const t = setTimeout(() => setBursts((b) => [...b, ...fresh]), captureDelay);
      prevTokens.current = game.tokens;
      return () => clearTimeout(t);
    }
    prevTokens.current = game.tokens;
  }, [game.tokens]);

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <BoardArt cell={cell} activeColor={activeColor} />
      </Svg>
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        {placed.map(({ token, x, y, scale }) => {
          const movable = game.movableTokenIds.includes(token.id);
          return (
            <TokenSprite
              key={token.id}
              token={token}
              cell={cell}
              x={x}
              y={y}
              scale={scale}
              movable={movable}
              onPress={() => onTokenPress(token.id)}
              captureDelay={captureDelay}
            />
          );
        })}
        {bursts.map((b) => (
          <CaptureBurst
            key={b.id}
            x={b.x}
            y={b.y}
            cell={cell}
            color={b.color}
            onDone={() => setBursts((all) => all.filter((o) => o.id !== b.id))}
          />
        ))}
      </View>
    </View>
  );
}

const HOP_MS = 150;

function TokenSprite({
  token,
  cell,
  x,
  y,
  scale,
  movable,
  onPress,
  captureDelay,
}: {
  token: TokenState;
  cell: number;
  x: number;
  y: number;
  scale: number;
  movable: boolean;
  onPress: () => void;
  captureDelay: number;
}) {
  const box = cell * 1.6; // touch target larger than a square (pins are tall)
  const tokenSize = cell * 1.3 * scale;
  const toPx = (cx: number, cy: number) => ({ x: cx * cell - box / 2, y: cy * cell - box / 2 });
  const pos = useRef(new Animated.ValueXY(toPx(x, y))).current;
  const lift = useRef(new Animated.Value(1)).current;
  const hopY = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const prev = useRef({ x, y, cell, steps: token.steps });

  useEffect(() => {
    const p = prev.current;
    const target = toPx(x, y);
    if (p.cell !== cell) {
      pos.setValue(target); // board resized: jump, don't animate
    } else if (p.steps !== token.steps && token.steps > p.steps && token.steps - p.steps <= 6) {
      // Forward move: hop square by square along the path, then settle into the stack slot.
      const path: { x: number; y: number }[] = [];
      const from = p.steps < 0 ? 0 : p.steps + 1;
      for (let st = from; st <= token.steps; st++) {
        const a = tokenAnchor({ ...token, steps: st });
        path.push(toPx(a.x, a.y));
      }
      path[path.length - 1] = target;
      const hops = path.map((pt, i) =>
        Animated.parallel([
          Animated.timing(pos, { toValue: pt, duration: HOP_MS, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
          Animated.sequence([
            Animated.timing(hopY, { toValue: -cell * 0.45, duration: HOP_MS / 2, easing: Easing.out(Easing.quad), useNativeDriver: true }),
            Animated.timing(hopY, { toValue: 0, duration: HOP_MS / 2, easing: Easing.in(Easing.quad), useNativeDriver: true }),
          ]),
          Animated.sequence([
            Animated.timing(lift, { toValue: 1.18, duration: HOP_MS / 2, useNativeDriver: true }),
            Animated.timing(lift, { toValue: i === path.length - 1 ? 0.85 : 1, duration: HOP_MS / 2, useNativeDriver: true }),
          ]),
        ])
      );
      Animated.sequence([...hops, Animated.spring(lift, { toValue: 1, friction: 3, tension: 160, useNativeDriver: true })]).start();
    } else if (p.steps >= 0 && token.steps === -1) {
      // Captured: spin and fly back to base, then pop in.
      spin.setValue(0);
      Animated.sequence([
        Animated.delay(captureDelay),
        Animated.timing(lift, { toValue: 1.5, duration: 120, useNativeDriver: true }),
        Animated.parallel([
          Animated.timing(pos, { toValue: target, duration: 520, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
          Animated.timing(spin, { toValue: 1, duration: 520, useNativeDriver: true }),
          Animated.timing(lift, { toValue: 0.6, duration: 520, useNativeDriver: true }),
        ]),
        Animated.spring(lift, { toValue: 1, friction: 3, tension: 140, useNativeDriver: true }),
      ]).start();
    } else if (p.x !== x || p.y !== y) {
      // Re-stacking or any other change: short glide.
      Animated.timing(pos, { toValue: target, duration: 200, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
    }
    prev.current = { x, y, cell, steps: token.steps };
  }, [x, y, cell, token.steps]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "720deg"] });

  return (
    <Animated.View
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: box,
        height: box,
        zIndex: movable ? 100 : Math.round(y * 4),
        elevation: movable ? 100 : Math.round(y * 4),
        transform: [{ translateX: pos.x }, { translateY: pos.y }, { translateY: hopY }, { scale: lift }, { rotate }],
      }}
    >
      <Pressable
        onPress={onPress}
        disabled={!movable}
        style={styles.tokenHit}
        accessibilityRole="button"
        accessibilityLabel={`${token.color} token${movable ? ", can move" : ""}`}
      >
        {/* Pin's base ring sits at 80% of its height: lift it so the ring lands on the square's center */}
        <View style={{ marginBottom: tokenSize * 0.6 }}>
          <Token color={token.color} size={tokenSize} highlighted={movable} />
        </View>
      </Pressable>
    </Animated.View>
  );
}

/** Ring + sparks that burst where a token was captured. */
function CaptureBurst({ x, y, cell, color, onDone }: { x: number; y: number; cell: number; color: string; onDone: () => void }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(t, { toValue: 1, duration: 650, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(onDone);
  }, []);
  const r = cell * 1.6;
  const ringScale = t.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1.4] });
  const fade = t.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 0.6, 0] });
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: x * cell - r / 2, top: y * cell - r / 2, width: r, height: r, zIndex: 200 }}>
      <Animated.View
        style={{ ...StyleSheet.absoluteFillObject, borderRadius: r, borderWidth: cell * 0.14, borderColor: color, opacity: fade, transform: [{ scale: ringScale }] }}
      />
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (Math.PI * 2 * i) / 8;
        const dx = t.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(a) * cell * 1.3] });
        const dy = t.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(a) * cell * 1.3] });
        return (
          <Animated.View
            key={i}
            style={{
              position: "absolute",
              left: r / 2 - cell * 0.1,
              top: r / 2 - cell * 0.1,
              width: cell * 0.2,
              height: cell * 0.2,
              borderRadius: cell,
              backgroundColor: i % 2 ? "#FFFFFF" : color,
              opacity: fade,
              transform: [{ translateX: dx }, { translateY: dy }],
            }}
          />
        );
      })}
    </View>
  );
}

function starPath(cx: number, cy: number, outer: number, inner: number): string {
  let d = "";
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI / 5) * i - Math.PI / 2;
    d += `${i === 0 ? "M" : "L"}${cx + r * Math.cos(a)},${cy + r * Math.sin(a)} `;
  }
  return d + "Z";
}

const START_COLOR_BY_INDEX = new Map<number, PlayerColor>(TURN_ORDER.map((c) => [START_INDEX[c], c]));

const BoardArt = React.memo(function BoardArt({ cell, activeColor }: { cell: number; activeColor?: PlayerColor }) {
  const size = cell * GRID_SIZE;

  return (
    <>
      <Rect x={0} y={0} width={size} height={size} fill={boardCellColor} />

      {/* Track squares */}
      {LOOP_CELLS.map((c, idx) => {
        const startColor = START_COLOR_BY_INDEX.get(idx);
        const safe = SAFE_CELLS.has(idx);
        const x = c.col * cell;
        const y = c.row * cell;
        return (
          <G key={`loop-${idx}`}>
            <Rect
              x={x}
              y={y}
              width={cell}
              height={cell}
              fill={startColor ? playerColors[startColor].main : boardCellColor}
              stroke={boardLineColor}
              strokeWidth={1}
            />
            {safe && (
              <Path
                d={starPath(x + cell / 2, y + cell / 2, cell * 0.36, cell * 0.16)}
                fill={startColor ? "rgba(255,255,255,0.92)" : "rgba(40,28,80,0.22)"}
              />
            )}
          </G>
        );
      })}

      {/* Home columns */}
      {TURN_ORDER.map((color) =>
        buildHomeColumnCells(color).map((c, i) => (
          <Rect
            key={`home-${color}-${i}`}
            x={c.col * cell}
            y={c.row * cell}
            width={cell}
            height={cell}
            fill={playerColors[color].main}
            stroke="rgba(0,0,0,0.12)"
            strokeWidth={1}
          />
        ))
      )}

      {/* Entry arrows into each home column */}
      <HomeArrow color="red" x={0} y={7} dir="right" cell={cell} />
      <HomeArrow color="green" x={7} y={0} dir="down" cell={cell} />
      <HomeArrow color="yellow" x={14} y={7} dir="left" cell={cell} />
      <HomeArrow color="blue" x={7} y={14} dir="up" cell={cell} />

      {/* Bases */}
      {TURN_ORDER.map((color) => {
        const q = QUADRANT[color];
        const pc = playerColors[color];
        const x = q.col * cell;
        const y = q.row * cell;
        const active = color === activeColor;
        return (
          <G key={`base-${color}`}>
            <Rect x={x} y={y} width={cell * 6} height={cell * 6} fill={pc.main} />
            {/* Soft inner shade so the base reads as a recessed tray */}
            <Rect x={x} y={y} width={cell * 6} height={cell * 6} fill="none" stroke={pc.dark} strokeOpacity={0.35} strokeWidth={cell * 0.12} />
            <Rect
              x={x + cell * 0.8}
              y={y + cell * 0.8}
              width={cell * 4.4}
              height={cell * 4.4}
              rx={cell * 0.25}
              fill="#FFFFFF"
              stroke={active ? "#FFFFFF" : pc.dark}
              strokeOpacity={active ? 1 : 0.25}
              strokeWidth={active ? cell * 0.14 : cell * 0.06}
            />
            {BASE_SLOTS.map((s, i) => (
              <G key={i}>
                <Circle cx={x + s.x * cell} cy={y + s.y * cell + cell * 0.05} r={cell * 0.66} fill={pc.dark} opacity={0.35} />
                <Circle cx={x + s.x * cell} cy={y + s.y * cell} r={cell * 0.66} fill={pc.main} />
              </G>
            ))}
          </G>
        );
      })}

      {/* Center home */}
      <Polygon points={`${cell * 6},${cell * 6} ${cell * 9},${cell * 6} ${cell * 7.5},${cell * 7.5}`} fill={playerColors.green.main} />
      <Polygon points={`${cell * 9},${cell * 6} ${cell * 9},${cell * 9} ${cell * 7.5},${cell * 7.5}`} fill={playerColors.yellow.main} />
      <Polygon points={`${cell * 9},${cell * 9} ${cell * 6},${cell * 9} ${cell * 7.5},${cell * 7.5}`} fill={playerColors.blue.main} />
      <Polygon points={`${cell * 6},${cell * 9} ${cell * 6},${cell * 6} ${cell * 7.5},${cell * 7.5}`} fill={playerColors.red.main} />
      <Polygon
        points={`${cell * 6},${cell * 6} ${cell * 9},${cell * 6} ${cell * 9},${cell * 9} ${cell * 6},${cell * 9}`}
        fill="none"
        stroke="rgba(0,0,0,0.15)"
        strokeWidth={1}
      />
      <Path d={starPath(cell * 7.5, cell * 7.5, cell * 0.42, cell * 0.19)} fill="#FFFFFF" opacity={0.9} />
    </>
  );
});

function HomeArrow({
  color,
  x,
  y,
  dir,
  cell,
}: {
  color: PlayerColor;
  x: number;
  y: number;
  dir: "up" | "down" | "left" | "right";
  cell: number;
}) {
  const cx = x * cell + cell / 2;
  const cy = y * cell + cell / 2;
  const s = cell * 0.26;
  const pts = {
    right: [[cx - s, cy - s], [cx + s, cy], [cx - s, cy + s]],
    left: [[cx + s, cy - s], [cx - s, cy], [cx + s, cy + s]],
    down: [[cx - s, cy - s], [cx, cy + s], [cx + s, cy - s]],
    up: [[cx - s, cy + s], [cx, cy - s], [cx + s, cy + s]],
  }[dir];
  return <Polygon points={pts.map((p) => p.join(",")).join(" ")} fill={playerColors[color].main} />;
}

const styles = StyleSheet.create({
  tokenHit: { flex: 1, alignItems: "center", justifyContent: "center" },
});

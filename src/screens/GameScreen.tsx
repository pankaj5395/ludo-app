import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, Modal, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "@/navigation/RootNavigator";
import type { PlayerColor, PlayerState } from "@/types";
import { palette, boardFrame, playerColors } from "@/theme/colors";
import { useGameStore } from "@/store/gameStore";
import { STEPS_TO_FINISH } from "@/game/board";
import { emoteCooldownRemaining } from "@/game/emotes";
import LudoBoard from "@/components/LudoBoard";
import Dice from "@/components/Dice";
import PlayerCorner from "@/components/PlayerCorner";
import GradientButton from "@/components/GradientButton";
import IconButton from "@/components/IconButton";
import EmoteButton from "@/components/EmoteButton";
import ScreenBackground from "@/components/ScreenBackground";
import GameBackdrop from "@/components/GameBackdrop";
import Avatar from "@/components/Avatar";
import Confetti from "@/components/Confetti";

// Each color's base sits in a fixed board corner, so its panel goes there too.
const TOP: [PlayerColor, PlayerColor] = ["red", "green"];
const BOTTOM: [PlayerColor, PlayerColor] = ["blue", "yellow"];

const HEADER_H = 52;
const STATUS_H = 44;
const FRAME_PAD = 6;
const ROLL_DELAY_MS = 450;
const AUTO_MOVE_DELAY_MS = 600;

export default function GameScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const {
    game,
    myColor: storeColor,
    mode,
    roomCode,
    passAndPlay,
    roll,
    selectToken,
    sendEmote,
    leaveRoom,
    startComputerGame,
    startPassAndPlay,
  } = useGameStore();
  // In pass & play, whoever's turn it is (if human) is "me" for controls.
  const passTurn = passAndPlay && game ? game.players[game.turnIndex] : null;
  const myColor = passTurn && passTurn.status === "human" ? passTurn.color : storeColor;
  const [rolling, setRolling] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);

  // Ticks once a second so the emote cooldown countdown stays live.
  const [, forceTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => forceTick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const emoteCooldownMs = game && myColor ? emoteCooldownRemaining(game, myColor) : 0;

  // Size the corner cards first, then give the board everything that's left (full width on phones).
  const diceSlot = Math.round(Math.min(68, Math.max(48, Math.min(width, height * 0.55) / 7)));
  const panelH = diceSlot + 34;
  const reservedV = insets.top + insets.bottom + HEADER_H + panelH * 2 + STATUS_H + 32;
  const boardSize = Math.floor(Math.max(240, Math.min(width - 16 - FRAME_PAD * 2, height - reservedV, 640)));
  const frameSize = boardSize + FRAME_PAD * 2;
  const diceSize = Math.round(diceSlot * 0.72);

  const onExit = () => {
    setConfirmExit(false);
    leaveRoom();
    navigation.replace("Home");
  };

  useEffect(() => {
    if (game?.phase !== "rolling") setRolling(false);
  }, [game?.phase]);

  // Confetti when any token reaches home, and a bigger burst when the match ends.
  const homeCount = game ? game.tokens.filter((t) => t.steps === STEPS_TO_FINISH).length : 0;
  const prevHome = useRef(homeCount);
  const [confettiKey, setConfettiKey] = useState<number | null>(null);
  useEffect(() => {
    if (homeCount > prevHome.current) {
      const t = setTimeout(() => setConfettiKey(Date.now()), 700); // after the hop lands
      prevHome.current = homeCount;
      return () => clearTimeout(t);
    }
    prevHome.current = homeCount;
  }, [homeCount]);
  const finished = game?.phase === "finished";

  // Auto-move: when the player has no real choice (only one token can move, or every
  // movable token sits on the same square), move it for them after a short beat.
  const autoMoveId = (() => {
    if (!game || game.phase !== "moving" || myColor !== game.players[game.turnIndex]?.color) return null;
    if (game.players[game.turnIndex].status === "computer") return null;
    const movable = game.tokens.filter((t) => game.movableTokenIds.includes(t.id));
    if (movable.length === 0) return null;
    const sameSquare = movable.every((t) => t.steps === movable[0].steps);
    return sameSquare ? movable[0].id : null;
  })();
  const autoMoveKey = autoMoveId ? `${autoMoveId}-${game?.lastRoll?.at ?? ""}` : null;

  useEffect(() => {
    if (!autoMoveId) return;
    const t = setTimeout(() => selectToken(autoMoveId), AUTO_MOVE_DELAY_MS);
    return () => clearTimeout(t);
  }, [autoMoveKey]);

  if (!game) {
    return (
      <ScreenBackground>
        <View style={styles.centered}>
          <Ionicons name="game-controller-outline" size={48} color={palette.textSecondary} />
          <Text style={styles.emptyText}>No active game</Text>
          <GradientButton label="Back to Home" icon="home" onPress={onExit} style={{ marginTop: 20, width: 220 }} />
        </View>
      </ScreenBackground>
    );
  }

  const currentPlayer = game.players[game.turnIndex];
  const isMyTurn = myColor === currentPlayer.color;
  const canRoll = isMyTurn && game.phase === "rolling" && currentPlayer.status !== "computer" && !rolling;
  const turnColor = playerColors[currentPlayer.color];
  const lastRollForTurn = game.lastRoll && game.lastRoll.color === currentPlayer.color ? game.lastRoll.value : null;
  const showFace = game.phase === "moving" ? game.diceValue ?? lastRollForTurn : lastRollForTurn;

  const onRoll = () => {
    if (!canRoll) return;
    setRolling(true);
    setTimeout(async () => {
      try {
        await roll();
      } finally {
        setRolling(false);
      }
    }, ROLL_DELAY_MS);
  };

  const tokensHomeFor = (color: PlayerColor) =>
    game.tokens.filter((t) => t.color === color && t.steps === STEPS_TO_FINISH).length;

  const renderPanel = (color: PlayerColor, side: "left" | "right") => {
    const p = game.players.find((pl) => pl.color === color);
    if (!p) return <View style={styles.panelPlaceholder} />;
    const active = p.color === currentPlayer.color && game.phase !== "finished";
    const place = game.winners.indexOf(p.color);
    return (
      <PlayerCorner
        name={p.name}
        color={p.color}
        active={active}
        isComputer={p.status === "computer"}
        isYou={!passAndPlay && p.color === myColor}
        place={place >= 0 ? place + 1 : undefined}
        tokensHome={tokensHomeFor(p.color)}
        side={side}
        diceSlot={diceSlot}
        emote={game.emotes?.[p.color] ?? null}
        dice={
          active ? (
            <Dice
              value={showFace}
              onRoll={onRoll}
              disabled={!canRoll}
              rolling={rolling}
              rollKey={game.lastRoll?.at}
              color={p.color}
              size={diceSize}
              ready={canRoll}
            />
          ) : null
        }
      />
    );
  };

  const hint =
    game.phase === "finished"
      ? "Game over"
      : rolling
      ? "Rolling…"
      : game.phase === "moving" && isMyTurn && autoMoveId
      ? "Only one move, moving for you…"
      : game.phase === "moving" && isMyTurn && game.movableTokenIds.length > 0
      ? "Tap a glowing token to move it"
      : canRoll
      ? passAndPlay
        ? `${currentPlayer.name}, tap the dice to roll`
        : "Your turn, tap the dice to roll"
      : currentPlayer.status === "computer"
      ? `${currentPlayer.name} is thinking…`
      : isMyTurn
      ? "Hang on…"
      : `Waiting for ${currentPlayer.name}…`;

  return (
    <GameBackdrop>
      <View style={[styles.flex, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={[styles.header, { width: Math.min(width, frameSize + 8) }]}>
          <IconButton icon="close" label="Leave game" onPress={() => setConfirmExit(true)} />
          <View style={[styles.turnPill, { borderColor: turnColor.main }]}>
            <View style={[styles.turnDot, { backgroundColor: turnColor.main }]} />
            <Text style={styles.turnLabel} numberOfLines={1}>
              {game.phase === "finished"
                ? "Match finished"
                : isMyTurn && !passAndPlay
                ? "Your turn"
                : `${currentPlayer.name}'s turn`}
            </Text>
          </View>
          <View style={styles.modeBadge}>
            <Ionicons name={mode === "computer" ? "hardware-chip-outline" : "people-outline"} size={14} color={palette.textSecondary} />
            <Text style={styles.modeText}>{passAndPlay ? "Local" : mode === "computer" ? "Solo" : roomCode ?? "Room"}</Text>
          </View>
        </View>

        <View style={styles.body}>
          <View style={[styles.panelRow, { width: frameSize, height: panelH }]}>
            {renderPanel(TOP[0], "left")}
            {renderPanel(TOP[1], "right")}
          </View>

          <View style={styles.frameShadow}>
            <LinearGradient colors={boardFrame} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.frame, { padding: FRAME_PAD }]}>
              <View style={styles.frameInner}>
                <LudoBoard game={game} onTokenPress={selectToken} size={boardSize} />
              </View>
            </LinearGradient>
          </View>

          <View style={[styles.panelRow, { width: frameSize, height: panelH }]}>
            {renderPanel(BOTTOM[0], "left")}
            {renderPanel(BOTTOM[1], "right")}
          </View>

          <View style={[styles.status, { width: frameSize }]}>
            <Ionicons
              name={isMyTurn ? "sparkles" : "time-outline"}
              size={18}
              color={isMyTurn ? palette.accent : palette.textSecondary}
            />
            <View style={styles.flex}>
              <Text style={styles.hint} numberOfLines={1}>
                {hint}
              </Text>
              {!!game.lastAction && (
                <Text style={styles.lastAction} numberOfLines={1}>
                  {game.lastAction}
                </Text>
              )}
            </View>
            {myColor && game.phase !== "finished" && (
              <EmoteButton cooldownMs={emoteCooldownMs} onPick={sendEmote} size={44} />
            )}
          </View>
        </View>
      </View>

      <Confetti fireKey={confettiKey} count={finished ? 0 : 45} />
      <ConfirmExitModal visible={confirmExit} onCancel={() => setConfirmExit(false)} onConfirm={onExit} />
      <GameOverModal
        visible={game.phase === "finished"}
        players={game.players}
        winners={game.winners}
        myColor={passAndPlay ? null : myColor}
        canReplay={mode === "computer"}
        onReplay={() => {
          if (passAndPlay) return startPassAndPlay(game.players.length);
          const me = game.players.find((p) => p.color === myColor);
          startComputerGame(me?.name ?? "You", game.players.length - 1);
        }}
        onHome={onExit}
      />
    </GameBackdrop>
  );
}

function ConfirmExitModal({ visible, onCancel, onConfirm }: { visible: boolean; onCancel: () => void; onConfirm: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <View style={[styles.sheetIcon, { backgroundColor: "rgba(255,92,108,0.15)" }]}>
            <Ionicons name="exit-outline" size={28} color={palette.danger} />
          </View>
          <Text style={styles.sheetTitle}>Leave this match?</Text>
          <Text style={styles.sheetBody}>Your progress in this game will be lost.</Text>
          <GradientButton label="Keep playing" onPress={onCancel} style={styles.sheetBtn} />
          <GradientButton label="Leave" onPress={onConfirm} variant="outline" style={styles.sheetBtnSecondary} />
        </View>
      </View>
    </Modal>
  );
}

function GameOverModal({
  visible,
  players,
  winners,
  myColor,
  canReplay,
  onReplay,
  onHome,
}: {
  visible: boolean;
  players: PlayerState[];
  winners: PlayerColor[];
  myColor: PlayerColor | null;
  canReplay: boolean;
  onReplay: () => void;
  onHome: () => void;
}) {
  const ranking = [...winners, ...players.map((p) => p.color).filter((c) => !winners.includes(c))];
  const iWon = !!myColor && winners[0] === myColor;
  const medal = ["#FFC93C", "#D9DCE8", "#E2945A", palette.textMuted];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onHome}>
      <View style={styles.overlay}>
        <View style={styles.sheet}>
          <LinearGradient colors={[palette.accent, palette.accentAlt]} style={styles.trophy}>
            <Ionicons name="trophy" size={36} color={palette.onAccent} />
          </LinearGradient>
          <Text style={styles.sheetTitle}>{iWon ? "Victory!" : myColor ? "Match over" : `${players.find((p) => p.color === winners[0])?.name ?? "Someone"} wins!`}</Text>
          <Text style={styles.sheetBody}>{iWon ? "You ruled the board." : "Good game. Ready for a rematch?"}</Text>

          <View style={styles.rankList}>
            {ranking.map((color, i) => {
              const p = players.find((pl) => pl.color === color);
              if (!p) return null;
              return (
                <View key={color} style={[styles.rankRow, color === myColor && styles.rankRowMe]}>
                  <View style={[styles.rankBadge, { backgroundColor: medal[i] ?? palette.textMuted }]}>
                    <Text style={styles.rankNum}>{i + 1}</Text>
                  </View>
                  <Avatar name={p.name} color={p.color} size={30} isComputer={p.status === "computer"} />
                  <Text style={styles.rankName} numberOfLines={1}>
                    {color === myColor ? `${p.name} (you)` : p.name}
                  </Text>
                </View>
              );
            })}
          </View>

          {canReplay && <GradientButton label="Play again" icon="refresh" onPress={onReplay} style={styles.sheetBtn} />}
          <GradientButton
            label="Back to Home"
            icon="home-outline"
            onPress={onHome}
            variant={canReplay ? "outline" : "solid"}
            style={canReplay ? styles.sheetBtnSecondary : styles.sheetBtn}
          />
        </View>
        <Confetti fireKey={visible ? "win" : null} count={110} duration={3200} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  emptyText: { color: palette.textSecondary, fontSize: 16, fontWeight: "700", marginTop: 12 },

  header: {
    height: HEADER_H,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 8,
    gap: 8,
  },
  turnPill: {
    flexShrink: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: palette.surface,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1.5,
  },
  turnDot: { width: 9, height: 9, borderRadius: 5 },
  turnLabel: { color: palette.textPrimary, fontSize: 14, fontWeight: "800", flexShrink: 1 },
  modeBadge: {
    minWidth: 40,
    height: 40,
    paddingHorizontal: 10,
    borderRadius: 20,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.border,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  modeText: { color: palette.textSecondary, fontSize: 12, fontWeight: "800", letterSpacing: 0.5 },

  body: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8 },
  panelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  panelPlaceholder: { width: 1 },

  frameShadow: {
    borderRadius: 22,
    shadowColor: "#000",
    shadowOpacity: 0.55,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 14,
  },
  frame: { borderRadius: 22 },
  frameInner: { borderRadius: 14, overflow: "hidden", backgroundColor: "#FFFDF8" },

  status: {
    minHeight: STATUS_H - 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "rgba(33,26,85,0.85)",
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: palette.border,
  },
  hint: { color: palette.textPrimary, fontSize: 14, fontWeight: "700" },
  lastAction: { color: palette.accent, fontSize: 12, fontWeight: "700", marginTop: 3 },

  overlay: { flex: 1, backgroundColor: palette.overlay, alignItems: "center", justifyContent: "center", padding: 24 },
  sheet: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: palette.surface,
    borderRadius: 28,
    padding: 24,
    alignItems: "center",
    borderWidth: 1,
    borderColor: palette.borderStrong,
  },
  sheetIcon: { width: 60, height: 60, borderRadius: 30, alignItems: "center", justifyContent: "center" },
  trophy: { width: 76, height: 76, borderRadius: 38, alignItems: "center", justifyContent: "center", marginTop: -62, borderWidth: 4, borderColor: palette.surface },
  sheetTitle: { color: palette.textPrimary, fontSize: 24, fontWeight: "900", marginTop: 14 },
  sheetBody: { color: palette.textSecondary, fontSize: 14, marginTop: 6, textAlign: "center" },
  sheetBtn: { alignSelf: "stretch", marginTop: 20 },
  sheetBtnSecondary: { alignSelf: "stretch", marginTop: 10 },
  rankList: { alignSelf: "stretch", marginTop: 18, gap: 8 },
  rankRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: palette.background,
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: "transparent",
  },
  rankRowMe: { borderColor: palette.accent },
  rankBadge: { width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  rankNum: { color: "#1C1538", fontWeight: "900", fontSize: 12 },
  rankName: { color: palette.textPrimary, fontWeight: "700", fontSize: 14, flex: 1 },
});

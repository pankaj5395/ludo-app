import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Share, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Clipboard from "expo-clipboard";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { RootStackParamList } from "@/navigation/RootNavigator";
import { palette, playerColors } from "@/theme/colors";
import { useGameStore } from "@/store/gameStore";
import GradientButton from "@/components/GradientButton";
import Avatar from "@/components/Avatar";
import IconButton from "@/components/IconButton";
import ScreenBackground from "@/components/ScreenBackground";

export default function LobbyScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { room, roomCode, isHost, game, addComputerSeat, startMultiplayerGame, leaveRoom } = useGameStore();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (room?.started && game) {
      navigation.replace("Game");
    }
  }, [room?.started, game]);

  if (!room || !roomCode) {
    return (
      <ScreenBackground>
        <View style={styles.centered}>
          <Text style={styles.subtitle}>No room found.</Text>
          <GradientButton label="Back to Home" icon="home" onPress={() => navigation.replace("Home")} style={{ marginTop: 16, width: 220 }} />
        </View>
      </ScreenBackground>
    );
  }

  const filledSeats = room.seats.filter((s) => s.status !== "empty").length;
  const canStart = isHost && filledSeats >= 2;

  const onInvite = async () => {
    try {
      await Share.share({
        message: `Join my Ludo Royale game! Use room code ${roomCode} in the app to play with me 🎲`,
      });
    } catch {
      // ignore share cancellation
    }
  };

  const onCopyCode = async () => {
    await Clipboard.setStringAsync(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const onLeave = () => {
    leaveRoom();
    navigation.replace("Home");
  };

  return (
    <ScreenBackground>
      <View style={[styles.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 }]}>
        <View style={styles.headerRow}>
          <IconButton icon="arrow-back" label="Leave room" onPress={onLeave} />
          <Text style={styles.title}>Room Lobby</Text>
          <View style={{ width: 40 }} />
        </View>
        <Text style={styles.subtitle}>Share this code. Friends enter it on the home screen to join.</Text>

        <Pressable onPress={onCopyCode} style={styles.codeBox} accessibilityRole="button" accessibilityLabel="Copy room code">
          <Text style={styles.codeLabel}>ROOM CODE</Text>
          <Text style={styles.code}>{roomCode}</Text>
          <View style={styles.copyRow}>
            <Ionicons name={copied ? "checkmark-circle" : "copy-outline"} size={14} color={copied ? palette.success : palette.textSecondary} />
            <Text style={[styles.codeHint, copied && { color: palette.success }]}>{copied ? "Copied!" : "Tap to copy"}</Text>
          </View>
        </Pressable>

        <GradientButton label="Invite Friends" icon="share-social" onPress={onInvite} style={{ marginTop: 14 }} />

        <View style={styles.seatHeader}>
          <Text style={styles.sectionTitle}>Players</Text>
          <Text style={styles.seatCount}>{filledSeats}/4</Text>
        </View>
        <View style={styles.seatGrid}>
          {room.seats.map((seat) => {
            const c = playerColors[seat.color];
            const filled = seat.status !== "empty";
            return (
              <View key={seat.color} style={[styles.seatCard, { borderColor: filled ? c.main : palette.border }]}>
                <View style={[styles.seatStripe, { backgroundColor: c.main, opacity: filled ? 1 : 0.35 }]} />
                {filled ? (
                  <>
                    <Avatar name={seat.name} color={seat.color} size={44} isComputer={seat.status === "computer"} />
                    <Text style={styles.seatName} numberOfLines={1}>
                      {seat.name}
                    </Text>
                    <Text style={[styles.seatTag, { color: c.light }]}>
                      {seat.status === "computer" ? "COMPUTER" : "PLAYER"}
                    </Text>
                  </>
                ) : (
                  <>
                    <View style={[styles.emptyDot, { borderColor: c.main }]}>
                      <Ionicons name="person-add-outline" size={18} color={c.main} />
                    </View>
                    <Text style={styles.seatEmpty}>Open seat</Text>
                    {isHost && (
                      <Pressable onPress={() => addComputerSeat(roomCode)} style={styles.addCpuBtn} accessibilityRole="button">
                        <Ionicons name="hardware-chip-outline" size={12} color={palette.accent} />
                        <Text style={styles.addCpu}>Add CPU</Text>
                      </Pressable>
                    )}
                  </>
                )}
              </View>
            );
          })}
        </View>

        <View style={{ flex: 1 }} />

        {isHost ? (
          <GradientButton
            label={canStart ? "Start Game" : "Need at least 2 players"}
            icon={canStart ? "play" : undefined}
            size="lg"
            onPress={startMultiplayerGame}
            disabled={!canStart}
            colors={["#2FD480", "#11895A"]}
            style={{ marginTop: 20 }}
          />
        ) : (
          <View style={styles.waitingRow}>
            <Ionicons name="time-outline" size={16} color={palette.textSecondary} />
            <Text style={styles.waiting}>Waiting for the host to start…</Text>
          </View>
        )}
      </View>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center" },
  content: { flex: 1, paddingHorizontal: 20, width: "100%", maxWidth: 520, alignSelf: "center" },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { color: palette.textPrimary, fontSize: 22, fontWeight: "900" },
  subtitle: { color: palette.textSecondary, marginTop: 10, fontSize: 13, lineHeight: 18, textAlign: "center" },
  codeBox: {
    marginTop: 16,
    backgroundColor: "rgba(33,26,85,0.9)",
    borderRadius: 22,
    paddingVertical: 20,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: palette.accent,
    borderStyle: "dashed",
  },
  codeLabel: { color: palette.textSecondary, fontSize: 11, fontWeight: "800", letterSpacing: 1.5 },
  code: { color: palette.accent, fontSize: 38, fontWeight: "900", letterSpacing: 8, marginTop: 4 },
  copyRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 6 },
  codeHint: { color: palette.textSecondary, fontSize: 12, fontWeight: "600" },
  seatHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 24, marginBottom: 10 },
  sectionTitle: { color: palette.textSecondary, fontSize: 12, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase" },
  seatCount: { color: palette.textPrimary, fontSize: 13, fontWeight: "800" },
  seatGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  seatCard: {
    flexBasis: "47%",
    flexGrow: 1,
    backgroundColor: "rgba(42,34,102,0.9)",
    borderRadius: 18,
    padding: 14,
    paddingTop: 18,
    alignItems: "center",
    borderWidth: 1.5,
    minHeight: 128,
    justifyContent: "center",
    overflow: "hidden",
  },
  seatStripe: { position: "absolute", top: 0, left: 0, right: 0, height: 5 },
  seatName: { color: palette.textPrimary, fontSize: 14, fontWeight: "800", marginTop: 8, maxWidth: "100%" },
  seatTag: { fontSize: 10, fontWeight: "900", marginTop: 3, letterSpacing: 1 },
  emptyDot: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
  },
  seatEmpty: { color: palette.textSecondary, fontSize: 12, marginTop: 8, fontWeight: "600" },
  addCpuBtn: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: "rgba(255,201,60,0.12)",
  },
  addCpu: { color: palette.accent, fontSize: 12, fontWeight: "800" },
  waitingRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 20 },
  waiting: { color: palette.textSecondary, fontSize: 13, fontWeight: "600" },
});

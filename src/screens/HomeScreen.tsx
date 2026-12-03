import React, { useEffect, useRef, useState } from "react";
import { useSvgIds } from "@/theme/svgIds";
import {
  Animated,
  Easing,
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  Pressable,
  Modal,
  useWindowDimensions,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import Svg, { Defs, RadialGradient, Stop, Rect, Path } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useNavigation } from "@react-navigation/native";
import type { RootStackParamList } from "@/navigation/RootNavigator";
import { palette, backgroundGradient } from "@/theme/colors";
import { useAuthStore } from "@/store/authStore";
import { useGameStore } from "@/store/gameStore";
import GradientButton from "@/components/GradientButton";
import Avatar from "@/components/Avatar";
import Logo from "@/components/Logo";
import Dice from "@/components/Dice";
import Token from "@/components/Token";

type IconName = keyof typeof Ionicons.glyphMap;
type SheetKind = null | "computer" | "local" | "join" | "stats" | "settings";

// Chunky "3D" button palettes: [top, bottom, edge].
const MODE_COLORS = {
  online: ["#4BE394", "#14995A", "#0B6B3E"],
  friends: ["#5EA3FF", "#1F5FDB", "#163F99"],
  computer: ["#B48CFF", "#6A3FE0", "#4527A8"],
  local: ["#FF9F5C", "#E2492B", "#A3301A"],
} as const;

export default function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { profile, user, logout } = useAuthStore();
  const { startComputerGame, startPassAndPlay, createRoom, joinRoom } = useGameStore();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const [sheet, setSheet] = useState<SheetKind>(null);
  const [joinCode, setJoinCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [opponents, setOpponents] = useState(3);
  const [localPlayers, setLocalPlayers] = useState(2);
  const [toast, setToast] = useState<{ title: string; message: string } | null>(null);

  const showError = (title: string, message: string) => {
    setToast({ title, message });
    setTimeout(() => setToast(null), 4000);
  };

  const displayName = profile?.name || user?.displayName || "Player";
  const isGuest = !!profile?.isGuest;
  const wins = profile?.wins ?? 0;
  const games = profile?.gamesPlayed ?? 0;
  const winRate = games ? Math.round((wins / games) * 100) : 0;
  const contentW = Math.min(width, 520);

  const onPlayComputer = () => {
    setSheet(null);
    startComputerGame(displayName, opponents);
    navigation.navigate("Game");
  };

  const onPassAndPlay = () => {
    setSheet(null);
    startPassAndPlay(localPlayers);
    navigation.navigate("Game");
  };

  const onCreateRoom = async () => {
    if (!user) return;
    setBusy(true);
    try {
      await createRoom(user.uid, displayName, 4);
      navigation.navigate("Lobby");
    } catch (e: any) {
      showError("Couldn't create room", e?.message ?? "Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const onJoinRoom = async () => {
    if (!user || !joinCode.trim()) return;
    setBusy(true);
    try {
      await joinRoom(joinCode, user.uid, displayName);
      setSheet(null);
      navigation.navigate("Lobby");
    } catch (e: any) {
      showError("Couldn't join room", e?.message ?? "Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.flex}>
      <HomeBackdrop />

      {/* Top bar */}
      <View style={[styles.topBar, { paddingTop: insets.top + 8, width: contentW }]}>
        <Pressable style={styles.profileChip} onPress={() => setSheet("stats")} accessibilityRole="button" accessibilityLabel="Your profile">
          <Avatar name={displayName} color="blue" size={36} />
          <View style={{ flexShrink: 1 }}>
            <Text style={styles.profileName} numberOfLines={1}>
              {displayName}
            </Text>
            <Text style={styles.profileSub}>{isGuest ? "Guest" : `Level ${1 + Math.floor(games / 5)}`}</Text>
          </View>
        </Pressable>
        <View style={styles.topRight}>
          <StatChip icon="trophy" color={palette.accent} value={wins} />
          <StatChip icon="game-controller" color="#7CF0BE" value={games} />
          <Pressable style={styles.roundBtn} onPress={() => setSheet("settings")} accessibilityRole="button" accessibilityLabel="Settings">
            <Ionicons name="settings-sharp" size={20} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 96 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.container, { width: contentW }]}>
          <HeroLogo />

          {/* 2x2 chunky mode buttons */}
          <View style={styles.grid}>
            <ModeButton
              icon="globe"
              title="Play Online"
              subtitle="Create a room"
              colors={MODE_COLORS.online}
              onPress={onCreateRoom}
              loading={busy && sheet === null}
            />
            <ModeButton icon="people" title="Join Friends" subtitle="Enter a room code" colors={MODE_COLORS.friends} onPress={() => setSheet("join")} />
            <ModeButton icon="hardware-chip" title="vs Computer" subtitle="Quick solo match" colors={MODE_COLORS.computer} onPress={() => setSheet("computer")} />
            <ModeButton icon="phone-portrait" title="Pass & Play" subtitle="One phone, 2-4 players" colors={MODE_COLORS.local} onPress={() => setSheet("local")} />
          </View>

          {/* Stats strip */}
          <Pressable style={styles.statsStrip} onPress={() => setSheet("stats")} accessibilityRole="button">
            <LinearGradient colors={["#FFD45C", "#F09A0A"]} style={styles.statsBadge}>
              <Ionicons name="ribbon" size={22} color={palette.onAccent} />
            </LinearGradient>
            <View style={styles.flex}>
              <Text style={styles.statsTitle}>Your record</Text>
              <Text style={styles.statsSub}>
                {wins} wins · {games} games · {winRate}% win rate
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={palette.textSecondary} />
          </Pressable>
        </View>
      </ScrollView>

      {/* Bottom tab bar */}
      <View style={[styles.tabBarWrap, { paddingBottom: insets.bottom + 8 }]}>
        <View style={[styles.tabBar, { width: contentW - 24 }]}>
          <TabItem icon="key" label="Join" onPress={() => setSheet("join")} />
          <TabItem icon="stats-chart" label="Stats" onPress={() => setSheet("stats")} />
          <TabItem icon="home" label="Home" active onPress={() => {}} />
          <TabItem icon="people" label="Online" onPress={onCreateRoom} />
          <TabItem icon="settings" label="Settings" onPress={() => setSheet("settings")} />
        </View>
      </View>

      {/* Sheets */}
      <Sheet visible={sheet === "computer"} onClose={() => setSheet(null)} title="Play vs Computer" icon="hardware-chip">
        <Text style={styles.sheetLabel}>Number of opponents</Text>
        <Segmented options={[1, 2, 3]} value={opponents} onChange={setOpponents} suffix="CPU" />
        <GradientButton label="Play Now" icon="play" size="lg" onPress={onPlayComputer} style={{ marginTop: 18 }} />
      </Sheet>

      <Sheet visible={sheet === "local"} onClose={() => setSheet(null)} title="Pass & Play" icon="phone-portrait">
        <Text style={styles.sheetText}>Everyone plays on this phone. Pass it along when it's your turn.</Text>
        <Text style={styles.sheetLabel}>Players</Text>
        <Segmented options={[2, 3, 4]} value={localPlayers} onChange={setLocalPlayers} />
        <GradientButton label="Start" icon="play" size="lg" onPress={onPassAndPlay} style={{ marginTop: 18 }} />
      </Sheet>

      <Sheet visible={sheet === "join"} onClose={() => setSheet(null)} title="Join a Room" icon="key">
        <Text style={styles.sheetText}>Ask your friend for their 6-letter room code.</Text>
        <TextInput
          value={joinCode}
          onChangeText={(t) => setJoinCode(t.toUpperCase())}
          placeholder="ROOM CODE"
          placeholderTextColor={palette.textMuted}
          autoCapitalize="characters"
          maxLength={6}
          style={styles.codeInput}
        />
        <GradientButton
          label="Join Room"
          icon="enter-outline"
          onPress={onJoinRoom}
          loading={busy}
          disabled={joinCode.length < 4}
          style={{ marginTop: 14 }}
        />
      </Sheet>

      <Sheet visible={sheet === "stats"} onClose={() => setSheet(null)} title="Your Stats" icon="stats-chart">
        <View style={styles.statsGrid}>
          <BigStat icon="game-controller" value={`${games}`} label="Games" />
          <BigStat icon="trophy" value={`${wins}`} label="Wins" highlight />
          <BigStat icon="pie-chart" value={`${winRate}%`} label="Win rate" />
        </View>
      </Sheet>

      <Sheet visible={sheet === "settings"} onClose={() => setSheet(null)} title="Settings" icon="settings">
        <View style={styles.settingRow}>
          <Ionicons name="person-circle-outline" size={22} color={palette.textSecondary} />
          <Text style={styles.settingText} numberOfLines={1}>
            {isGuest ? "Playing as guest" : displayName}
          </Text>
        </View>
        <GradientButton
          label="Log out"
          icon="log-out-outline"
          variant="outline"
          onPress={() => {
            setSheet(null);
            logout();
          }}
          style={{ marginTop: 14 }}
        />
      </Sheet>

      {toast && (
        <View style={[styles.toastWrap, { top: insets.top + 8 }]} pointerEvents="none">
          <View style={styles.toast}>
            <Ionicons name="alert-circle" size={18} color={palette.danger} />
            <View style={{ flex: 1 }}>
              <Text style={styles.toastTitle}>{toast.title}</Text>
              <Text style={styles.toastMessage}>{toast.message}</Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

/** Deep indigo backdrop (matches ScreenBackground) with soft sunburst rays. */
function HomeBackdrop() {
  const ids = useSvgIds("homeGlow");
  const rays = 18;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={backgroundGradient} style={StyleSheet.absoluteFill} />
      <Svg width="100%" height="100%" viewBox="0 0 100 200" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <RadialGradient id={ids.homeGlow} cx="50%" cy="28%" r="60%">
            <Stop offset="0" stopColor="#8A5CFF" stopOpacity="0.45" />
            <Stop offset="1" stopColor="#8A5CFF" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        {Array.from({ length: rays }).map((_, i) => {
          const a0 = (Math.PI * 2 * i) / rays;
          const a1 = a0 + Math.PI / rays;
          const cx = 50;
          const cy = 56;
          const R = 220;
          return (
            <Path
              key={i}
              d={`M${cx},${cy} L${cx + R * Math.cos(a0)},${cy + R * Math.sin(a0)} L${cx + R * Math.cos(a1)},${cy + R * Math.sin(a1)} Z`}
              fill="#FFFFFF"
              opacity={0.045}
            />
          );
        })}
        <Rect x={0} y={0} width={100} height={200} fill={`url(#${ids.homeGlow})`} />
      </Svg>
    </View>
  );
}

/** Logo with a dice and tokens that bob gently. */
function HeroLogo() {
  const bob = useRef(new Animated.Value(0)).current;
  const [face, setFace] = useState(6);
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    loop.start();
    const id = setInterval(() => setFace(1 + Math.floor(Math.random() * 6)), 2800);
    return () => {
      loop.stop();
      clearInterval(id);
    };
  }, []);
  const up = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });
  const down = bob.interpolate({ inputRange: [0, 1], outputRange: [-6, 2] });

  return (
    <View style={styles.hero}>
      <Animated.View style={[styles.heroDice, { transform: [{ translateY: up }, { rotate: "-14deg" }] }]}>
        <Dice value={face} size={46} rollKey={face} />
      </Animated.View>
      <Logo size={128} />
      <Animated.View style={[styles.heroTokenL, { transform: [{ translateY: down }] }]}>
        <Token color="red" size={34} />
      </Animated.View>
      <Animated.View style={[styles.heroTokenR, { transform: [{ translateY: up }] }]}>
        <Token color="green" size={30} />
      </Animated.View>
    </View>
  );
}

function ModeButton({
  icon,
  title,
  subtitle,
  colors,
  onPress,
  loading,
}: {
  icon: IconName;
  title: string;
  subtitle: string;
  colors: readonly [string, string, string];
  onPress: () => void;
  loading?: boolean;
}) {
  const press = useRef(new Animated.Value(0)).current;
  const translateY = press.interpolate({ inputRange: [0, 1], outputRange: [0, 5] });
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      onPressIn={() => Animated.timing(press, { toValue: 1, duration: 70, useNativeDriver: true }).start()}
      onPressOut={() => Animated.spring(press, { toValue: 0, friction: 4, useNativeDriver: true }).start()}
      style={styles.modeCell}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      {/* Edge underneath gives the chunky 3D look; the face sinks onto it when pressed. */}
      <View style={[styles.modeEdge, { backgroundColor: colors[2] }]} />
      <Animated.View style={{ transform: [{ translateY }] }}>
        <LinearGradient colors={[colors[0], colors[1]]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={styles.modeFace}>
          <View style={styles.modeShine} pointerEvents="none" />
          <View style={styles.modeIcon}>
            <Ionicons name={loading ? "hourglass" : icon} size={30} color="#FFFFFF" />
          </View>
          <Text style={styles.modeTitle} numberOfLines={1}>
            {title}
          </Text>
          <Text style={styles.modeSub} numberOfLines={1}>
            {subtitle}
          </Text>
        </LinearGradient>
      </Animated.View>
    </Pressable>
  );
}

function StatChip({ icon, color, value }: { icon: IconName; color: string; value: number }) {
  return (
    <View style={styles.statChip}>
      <Ionicons name={icon} size={15} color={color} />
      <Text style={styles.statChipText}>{value}</Text>
    </View>
  );
}

function TabItem({ icon, label, active, onPress }: { icon: IconName; label: string; active?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.tabItem} accessibilityRole="tab" accessibilityState={{ selected: !!active }}>
      {active ? (
        <LinearGradient colors={[palette.accent, palette.accentAlt]} style={styles.tabActiveBubble}>
          <Ionicons name={icon} size={26} color={palette.onAccent} />
        </LinearGradient>
      ) : (
        <Ionicons name={`${icon}-outline` as IconName} size={22} color="rgba(255,255,255,0.8)" />
      )}
      <Text style={[styles.tabLabel, active && { color: palette.accent }]}>{label}</Text>
    </Pressable>
  );
}

function Segmented({
  options,
  value,
  onChange,
  suffix,
}: {
  options: number[];
  value: number;
  onChange: (n: number) => void;
  suffix?: string;
}) {
  return (
    <View style={styles.segmented}>
      {options.map((n) => (
        <Pressable
          key={n}
          onPress={() => onChange(n)}
          style={[styles.segment, value === n && styles.segmentActive]}
          accessibilityRole="button"
          accessibilityState={{ selected: value === n }}
        >
          <Text style={[styles.segmentText, value === n && styles.segmentTextActive]}>
            {n}
            {suffix ? ` ${suffix}` : ""}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function BigStat({ icon, value, label, highlight }: { icon: IconName; value: string; label: string; highlight?: boolean }) {
  return (
    <View style={styles.bigStat}>
      <Ionicons name={icon} size={22} color={highlight ? palette.accent : palette.textSecondary} />
      <Text style={[styles.bigStatValue, highlight && { color: palette.accent }]}>{value}</Text>
      <Text style={styles.bigStatLabel}>{label}</Text>
    </View>
  );
}

function Sheet({
  visible,
  onClose,
  title,
  icon,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  icon: IconName;
  children: React.ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.sheetHeader}>
            <View style={styles.sheetIcon}>
              <Ionicons name={icon} size={20} color={palette.accent} />
            </View>
            <Text style={styles.sheetTitle}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Close">
              <Ionicons name="close" size={24} color={palette.textSecondary} />
            </Pressable>
          </View>
          {children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 1, alignItems: "center" },
  container: { paddingHorizontal: 16 },

  topBar: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingBottom: 6,
    gap: 8,
    zIndex: 2,
  },
  profileChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(10,14,60,0.55)",
    borderRadius: 999,
    paddingVertical: 4,
    paddingLeft: 4,
    paddingRight: 14,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.18)",
    flexShrink: 1,
  },
  profileName: { color: "#FFFFFF", fontSize: 13, fontWeight: "900" },
  profileSub: { color: palette.accent, fontSize: 10, fontWeight: "800" },
  topRight: { flexDirection: "row", alignItems: "center", gap: 6 },
  statChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(10,14,60,0.55)",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.18)",
  },
  statChipText: { color: "#FFFFFF", fontWeight: "900", fontSize: 13 },
  roundBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(10,14,60,0.55)",
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },

  hero: { alignItems: "center", justifyContent: "center", marginTop: 18, marginBottom: 18, paddingTop: 10 },
  heroDice: { position: "absolute", left: "8%", top: 0 },
  heroTokenL: { position: "absolute", left: "14%", bottom: 46 },
  heroTokenR: { position: "absolute", right: "12%", top: 18 },

  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 16 },
  modeCell: { width: "48%", paddingBottom: 6 },
  modeEdge: { position: "absolute", left: 0, right: 0, top: 6, bottom: 0, borderRadius: 22 },
  modeFace: {
    borderRadius: 22,
    paddingVertical: 18,
    paddingHorizontal: 12,
    alignItems: "center",
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.35)",
    overflow: "hidden",
  },
  modeShine: { position: "absolute", top: 0, left: 0, right: 0, height: "45%", backgroundColor: "rgba(255,255,255,0.14)" },
  modeIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: "rgba(0,0,0,0.18)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  modeTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "900",
    textShadowColor: "rgba(0,0,0,0.3)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 2,
  },
  modeSub: { color: "rgba(255,255,255,0.88)", fontSize: 11, fontWeight: "700", marginTop: 3 },

  statsStrip: {
    marginTop: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "rgba(10,14,60,0.55)",
    borderRadius: 20,
    padding: 12,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.15)",
  },
  statsBadge: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  statsTitle: { color: "#FFFFFF", fontWeight: "900", fontSize: 15 },
  statsSub: { color: palette.textSecondary, fontSize: 12, fontWeight: "600", marginTop: 2 },

  tabBarWrap: { position: "absolute", left: 0, right: 0, bottom: 0, alignItems: "center" },
  tabBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-around",
    backgroundColor: "rgba(12,10,48,0.92)",
    borderRadius: 24,
    paddingVertical: 8,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.14)",
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 12,
  },
  tabItem: { alignItems: "center", flex: 1, gap: 3 },
  tabActiveBubble: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -26,
    borderWidth: 3,
    borderColor: "#0C0A30",
  },
  tabLabel: { color: "rgba(255,255,255,0.8)", fontSize: 10, fontWeight: "800" },

  overlay: { flex: 1, backgroundColor: palette.overlay, alignItems: "center", justifyContent: "center", padding: 24 },
  sheet: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: palette.surface,
    borderRadius: 26,
    padding: 20,
    borderWidth: 1,
    borderColor: palette.borderStrong,
  },
  sheetHeader: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 },
  sheetIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "rgba(255,201,60,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  sheetTitle: { color: "#FFFFFF", fontSize: 19, fontWeight: "900", flex: 1 },
  sheetText: { color: palette.textSecondary, fontSize: 13, lineHeight: 18, marginBottom: 12 },
  sheetLabel: { color: palette.textSecondary, fontSize: 11, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase", marginBottom: 8 },
  segmented: { flexDirection: "row", backgroundColor: palette.background, borderRadius: 14, padding: 4 },
  segment: { flex: 1, paddingVertical: 11, alignItems: "center", borderRadius: 11 },
  segmentActive: { backgroundColor: palette.accent },
  segmentText: { color: palette.textSecondary, fontWeight: "900", fontSize: 14 },
  segmentTextActive: { color: palette.onAccent },
  codeInput: {
    backgroundColor: palette.background,
    borderRadius: 14,
    paddingVertical: 14,
    color: palette.textPrimary,
    borderWidth: 1.5,
    borderColor: palette.borderStrong,
    letterSpacing: 6,
    fontSize: 22,
    fontWeight: "900",
    textAlign: "center",
  },
  statsGrid: { flexDirection: "row", gap: 10 },
  bigStat: { flex: 1, alignItems: "center", gap: 4, backgroundColor: palette.background, borderRadius: 16, paddingVertical: 16 },
  bigStatValue: { color: "#FFFFFF", fontSize: 24, fontWeight: "900" },
  bigStatLabel: { color: palette.textSecondary, fontSize: 11, fontWeight: "700" },
  settingRow: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: palette.background, borderRadius: 14, padding: 14 },
  settingText: { color: "#FFFFFF", fontWeight: "700", flex: 1 },

  toastWrap: { position: "absolute", left: 16, right: 16, alignItems: "center", zIndex: 10 },
  toast: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    maxWidth: 440,
    width: "100%",
    backgroundColor: "rgba(20,14,50,0.97)",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.5,
    borderColor: "rgba(255,92,108,0.4)",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 10,
  },
  toastTitle: { color: "#FFFFFF", fontWeight: "900", fontSize: 13 },
  toastMessage: { color: palette.textSecondary, fontSize: 12, marginTop: 2 },
});

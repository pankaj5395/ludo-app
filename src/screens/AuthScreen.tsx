import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Pressable,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { palette } from "@/theme/colors";
import { useAuthStore } from "@/store/authStore";
import GradientButton from "@/components/GradientButton";
import Logo from "@/components/Logo";
import ScreenBackground from "@/components/ScreenBackground";

export default function AuthScreen() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [guestPanelOpen, setGuestPanelOpen] = useState(false);
  const [guestName, setGuestName] = useState("");
  const [guestSubmitting, setGuestSubmitting] = useState(false);

  const { login, register, loginAsGuest, error, clearError } = useAuthStore();

  const onSubmit = async () => {
    setSubmitting(true);
    clearError();
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
    } catch {
      // error surfaced via store
    } finally {
      setSubmitting(false);
    }
  };

  const onContinueAsGuest = async () => {
    setGuestSubmitting(true);
    clearError();
    try {
      await loginAsGuest(guestName);
    } catch {
      // error surfaced via store
    } finally {
      setGuestSubmitting(false);
    }
  };

  return (
    <ScreenBackground>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.container}>
            <View style={styles.header}>
              <Logo size={104} tagline="Roll, race and rule the board" />
            </View>

            {/* Guest first: the fastest way into a game for new installs. */}
            <View style={styles.guestCard}>
              {guestPanelOpen ? (
                <>
                  <Field
                    icon="person-outline"
                    placeholder="Pick a nickname (optional)"
                    value={guestName}
                    onChangeText={setGuestName}
                    autoCapitalize="words"
                    maxLength={20}
                  />
                  <GradientButton label="Start Playing" icon="play" size="lg" onPress={onContinueAsGuest} loading={guestSubmitting} />
                </>
              ) : (
                <GradientButton label="Play as Guest" icon="play" size="lg" onPress={() => setGuestPanelOpen(true)} />
              )}
              <Text style={styles.guestHint}>No sign-up needed. Create an account later to keep your stats.</Text>
            </View>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or use your account</Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.card}>
              <View style={styles.tabs}>
                {(["login", "register"] as const).map((m) => (
                  <Pressable
                    key={m}
                    onPress={() => {
                      setMode(m);
                      clearError();
                    }}
                    style={[styles.tab, mode === m && styles.tabActive]}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: mode === m }}
                  >
                    <Text style={[styles.tabText, mode === m && styles.tabTextActive]}>
                      {m === "login" ? "Log In" : "Register"}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {mode === "register" && (
                <Field icon="person-outline" placeholder="Full name" value={name} onChangeText={setName} autoCapitalize="words" />
              )}
              <Field
                icon="mail-outline"
                placeholder="Email"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
              <Field icon="lock-closed-outline" placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry />

              {!!error && (
                <View style={styles.errorRow}>
                  <Ionicons name="alert-circle" size={16} color={palette.danger} />
                  <Text style={styles.error}>{error}</Text>
                </View>
              )}

              <GradientButton
                label={mode === "login" ? "Log In" : "Create Account"}
                onPress={onSubmit}
                loading={submitting}
                disabled={!email || !password || (mode === "register" && !name)}
                colors={["#8A5CFF", "#5B36E0"]}
                style={{ marginTop: 6 }}
              />
            </View>

            <Text style={styles.footer}>
              {mode === "login" ? "New here?" : "Already registered?"}{" "}
              <Text style={styles.footerLink} onPress={() => setMode(mode === "login" ? "register" : "login")}>
                {mode === "login" ? "Create an account" : "Log in"}
              </Text>
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenBackground>
  );
}

function Field({ icon, ...props }: React.ComponentProps<typeof TextInput> & { icon: keyof typeof Ionicons.glyphMap }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.field, focused && styles.fieldFocused]}>
      <Ionicons name={icon} size={18} color={focused ? palette.accent : palette.textMuted} />
      <TextInput
        {...props}
        placeholderTextColor={palette.textMuted}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: { flexGrow: 1, justifyContent: "center", padding: 22, paddingVertical: 48 },
  container: { width: "100%", maxWidth: 440, alignSelf: "center" },
  header: { alignItems: "center", marginBottom: 28 },
  guestCard: { gap: 12 },
  guestHint: { color: palette.textSecondary, textAlign: "center", fontSize: 12 },
  card: {
    backgroundColor: "rgba(33,26,85,0.9)",
    borderRadius: 24,
    padding: 18,
    borderWidth: 1,
    borderColor: palette.border,
  },
  tabs: { flexDirection: "row", backgroundColor: palette.background, borderRadius: 14, padding: 4, marginBottom: 16 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 11, alignItems: "center" },
  tabActive: { backgroundColor: palette.surfaceRaised },
  tabText: { color: palette.textSecondary, fontWeight: "800" },
  tabTextActive: { color: palette.textPrimary },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: palette.background,
    borderRadius: 14,
    paddingHorizontal: 14,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: palette.border,
  },
  fieldFocused: { borderColor: palette.accent },
  input: { flex: 1, paddingVertical: 14, color: palette.textPrimary, fontSize: 15 },
  errorRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 10 },
  error: { color: palette.danger, fontSize: 13, flex: 1 },
  footer: { color: palette.textSecondary, textAlign: "center", marginTop: 18 },
  footerLink: { color: palette.accent, fontWeight: "800" },
  divider: { flexDirection: "row", alignItems: "center", marginVertical: 22, gap: 10 },
  dividerLine: { flex: 1, height: 1, backgroundColor: palette.border },
  dividerText: { color: palette.textMuted, fontSize: 12, fontWeight: "700" },
});

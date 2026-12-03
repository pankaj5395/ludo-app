import { create } from "zustand";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInAnonymously,
  signOut,
  updateProfile,
  onAuthStateChanged,
  type User,
  // Imported from "@firebase/auth" (not the "firebase/auth" wrapper) to stay
  // on the same module instance as src/firebase/config.ts — see the comment
  // there for why.
} from "@firebase/auth";
import { doc, setDoc, getDoc, serverTimestamp } from "firebase/firestore";
import { Platform } from "react-native";
import { auth, db } from "@/firebase/config";
import { registerForPushNotificationsAsync } from "@/notifications/push";
import type { UserProfile } from "@/types";

interface AuthState {
  user: User | null;
  profile: UserProfile | null;
  initializing: boolean;
  error: string | null;
  register: (name: string, email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  loginAsGuest: (name?: string) => Promise<void>;
  logout: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  profile: null,
  initializing: true,
  error: null,

  register: async (name, email, password) => {
    set({ error: null });
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim() });
      const profile: UserProfile = {
        uid: cred.user.uid,
        name: name.trim(),
        email: email.trim(),
        createdAt: Date.now(),
        wins: 0,
        gamesPlayed: 0,
      };
      await setDoc(doc(db, "users", cred.user.uid), { ...profile, createdAt: serverTimestamp() });
      set({ user: cred.user, profile });
      syncPushToken(cred.user.uid);
    } catch (e: any) {
      set({ error: friendlyAuthError(e) });
      throw e;
    }
  },

  login: async (email, password) => {
    set({ error: null });
    const cred = await (async () => {
      try {
        return await signInWithEmailAndPassword(auth, email.trim(), password);
      } catch (e: any) {
        set({ error: friendlyAuthError(e) });
        throw e;
      }
    })();
    try {
      const snap = await getDoc(doc(db, "users", cred.user.uid));
      set({ user: cred.user, profile: (snap.data() as UserProfile) ?? null });
    } catch (e) {
      // Credentials were valid — don't block a successful login just
      // because the profile doc couldn't be fetched (e.g. offline).
      console.warn("Could not load user profile (continuing offline):", e);
      set({
        user: cred.user,
        profile: {
          uid: cred.user.uid,
          name: cred.user.displayName ?? email.trim(),
          email: email.trim(),
          createdAt: Date.now(),
          wins: 0,
          gamesPlayed: 0,
        },
      });
    }
    syncPushToken(cred.user.uid);
  },

  loginAsGuest: async (name) => {
    set({ error: null });
    let cred;
    try {
      cred = await signInAnonymously(auth);
    } catch (e: any) {
      set({ error: friendlyAuthError(e) });
      throw e;
    }

    // Let the guest in the moment auth succeeds — don't make them wait on
    // updateProfile + a Firestore round trip too. Those sync in the
    // background; if they're slow or fail (offline, etc.) the guest can
    // still play immediately with this local profile.
    const guestName = name?.trim() || `Guest${Math.floor(1000 + Math.random() * 9000)}`;
    const profile: UserProfile = {
      uid: cred.user.uid,
      name: guestName,
      email: "",
      createdAt: Date.now(),
      wins: 0,
      gamesPlayed: 0,
      isGuest: true,
    };
    set({ user: cred.user, profile });

    updateProfile(cred.user, { displayName: guestName }).catch((e) =>
      console.warn("Could not set guest display name:", e)
    );
    setDoc(doc(db, "users", cred.user.uid), { ...profile, createdAt: serverTimestamp() }).catch((e) =>
      console.warn("Could not sync guest profile to Firestore:", e)
    );
    syncPushToken(cred.user.uid);
  },

  logout: async () => {
    await signOut(auth);
    set({ user: null, profile: null });
  },

  clearError: () => set({ error: null }),
}));

export function subscribeToAuth() {
  return onAuthStateChanged(auth, async (user) => {
    if (!user) {
      useAuthStore.setState({ user: null, profile: null, initializing: false });
      return;
    }
    try {
      const snap = await getDoc(doc(db, "users", user.uid));
      useAuthStore.setState({ user, profile: (snap.data() as UserProfile) ?? null, initializing: false });
    } catch (e) {
      // Firestore being unreachable (offline device, flaky network, etc.)
      // must not leave the app stuck on the loading spinner forever — fall
      // back to a minimal profile built from the auth record itself and
      // let the user in; the real profile doc will sync once back online.
      console.warn("Could not load user profile (continuing offline):", e);
      useAuthStore.setState({
        user,
        profile: {
          uid: user.uid,
          name: user.displayName ?? "Player",
          email: user.email ?? "",
          createdAt: Date.now(),
          wins: 0,
          gamesPlayed: 0,
          isGuest: user.isAnonymous,
        },
        initializing: false,
      });
    }
    syncPushToken(user.uid);
  });
}

/**
 * Requests notification permission (if needed), grabs this device's Expo
 * push token, and saves it on the user's profile doc so a server can later
 * send that user a push notification (e.g. "your friend started the game").
 * Fire-and-forget: never blocks sign-in/sign-up, and silently no-ops if
 * permission is denied or this isn't a physical device.
 */
async function syncPushToken(uid: string) {
  try {
    const token = await registerForPushNotificationsAsync();
    if (!token) return;
    // merge: true so this works whether or not the profile doc has finished
    // being created yet (e.g. the guest sign-in flow writes it in the
    // background too, and the two writes can land in either order).
    await setDoc(
      doc(db, "users", uid),
      { pushToken: token, pushTokenPlatform: Platform.OS, pushTokenUpdatedAt: serverTimestamp() },
      { merge: true }
    );
  } catch (e) {
    console.warn("Could not sync push token:", e);
  }
}

function friendlyAuthError(e: any): string {
  const code = e?.code ?? "";
  if (code.includes("email-already-in-use")) return "That email is already registered.";
  if (code.includes("invalid-email")) return "Enter a valid email address.";
  if (code.includes("weak-password")) return "Password should be at least 6 characters.";
  if (code.includes("user-not-found") || code.includes("wrong-password") || code.includes("invalid-credential"))
    return "Incorrect email or password.";
  if (code.includes("admin-restricted-operation"))
    return "Guest sign-in isn't enabled for this app yet. Enable Anonymous sign-in in the Firebase console.";
  if (code.includes("network-request-failed") || code.includes("unavailable") || code.includes("offline"))
    return "No internet connection. Check your network and try again.";
  return e?.message ?? "Something went wrong. Please try again.";
}

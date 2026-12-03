# Ludo Royale

A React Native (Expo) Ludo game with:

- Email/password registration & login (Firebase Auth)
- Create a room and invite friends via a shareable room code
- Real-time multiplayer rooms (Firebase Firestore sync, 2-4 players)
- Play solo against 1-3 computer opponents (built-in AI)
- Custom-drawn board (SVG) with animations, gradients, and a dark theme
- Push notification permission + Expo push token stored per-user in Firestore

## 1. Install dependencies

```bash
npm install
```

## 2. Configure Firebase

This app uses Firebase for auth and multiplayer room sync.

1. Create a free project at https://console.firebase.google.com
2. Enable **Authentication → Sign-in method → Email/Password**
3. Also enable **Authentication → Sign-in method → Anonymous** (this powers the "Continue as Guest" option)
4. Create a **Firestore Database** (start in production mode)
5. Add a Web App in Project Settings and copy the config values into
   [src/firebase/config.ts](src/firebase/config.ts)
6. Set Firestore rules (Firestore → Rules) to something like:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == uid;
    }
    match /rooms/{code} {
      allow read, write: if request.auth != null;
    }
  }
}
```

## 3. Set up push notifications (optional but recommended)

The app asks for notification permission and stores an **Expo push token**
per user at `users/{uid}.pushToken` — it does *not* use the raw Firebase
Admin SDK / FCM console directly. Expo's push service relays delivery
through FCM (Android) and APNs (iOS) for you, so you send notifications via
[Expo's push API](https://docs.expo.dev/push-notifications/sending-notifications/)
instead (e.g. from a Cloud Function, when a friend joins a room).

1. Link the project to EAS so `expo-notifications` can mint a token:
   ```bash
   npx eas init
   ```
   This writes an `extra.eas.projectId` into `app.json` — [src/notifications/push.ts](src/notifications/push.ts)
   reads it automatically.
2. Push tokens only work on a **physical device**, not a simulator/emulator.
3. **iOS** always requires a custom dev build to receive push notifications
   (Expo Go never supports this on iOS) — build one with
   `npx eas build --profile development --platform ios` or `npx expo run:ios`.
4. **Android** can currently receive pushes in Expo Go, but a dev build
   (`npx eas build --profile development --platform android` or
   `npx expo run:android`) is more reliable and future-proof.
5. If you'd rather use real native FCM tokens (so you can send via the
   Firebase Admin SDK / Firebase Console instead of Expo's API), swap
   `expo-notifications` for `@react-native-firebase/messaging` — that also
   requires a custom dev build plus `google-services.json` /
   `GoogleService-Info.plist`, so it's not wired up here.

## 4. Run the app

```bash
npx expo start
```

Then press `a` (Android emulator), `i` (iOS simulator), or scan the QR code
with the Expo Go app on your phone.

## How it works

- `src/game/board.ts` / `ludoEngine.ts` — pure functions for the board layout
  and Ludo rules (dice rolls, moving pieces, capturing, home column, winning).
- `src/game/ai.ts` — simple heuristic AI for computer-controlled players
  (prioritizes captures, finishing tokens, and leaving base).
- `src/store/gameStore.ts` — Zustand store that drives both local
  "vs computer" games and Firestore-synced multiplayer rooms through the same
  engine, so the rules only live in one place.
- `src/store/authStore.ts` — Firebase Authentication + a `users` profile doc.
- `src/notifications/push.ts` — requests notification permission and fetches
  an Expo push token; `authStore.ts` saves it onto the signed-in user's
  profile doc after every sign-in/register/guest-login.
- `src/components/LudoBoard.tsx` — renders the 15x15 cross-shaped board with
  `react-native-svg` and positions tokens based on each token's step count.
- Rooms: the host creates a `rooms/{code}` Firestore document with 4 seats;
  friends join by entering the code (or via the native Share sheet from the
  Lobby screen). Empty seats can be filled with computer players too.

## Notes

- The multiplayer sync is intentionally simple (each client computes its own
  turn and writes the full game state back to Firestore) — good for playing
  with friends, not hardened against cheating.

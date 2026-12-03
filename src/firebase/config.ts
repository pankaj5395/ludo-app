import { initializeApp, getApps, getApp } from "firebase/app";
// Imported directly from @firebase/auth (rather than the "firebase/auth"
// wrapper) because only this package's export map has a "react-native"
// condition that resolves to a build including getReactNativePersistence.
import { initializeAuth, getReactNativePersistence, getAuth } from "@firebase/auth";
import { getFirestore } from "firebase/firestore";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

// Fill these in with your own Firebase project settings
// (Firebase Console -> Project Settings -> General -> Your apps -> SDK setup).
const firebaseConfig = {
  apiKey: "AIzaSyAf04zmb19COJ34x1eXNFbbQh0lTXvOq0U",
  authDomain: "ludo-game-e3285.firebaseapp.com",
  projectId: "ludo-game-e3285",
  storageBucket: "ludo-game-e3285.firebasestorage.app",
  messagingSenderId: "186816014814",
  appId: "1:186816014814:web:a459cc6df79c7b797d954f",
  measurementId: "G-R71SZQKFKY"
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth =
  Platform.OS === "web"
    ? getAuth(app)
    : (() => {
        try {
          return initializeAuth(app, {
            persistence: getReactNativePersistence(AsyncStorage),
          });
        } catch {
          return getAuth(app);
        }
      })();

export const db = getFirestore(app);

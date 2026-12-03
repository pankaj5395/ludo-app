import React, { useEffect, useState } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { View, ActivityIndicator } from "react-native";
import { palette } from "@/theme/colors";
import { useAuthStore, subscribeToAuth } from "@/store/authStore";
import AuthScreen from "@/screens/AuthScreen";
import HomeScreen from "@/screens/HomeScreen";
import LobbyScreen from "@/screens/LobbyScreen";
import GameScreen from "@/screens/GameScreen";

export type RootStackParamList = {
  Home: undefined;
  Lobby: undefined;
  Game: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

const navTheme = {
  dark: true,
  colors: {
    primary: palette.accent,
    background: palette.background,
    card: palette.surface,
    text: palette.textPrimary,
    border: palette.border,
    notification: palette.accent,
  },
} as const;

export default function RootNavigator() {
  const { user, initializing } = useAuthStore();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const unsub = subscribeToAuth();
    setReady(true);
    return unsub;
  }, []);

  if (!ready || initializing) {
    return (
      <View style={{ flex: 1, backgroundColor: palette.background, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={palette.accent} size="large" />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navTheme as any}>
      {user ? (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="Lobby" component={LobbyScreen} />
          <Stack.Screen name="Game" component={GameScreen} />
        </Stack.Navigator>
      ) : (
        <AuthScreen />
      )}
    </NavigationContainer>
  );
}

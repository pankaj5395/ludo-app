import { Platform } from "react-native";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";

// Show notifications with a banner + sound even while the app is open.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/**
 * Asks for notification permission (if not already granted/denied) and
 * returns an Expo push token for this device, or null if permission was
 * denied, this isn't a physical device, or no EAS project is configured.
 *
 * This is an *Expo* push token, not a raw FCM token — Expo's push service
 * relays delivery through FCM (Android) / APNs (iOS) for you, so you send
 * notifications via Expo's push API (https://docs.expo.dev/push-notifications/sending-notifications/)
 * rather than the Firebase Admin SDK directly. This keeps the app working
 * in Expo Go with no native build required.
 */
export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "default",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  if (!Device.isDevice) {
    console.warn("Push notifications require a physical device (not a simulator/emulator).");
    return null;
  }

  const existing = await Notifications.getPermissionsAsync();
  let status = existing.status;
  if (status !== "granted") {
    const requested = await Notifications.requestPermissionsAsync();
    status = requested.status;
  }
  if (status !== "granted") {
    console.warn("Notification permission was not granted.");
    return null;
  }

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId ?? undefined;

  try {
    const { data: token } = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    return token;
  } catch (e) {
    console.warn(
      "Could not get an Expo push token. If this project isn't linked to EAS yet, run `eas init` " +
        "(or set extra.eas.projectId in app.json) and rebuild.",
      e
    );
    return null;
  }
}

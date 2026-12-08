// Thin React Native wiring for the notification permission prompt.
// All decision logic lives in ./notify (pure, unit-tested); this file only
// connects it to PermissionsAndroid + AsyncStorage. No new native
// dependency: POST_NOTIFICATIONS is a core Android runtime permission.

import AsyncStorage from "@react-native-async-storage/async-storage";
import { PermissionsAndroid, Platform } from "react-native";
import {
  askNotificationPermissionOnce,
  NOTIFICATION_PERMISSION_KEY,
  type NotificationPermissionResult,
} from "./notify";

/** Show the system notification-permission dialog once, on first launch. */
export async function maybeAskNotificationPermission(): Promise<NotificationPermissionResult> {
  return askNotificationPermissionOnce({
    os: Platform.OS,
    apiLevel: typeof Platform.Version === "number" ? Platform.Version : 0,
    getAsked: async () =>
      (await AsyncStorage.getItem(NOTIFICATION_PERMISSION_KEY)) === "1",
    setAsked: async () => {
      await AsyncStorage.setItem(NOTIFICATION_PERMISSION_KEY, "1");
    },
    request: () =>
      PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
      ),
  });
}

// Notification permission — pure logic, no React Native imports, so it can
// be unit-tested in plain node. The app asks the REAL system permission
// dialog exactly once, on first launch after onboarding; later launches
// never ask again. No reminder delivery is built here (that comes in v1.2);
// this only records whether the user was asked.

export const NOTIFICATION_PERMISSION_KEY =
  "growly:notification-permission-asked";

export type NotificationPermissionResult =
  | "granted"
  | "denied"
  | "never_ask_again"
  | "skipped";

/**
 * Pure decision: should the app show the system notification-permission
 * prompt? Android 13 (API 33) and later require the POST_NOTIFICATIONS
 * runtime permission; below 13 it is granted by default, and iOS / other
 * platforms never go through this path.
 */
export function shouldAskNotificationPermission(
  os: string,
  apiLevel: number,
  alreadyAsked: boolean,
): boolean {
  return os === "android" && apiLevel >= 33 && !alreadyAsked;
}

export type NotificationPermissionDeps = {
  os: string;
  apiLevel: number;
  /** True once the prompt has been shown before (stored in AsyncStorage). */
  getAsked: () => Promise<boolean>;
  /** Record that the prompt has been shown, whatever the answer was. */
  setAsked: () => Promise<void>;
  /** Show the real system dialog; resolves to the user's answer. */
  request: () => Promise<string>;
};

/**
 * Ask once, then never again. Returns "skipped" when there is nothing to
 * ask (already asked, Android below 13, or not Android). The asked flag is
 * stored even when the user denies, so a denial is also respected forever.
 */
export async function askNotificationPermissionOnce(
  deps: NotificationPermissionDeps,
): Promise<NotificationPermissionResult> {
  const alreadyAsked = await deps.getAsked();
  if (!shouldAskNotificationPermission(deps.os, deps.apiLevel, alreadyAsked)) {
    return "skipped";
  }
  let result: NotificationPermissionResult = "denied";
  try {
    const answer = await deps.request();
    result =
      answer === "granted" || answer === "never_ask_again"
        ? answer
        : "denied";
  } catch {
    result = "denied";
  }
  await deps.setAsked();
  return result;
}

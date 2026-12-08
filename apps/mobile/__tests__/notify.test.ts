// Notification permission prompt — tested in plain node (notify.ts has no
// React Native imports). Run with: npm test

import test from "node:test";
import assert from "node:assert/strict";
import {
  askNotificationPermissionOnce,
  shouldAskNotificationPermission,
  type NotificationPermissionDeps,
} from "../src/notify.ts";

test("prompt only on Android 13+ and only when never asked before", () => {
  assert.equal(shouldAskNotificationPermission("android", 33, false), true);
  assert.equal(shouldAskNotificationPermission("android", 34, false), true);
  assert.equal(shouldAskNotificationPermission("android", 35, false), true);
  // Below Android 13 the permission is granted by default — no prompt.
  assert.equal(shouldAskNotificationPermission("android", 32, false), false);
  assert.equal(shouldAskNotificationPermission("android", 30, false), false);
  // Already asked once — never ask again, whatever the previous answer was.
  assert.equal(shouldAskNotificationPermission("android", 33, true), false);
  assert.equal(shouldAskNotificationPermission("android", 34, true), false);
  // Other platforms never go through this path.
  assert.equal(shouldAskNotificationPermission("ios", 17, false), false);
  assert.equal(shouldAskNotificationPermission("web", 0, false), false);
});

function fakeDeps(
  overrides: Partial<NotificationPermissionDeps> & { asked?: boolean } = {},
): { deps: NotificationPermissionDeps; calls: { requested: number; stored: boolean } } {
  const calls = { requested: 0, stored: false };
  let asked = overrides.asked ?? false;
  const deps: NotificationPermissionDeps = {
    os: overrides.os ?? "android",
    apiLevel: overrides.apiLevel ?? 33,
    getAsked: overrides.getAsked ?? (async () => asked),
    setAsked:
      overrides.setAsked ??
      (async () => {
        asked = true;
        calls.stored = true;
      }),
    request:
      overrides.request ??
      (async () => {
        calls.requested += 1;
        return "granted";
      }),
  };
  return { deps, calls };
}

test("permission is asked exactly once across launches", async () => {
  const { deps, calls } = fakeDeps();
  // First launch: the dialog is shown and the answer stored.
  assert.equal(await askNotificationPermissionOnce(deps), "granted");
  assert.equal(calls.requested, 1);
  assert.equal(calls.stored, true);
  // Second launch: already asked, so no dialog and no extra work.
  assert.equal(await askNotificationPermissionOnce(deps), "skipped");
  assert.equal(calls.requested, 1);
});

test("a denial is also stored, so the user is never nagged again", async () => {
  const { deps, calls } = fakeDeps({
    request: async () => {
      calls.requested += 1;
      return "denied";
    },
  });
  assert.equal(await askNotificationPermissionOnce(deps), "denied");
  assert.equal(calls.stored, true);
  assert.equal(await askNotificationPermissionOnce(deps), "skipped");
  assert.equal(calls.requested, 1);
});

test("never_ask_again is reported as-is and still asked only once", async () => {
  const { deps, calls } = fakeDeps({
    request: async () => {
      calls.requested += 1;
      return "never_ask_again";
    },
  });
  assert.equal(await askNotificationPermissionOnce(deps), "never_ask_again");
  assert.equal(await askNotificationPermissionOnce(deps), "skipped");
  assert.equal(calls.requested, 1);
});

test("old Android and iOS never show the dialog", async () => {
  const old = fakeDeps({ apiLevel: 32 });
  assert.equal(await askNotificationPermissionOnce(old.deps), "skipped");
  assert.equal(old.calls.requested, 0);
  assert.equal(old.calls.stored, false);

  const ios = fakeDeps({ os: "ios", apiLevel: 17 });
  assert.equal(await askNotificationPermissionOnce(ios.deps), "skipped");
  assert.equal(ios.calls.requested, 0);
});

test("a failed request still counts as asked, so it cannot loop", async () => {
  const { deps, calls } = fakeDeps({
    request: async () => {
      calls.requested += 1;
      throw new Error("dialog unavailable");
    },
  });
  assert.equal(await askNotificationPermissionOnce(deps), "denied");
  assert.equal(calls.stored, true);
  assert.equal(await askNotificationPermissionOnce(deps), "skipped");
  assert.equal(calls.requested, 1);
});

// Watering chime — the same three soft notes the web app synthesises
// (523 / 659 / 784 Hz), pre-rendered as a bundled wav and played with
// expo-audio. A short haptic tick accompanies it so the feedback works
// even when the device is muted.

import { createAudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";

const waterSound = require("../assets/sounds/water.wav");

let player: ReturnType<typeof createAudioPlayer> | null = null;

function getPlayer() {
  if (!player) player = createAudioPlayer(waterSound);
  return player;
}

export async function playWaterChime(soundOn: boolean): Promise<void> {
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {
    // Haptics are best-effort on every device.
  }
  if (!soundOn) return;
  try {
    const p = getPlayer();
    p.seekTo(0);
    p.play();
  } catch {
    // Sound is best-effort; a failed play must never break ticking.
  }
}

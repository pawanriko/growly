// Persistence — AsyncStorage keys mirror the web app's localStorage keys
// exactly, so the data shape stays identical across web and mobile.

import AsyncStorage from "@react-native-async-storage/async-storage";
import { KEY, parseStoredData, seed, type Data } from "./model";
import type { ThemeChoice } from "./themes";

export const SOUND_KEY = "growly-sound";
export const PROFILE_NAME_KEY = "growly-profile-name";
export const PROFILE_AVATAR_KEY = "growly-profile-avatar";
export const PROFILE_THEME_KEY = "growly-profile-theme";
export const PROFILE_ROLE_KEY = "growly-profile-role";
export const ONBOARDING_KEY = "growly-onboarding-completed";
export const ROLE_TASK_SETS_KEY = "growly-role-task-sets";
export const AUTH_TOKEN_KEY = "growly-auth-token";

export const avatars = [
  { id: "sprout", label: "Sprout", icon: "🌱" },
  { id: "flower", label: "Flower", icon: "🌼" },
  { id: "fox", label: "Fox", icon: "🦊" },
  { id: "cat", label: "Cat", icon: "🐱" },
  { id: "frog", label: "Frog", icon: "🐸" },
  { id: "bird", label: "Bird", icon: "🐦" },
] as const;

export type Profile = {
  name: string;
  avatar: string;
  theme: ThemeChoice;
  role: string;
  onboardingCompleted: boolean;
  appliedRoles: string[];
  sound: boolean;
};

export const defaultProfile: Profile = {
  name: "Gardener",
  avatar: "sprout",
  theme: "light",
  role: "",
  onboardingCompleted: false,
  appliedRoles: [],
  sound: false,
};

function isThemeChoice(v: string | null): v is ThemeChoice {
  return v === "light" || v === "dark" || v === "dawn" || v === "mist";
}

export async function loadStored(): Promise<{ data: Data; profile: Profile }> {
  try {
    const [raw, name, avatar, theme, role, onboarded, applied, sound] =
      await AsyncStorage.multiGet([
      KEY,
      PROFILE_NAME_KEY,
      PROFILE_AVATAR_KEY,
      PROFILE_THEME_KEY,
      PROFILE_ROLE_KEY,
      ONBOARDING_KEY,
      ROLE_TASK_SETS_KEY,
      SOUND_KEY,
      ]);
    const data = parseStoredData(raw[1]);
    let appliedRoles: string[] = [];
    try {
      const parsed = JSON.parse(applied[1] ?? "[]");
      if (Array.isArray(parsed)) {
        appliedRoles = parsed.filter((x) => typeof x === "string");
      }
    } catch {
      appliedRoles = [];
    }
    return {
      data,
      profile: {
        name: name[1] || defaultProfile.name,
        avatar: avatar[1] || defaultProfile.avatar,
        theme: isThemeChoice(theme[1]) ? theme[1] : data.theme,
        role: role[1] || "",
        onboardingCompleted: onboarded[1] === "true",
        appliedRoles,
        sound: sound[1] === "on",
      },
    };
  } catch {
    // A storage read failure must not make an upgraded app unlaunchable.
    return { data: seed(), profile: defaultProfile };
  }
}

export async function saveData(data: Data): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(data));
}

export async function saveProfile(profile: Profile): Promise<void> {
  await AsyncStorage.multiSet([
    [PROFILE_NAME_KEY, profile.name],
    [PROFILE_AVATAR_KEY, profile.avatar],
    [PROFILE_THEME_KEY, profile.theme],
    [PROFILE_ROLE_KEY, profile.role],
    [ONBOARDING_KEY, profile.onboardingCompleted ? "true" : "false"],
    [ROLE_TASK_SETS_KEY, JSON.stringify(profile.appliedRoles)],
    [SOUND_KEY, profile.sound ? "on" : "off"],
  ]);
}

export async function resetDemoData(): Promise<Data> {
  const fresh = seed();
  await saveData(fresh);
  return fresh;
}

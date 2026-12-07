// Optional sync with the Growly Django backend.
// Offline-first: every function is a no-op when EXPO_PUBLIC_API_URL is not
// set or the server is unreachable. Local AsyncStorage data always wins
// on failure — sync never deletes or corrupts local habits.
//
// Backend contract (Django, token auth):
//   POST /api/auth/register/  {username, email, password} -> {token, ...}
//   POST /api/auth/login/     {username, password} -> {token, ...}
//   GET  /api/profile/        -> {name, avatar, theme, role}
//   PATCH /api/profile/       {name?, avatar?, theme?, role?}
//   GET  /api/habits/         -> [{id, name, plant, created_at, completions[]}]
//   POST /api/habits/         {name, plant, reminder?} -> habit
//   PATCH /api/habits/{id}/   {name?, plant?, reminder?}
//   DELETE /api/habits/{id}/
//   POST /api/habits/{id}/toggle/ {date} -> {completions[]}
//   GET  /api/stats/          -> {current_streak, best_streak, monthly_rate,
//                                 fully_grown, weekly: [{date, done, total}]}

import AsyncStorage from "@react-native-async-storage/async-storage";
import { AUTH_TOKEN_KEY } from "./storage";
import type { Habit } from "./model";

const BASE = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/$/, "");

export function apiConfigured(): boolean {
  return BASE.length > 0;
}

export function apiBase(): string {
  return BASE;
}

async function authHeaders(): Promise<Record<string, string>> {
  const token = await AsyncStorage.getItem(AUTH_TOKEN_KEY);
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Token ${token}`;
  return headers;
}

async function call<T>(path: string, init?: RequestInit): Promise<T | null> {
  if (!BASE) return null;
  try {
    const res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { ...(await authHeaders()), ...(init?.headers ?? {}) },
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export type ApiHabit = {
  id: string;
  name: string;
  plant: string;
  created_at: string;
  reminder?: string;
  completions: string[];
};

export async function login(username: string, password: string): Promise<boolean> {
  if (!BASE) return false;
  try {
    const res = await fetch(`${BASE}/api/auth/login/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    if (!res.ok) return false;
    const body = (await res.json()) as { token?: string };
    if (!body.token) return false;
    await AsyncStorage.setItem(AUTH_TOKEN_KEY, body.token);
    return true;
  } catch {
    return false;
  }
}

export async function register(
  username: string,
  email: string,
  password: string,
): Promise<boolean> {
  if (!BASE) return false;
  try {
    const res = await fetch(`${BASE}/api/auth/register/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, email, password }),
    });
    if (!res.ok) return false;
    const body = (await res.json()) as { token?: string };
    if (!body.token) return false;
    await AsyncStorage.setItem(AUTH_TOKEN_KEY, body.token);
    return true;
  } catch {
    return false;
  }
}

export async function logout(): Promise<void> {
  await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
}

export async function fetchRemoteHabits(): Promise<Habit[] | null> {
  const list = await call<ApiHabit[]>("/api/habits/");
  if (!list) return null;
  return list
    .filter((h) => h && typeof h.name === "string")
    .map((h) => ({
      id: String(h.id),
      name: h.name,
      plantId: h.plant as Habit["plantId"],
      createdAt: h.created_at,
      completions: Array.isArray(h.completions) ? h.completions : [],
      reminder: h.reminder,
    }));
}

export async function pushHabit(habit: Habit): Promise<void> {
  await call("/api/habits/", {
    method: "POST",
    body: JSON.stringify({
      name: habit.name,
      plant: habit.plantId,
      reminder: habit.reminder ?? "",
      created_at: habit.createdAt,
    }),
  });
}

export async function pushToggle(habitId: string, date: string): Promise<void> {
  await call(`/api/habits/${habitId}/toggle/`, {
    method: "POST",
    body: JSON.stringify({ date }),
  });
}

export async function pushProfile(profile: {
  name: string;
  avatar: string;
  theme: string;
  role: string;
}): Promise<void> {
  await call("/api/profile/", { method: "PATCH", body: JSON.stringify(profile) });
}

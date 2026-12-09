// Growly — main app. Mirrors the web app's App.tsx flow:
// loading (~2s) -> onboarding (first time only) -> Home (Today / Months /
// Stats) behind one floating glossy pill header. Offline-first AsyncStorage;
// optional sync to the Django backend when EXPO_PUBLIC_API_URL is set.

import React, { useEffect, useRef, useState } from "react";
import {
  Image,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import {
  appToday,
  count,
  daysInMonth,
  growth,
  monthlyRate,
  parseDay,
  plants,
  seed,
  streak,
  bestStreak,
  type Data,
  type Habit,
  type PlantId,
} from "./model";
import { addRoleTasks, roleTasks, roles } from "./roleTasks";
import { palettes, themes, nextTheme, isNightTheme, type ThemeChoice } from "./themes";
import { monthName, plural, seasonFor, seasonImage } from "./helpers";
import {
  avatars,
  defaultProfile,
  loadStored,
  resetDemoData,
  saveData,
  saveProfile,
  type Profile,
} from "./storage";
import {
  apiConfigured,
  fetchRemoteHabits,
  login,
  logout,
  pushHabit,
  pushProfile,
  pushToggle,
  register,
} from "./api";
import { playWaterChime } from "./sound";
import { Garden } from "./components/Garden";
import { StageSprite } from "./components/Sprite";
import { HabitDialog } from "./components/HabitDialog";
import { LoadingScreen, Onboarding } from "./components/Startup";
import { StatsSummary, WeeklyBars } from "./components/StatsView";

const logoImg = require("../assets/growly-logo.webp");

type Page = "today" | "months" | "stats";

export default function App() {
  const [loaded, setLoaded] = useState(false);
  const [startup, setStartup] = useState<"loading" | "onboarding" | "home">("loading");
  const [data, setData] = useState<Data>(() => seed());
  const [profile, setProfile] = useState<Profile>(defaultProfile);
  const [today, setToday] = useState(appToday);
  const [page, setPage] = useState<Page>("today");
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const [year, setYear] = useState(() => Number(appToday().slice(0, 4)));
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [watering, setWatering] = useState<string | undefined>(undefined);
  const [toast, setToast] = useState("");
  const [profileOpen, setProfileOpen] = useState(false);
  const [roleOffer, setRoleOffer] = useState("");
  const [onboardName, setOnboardName] = useState("");
  const [resetConfirm, setResetConfirm] = useState(false);
  const [syncNote, setSyncNote] = useState("");
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authUser, setAuthUser] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPass, setAuthPass] = useState("");
  const [authError, setAuthError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const waterTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notified = useRef(new Set<string>());
  // Hooks must run in the same order on loading, onboarding and home renders.
  // Keep dimensions above all conditional startup returns.
  const { width: screenWidth } = useWindowDimensions();
  const topInset = Platform.OS === "android" ? StatusBar.currentHeight ?? 24 : 44;
  const monthColumns = 2;
  const monthCardWidth =
    (screenWidth - 32 - (monthColumns - 1) * 10) / monthColumns;

  const palette = palettes[profile.theme];
  const month = today.slice(0, 7);
  const currentMonthIndex = Number(month.slice(5, 7)) - 1;
  const visibleMonths = Array.from({ length: 12 }, (_, offset) => {
    const date = new Date(year, currentMonthIndex + offset, 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  });
  const monthWindowLabel = `${monthName(visibleMonths[0])} ${visibleMonths[0].slice(
    0,
    4,
  )} – ${monthName(visibleMonths[11])} ${visibleMonths[11].slice(0, 4)}`;
  const habits = data.habits;
  const currentHabits = habits.filter((h) => h.createdAt.slice(0, 7) <= month);
  const allDates = habits.flatMap((h) => h.completions);
  const currentStreak = streak(allDates, today);
  const best = bestStreak(allDates);
  const done = currentHabits.filter((h) => h.completions.includes(today)).length;
  const complete = done === currentHabits.length && done > 0;
  const monthly = monthlyRate(currentHabits, month);
  const fully = habits.reduce(
    (n, h) =>
      n +
      [...new Set(h.completions.map((d) => d.slice(0, 7)))].filter(
        (m) => count(h, m) === daysInMonth(m),
      ).length,
    0,
  );

  // ---- load persisted state -------------------------------------------------
  useEffect(() => {
    (async () => {
      const stored = await loadStored();
      setData(stored.data);
      setProfile(stored.profile);
      setOnboardName(stored.profile.name === "Gardener" ? "" : stored.profile.name);
      setLoaded(true);
    })();
  }, []);

  // ---- loading screen: min ~2s, then onboarding or home -------------------
  useEffect(() => {
    if (!loaded) return;
    const timer = setTimeout(
      () => setStartup(profile.onboardingCompleted ? "home" : "onboarding"),
      2000,
    );
    return () => clearTimeout(timer);
  }, [loaded, profile.onboardingCompleted]);

  // ---- persist on change ----------------------------------------------------
  useEffect(() => {
    if (!loaded) return;
    saveData(data).catch(() => undefined);
  }, [data, loaded]);
  useEffect(() => {
    if (!loaded) return;
    saveProfile(profile).catch(() => undefined);
  }, [profile, loaded]);

  // ---- toast auto-dismiss ----------------------------------------------------
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 4000);
    return () => clearTimeout(id);
  }, [toast]);

  // ---- reminder check (every 15s, like the web app) --------------------------
  useEffect(() => {
    const check = () => {
      const day = appToday();
      setToday(day);
      const time = new Date().toTimeString().slice(0, 5);
      habits.forEach((h) => {
        const key = h.id + day;
        if (h.reminder === time && !h.completions.includes(day) && !notified.current.has(key)) {
          notified.current.add(key);
          setToast(`Time for ${h.name.toLowerCase()}. Your plant is waiting.`);
        }
      });
    };
    check();
    const id = setInterval(check, 15000);
    return () => clearInterval(id);
  }, [habits]);

  // ---- optional backend sync (offline-first, never destructive) --------------
  useEffect(() => {
    if (!loaded || !apiConfigured()) return;
    (async () => {
      const remote = await fetchRemoteHabits();
      if (remote && remote.length > 0) {
        setData((d) => {
          const localIds = new Set(d.habits.map((h) => h.id));
          const merged = [...d.habits, ...remote.filter((h) => !localIds.has(h.id))];
          return { ...d, habits: merged };
        });
        setSyncNote("Synced with your Growly account.");
        setSignedIn(true);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  // ---- actions ---------------------------------------------------------------
  function chooseTheme(next: ThemeChoice) {
    setProfile((p) => ({ ...p, theme: next }));
    if (next === "light" || next === "dark") {
      setData((d) => ({ ...d, theme: next }));
    }
  }

  function tick(h: Habit) {
    const checked = h.completions.includes(today);
    setData((d) => ({
      ...d,
      habits: d.habits.map((item) =>
        item.id === h.id
          ? {
              ...item,
              completions: checked
                ? item.completions.filter((v) => v !== today)
                : [...item.completions, today],
            }
          : item,
      ),
    }));
    if (!checked) {
      setWatering(h.id);
      if (waterTimer.current) clearTimeout(waterTimer.current);
      waterTimer.current = setTimeout(() => setWatering(undefined), 2300);
      setToast(`A little water, a little growth. ${h.name} is done.`);
      void playWaterChime(profile.sound);
      void pushToggle(h.id, today);
    } else {
      setToast("Today’s check-in undone.");
      void pushToggle(h.id, today);
    }
  }

  function applyRole(roleToAdd: string) {
    if (!roleTasks[roleToAdd] || profile.appliedRoles.includes(roleToAdd)) return;
    setData((d) => ({ ...d, habits: addRoleTasks(d.habits, roleToAdd, today) }));
    setProfile((p) => ({ ...p, appliedRoles: [...p.appliedRoles, roleToAdd] }));
  }

  function finishOnboarding() {
    const clean = onboardName.trim();
    const nextProfile: Profile = {
      ...profile,
      name: clean || "Gardener",
      onboardingCompleted: true,
    };
    setProfile(nextProfile);
    if (nextProfile.role) {
      setData((d) => ({ ...d, habits: addRoleTasks(d.habits, nextProfile.role, today) }));
      setProfile((p) => ({ ...p, appliedRoles: [...p.appliedRoles, nextProfile.role] }));
    }
    void pushProfile({
      name: nextProfile.name,
      avatar: nextProfile.avatar,
      theme: nextProfile.theme,
      role: nextProfile.role,
    });
    setStartup("home");
  }

  function saveHabit(name: string, plantId: PlantId, reminder: string) {
    if (editing) {
      setData((d) => ({
        ...d,
        habits: d.habits.map((h) =>
          h.id === editing.id ? { ...h, name, plantId, reminder } : h,
        ),
      }));
      setToast("Your habit has been updated.");
    } else {
      const habit: Habit = {
        id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
        name,
        plantId,
        reminder,
        createdAt: today + "T12:00:00",
        completions: [],
      };
      setData((d) => ({ ...d, habits: [...d.habits, habit] }));
      setToast("A new beginning. Your seed is planted.");
      void pushHabit(habit);
    }
    setModal(false);
    setEditing(null);
  }

  function deleteHabit(h: Habit) {
    setData((d) => ({ ...d, habits: d.habits.filter((x) => x.id !== h.id) }));
    setModal(false);
    setEditing(null);
    setToast(`${h.name} removed from your garden.`);
  }

  function navigate(p: Page) {
    setPage(p);
    setSelectedMonth(null);
  }

  // ---- profile draft state (local to the sheet) ------------------------------
  const [draft, setDraft] = useState<Profile>(profile);
  const [draftError, setDraftError] = useState("");
  function openProfile() {
    setDraft(profile);
    setDraftError("");
    setProfileOpen(true);
  }
  function saveProfileDraft() {
    const clean = draft.name.trim();
    if (!clean) {
      setDraftError("Please enter your name.");
      return;
    }
    const next = { ...draft, name: clean };
    const roleChanged = next.role !== profile.role;
    setProfile(next);
    chooseTheme(next.theme);
    setProfileOpen(false);
    void pushProfile({ name: next.name, avatar: next.avatar, theme: next.theme, role: next.role });
    if (roleChanged && roleTasks[next.role] && !profile.appliedRoles.includes(next.role)) {
      setRoleOffer(next.role);
    } else {
      setToast("Profile saved");
    }
  }

  async function submitAuth() {
    if (!authUser.trim() || !authPass) {
      setAuthError("Enter your username and password.");
      return;
    }
    if (authMode === "register" && !authEmail.includes("@")) {
      setAuthError("Enter a valid email address.");
      return;
    }
    setAuthBusy(true);
    setAuthError("");
    const ok =
      authMode === "login"
        ? await login(authUser.trim(), authPass)
        : await register(authUser.trim(), authEmail.trim(), authPass);
    setAuthBusy(false);
    if (ok) {
      setSignedIn(true);
      setAuthOpen(false);
      setAuthPass("");
      setToast(authMode === "login" ? "Signed in — syncing your garden." : "Account created — welcome to Growly.");
      const remote = await fetchRemoteHabits();
      if (remote && remote.length > 0) {
        setData((d) => {
          const localIds = new Set(d.habits.map((h) => h.id));
          return { ...d, habits: [...d.habits, ...remote.filter((h) => !localIds.has(h.id))] };
        });
      }
    } else {
      setAuthError(
        authMode === "login"
          ? "Couldn’t sign in. Check your details and try again."
          : "Couldn’t create the account. That username may be taken.",
      );
    }
  }

  // ---- render: startup -------------------------------------------------------
  if (startup === "loading") {
    return (
      <View style={{ flex: 1, backgroundColor: palette.bg }}>
        <ExpoStatusBar style={isNightTheme(profile.theme) ? "light" : "dark"} />
        <LoadingScreen palette={palette} />
      </View>
    );
  }
  if (startup === "onboarding") {
    return (
      <View style={{ flex: 1, backgroundColor: palette.bg }}>
        <ExpoStatusBar style={isNightTheme(profile.theme) ? "light" : "dark"} />
        <Onboarding
          palette={palette}
          name={onboardName}
          avatar={profile.avatar}
          theme={profile.theme}
          role={profile.role}
          onName={setOnboardName}
          onAvatar={(a) => setProfile((p) => ({ ...p, avatar: a }))}
          onTheme={chooseTheme}
          onRole={(r) => setProfile((p) => ({ ...p, role: r }))}
          onFinish={finishOnboarding}
        />
      </View>
    );
  }

  const avatarIcon = avatars.find((a) => a.id === profile.avatar)?.icon ?? "🌱";
  const dateLabel = parseDay(today).toLocaleDateString("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  // The pill header holds a lot (logo, 3 tabs, date, theme, avatar).
  // On narrow phones the full row overflows and the theme toggle is clipped
  // off the right edge, so the header sheds weight by width: short date,
  // then no date, then logo only — the icons are always fully visible.
  const showWordmark = screenWidth >= 390;
  const showDate = screenWidth >= 500;
  const shortDate = parseDay(today).toLocaleDateString("en", {
    day: "numeric",
    month: "short",
  });

  return (
    <View
      style={[
        styles.shell,
        { backgroundColor: palette.bg, paddingTop: topInset + 8 },
      ]}
    >
      <ExpoStatusBar style={isNightTheme(profile.theme) ? "light" : "dark"} />

      {/* Floating glossy pill header — logo, Today, Months, Stats, date,
          theme toggle, profile. No sidebar, no bell: notifications are
          offered once at startup instead, and the watering-sound switch
          lives in Profile. Liquid Glass try: translucent fills, light rim,
          bright top edge, glossy sheen on the pill and its buttons. */}
      <View style={[styles.header, { backgroundColor: palette.headerBg, borderColor: palette.border, borderTopColor: palette.glassTop, shadowColor: palette.shadow }]}>
        <View pointerEvents="none" style={[styles.headerSheen, { backgroundColor: palette.glassSheen }]} />
        <TouchableOpacity onPress={() => navigate("today")} accessibilityLabel="Growly home" style={styles.brand}>
          <Image source={logoImg} style={styles.logo} />
          {showWordmark && (
            <Text style={[styles.brandText, { color: palette.text }]}>Growly</Text>
          )}
        </TouchableOpacity>
        <View style={styles.nav}>
          {(
            [
              { id: "today", label: "Today" },
              { id: "months", label: "Months" },
              { id: "stats", label: "Stats" },
            ] as const
          ).map((item) => (
            <TouchableOpacity
              key={item.id}
              onPress={() => navigate(item.id)}
              accessibilityState={{ selected: page === item.id }}
              style={[
                styles.navButton,
                styles.glassButton,
                { backgroundColor: palette.glassBg, borderColor: palette.glassBorder, borderTopColor: palette.glassTop },
                page === item.id && { backgroundColor: palette.goldenSoft },
              ]}
            >
              <Text
                style={[
                  styles.navLabel,
                  { color: page === item.id ? palette.deepGreen : palette.textMuted },
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        <View style={styles.headerActions}>
          {showDate && (
            <Text style={[styles.headerDate, { color: palette.textMuted }]}>
              {screenWidth >= 430 ? dateLabel : shortDate}
            </Text>
          )}
          <TouchableOpacity
            onPress={() => chooseTheme(nextTheme(profile.theme))}
            accessibilityLabel={`Current theme ${themes.find((t) => t.id === profile.theme)?.label}. Switch theme.`}
            style={[styles.iconButton, styles.glassButton, styles.glassCircle, { backgroundColor: palette.glassBg, borderColor: palette.glassBorder, borderTopColor: palette.glassTop }]}
          >
            <Text style={styles.iconText}>{isNightTheme(profile.theme) ? "🌙" : "☀️"}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={openProfile}
            accessibilityLabel={`Open profile for ${profile.name}`}
            style={[styles.avatarButton, styles.glassButton, { backgroundColor: palette.glassBg, borderColor: palette.glassBorder, borderTopColor: palette.glassTop }]}
          >
            <Text style={styles.avatarText}>{avatarIcon}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.main}
        contentContainerStyle={styles.mainContent}
        showsVerticalScrollIndicator={false}
      >
        {page === "today" && (
          <>
            <View style={styles.heading}>
              <Text style={[styles.eyebrow, { color: palette.bluishGreen }]}>A FRESH DAY TO FLOURISH</Text>
              <Text style={[styles.h1, { color: palette.text }]}>Good things take growing.</Text>
              <Text style={[styles.lede, { color: palette.textMuted }]}>
                A little intention. A little consistency. A garden that’s yours.
              </Text>
              <View style={[styles.streakPill, { backgroundColor: palette.card, borderColor: palette.border }]}>
                <Text style={{ fontSize: 16 }}>🔥</Text>
                <Text style={[styles.streakText, { color: palette.text }]}>
                  {currentStreak} {currentStreak === 1 ? "day" : "days"} streak
                </Text>
              </View>
            </View>

            <View style={[styles.gardenCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
              <Garden
                habits={currentHabits}
                month={month}
                watering={watering}
                palette={palette}
                monthLabel={monthName(month)}
                width={screenWidth - 54}
              />
              <View style={styles.gardenHeading}>
                <Text style={[styles.eyebrow, { color: palette.bluishGreen }]}>YOUR LIVING GARDEN</Text>
                <Text style={[styles.h2, { color: palette.text }]}>{monthName(month)} in bloom</Text>
                <Text style={[styles.lede, { color: palette.textMuted }]}>Every small habit plants a better tomorrow.</Text>
              </View>
            </View>

            <View style={styles.sectionHeading}>
              <Text style={[styles.h2, { color: palette.text }]}>
                Today’s little rituals{" "}
                <Text style={{ color: palette.bluishGreen }}>{currentHabits.length}</Text>
              </Text>
              <Text style={[styles.badge, { color: palette.text, backgroundColor: palette.goldenSoft }]}>
                {done} / {currentHabits.length} done
              </Text>
            </View>
            <Text style={[styles.lede, { color: palette.textMuted }]}>
              {complete
                ? "All watered. Take a moment to enjoy your garden."
                : "Show up for yourself. Your garden will follow."}
            </Text>

            {currentHabits.length === 0 ? (
              <View style={[styles.empty, { backgroundColor: palette.card, borderColor: palette.border }]}>
                <Text style={styles.emptyIcon}>🌱</Text>
                <Text style={[styles.h2, { color: palette.text }]}>A little space for possibility.</Text>
                <Text style={[styles.lede, { color: palette.textMuted }]}>Plant your first habit and watch it grow.</Text>
                <TouchableOpacity onPress={() => { setEditing(null); setModal(true); }}>
                  <Text style={{ color: palette.green, fontWeight: "700", fontSize: 16 }}>Plant a habit</Text>
                </TouchableOpacity>
              </View>
            ) : (
              currentHabits.map((h) => {
                const checked = h.completions.includes(today);
                const p = plants.find((x) => x.id === h.plantId)!;
                const g = growth(h, month);
                return (
                  <View
                    key={h.id}
                    style={[
                      styles.habitRow,
                      { backgroundColor: palette.card, borderColor: palette.border },
                      checked && { borderColor: palette.green },
                      watering === h.id && { borderColor: palette.golden },
                    ]}
                  >
                    <TouchableOpacity
                      onPress={() => tick(h)}
                      accessibilityLabel={`${checked ? "Undo" : "Complete"} ${h.name}`}
                      accessibilityState={{ checked }}
                      style={[
                        styles.checkButton,
                        { borderColor: palette.green, backgroundColor: checked ? palette.green : "transparent" },
                      ]}
                    >
                      {checked && <Text style={styles.checkMark}>✓</Text>}
                    </TouchableOpacity>
                    <View style={[styles.habitThumb, { backgroundColor: palette.surfaceMuted }]}>
                      <StageSprite id={h.plantId} growthPercent={g} size={44} />
                      {watering === h.id && <Text style={styles.rowDroplet}>💧</Text>}
                    </View>
                    <TouchableOpacity
                      style={styles.habitText}
                      onLongPress={() => {
                        setEditing(h);
                        setModal(true);
                      }}
                      delayLongPress={400}
                    >
                      <Text style={[styles.habitName, { color: palette.text }]} numberOfLines={1}>
                        {h.name}
                      </Text>
                      <Text
                        style={[styles.habitMeta, { color: palette.textMuted }]}
                        numberOfLines={1}
                      >
                        {p.name} · {streak(h.completions, today)} day streak
                        {h.reminder ? ` · ⏰ ${h.reminder}` : ""}
                      </Text>
                      <View style={[styles.growthTrack, { backgroundColor: palette.track }]}>
                        <View style={[styles.growthFill, { width: `${Math.max(g, g > 0 ? 4 : 0)}%`, backgroundColor: palette.green }]} />
                      </View>
                      <Text style={[styles.growthLabel, { color: palette.textMuted }]}>
                        {g.toFixed(1)}% grown this month
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {
                        setEditing(h);
                        setModal(true);
                      }}
                      accessibilityLabel={`Edit ${h.name}`}
                      style={styles.moreButton}
                    >
                      <Text style={[styles.moreText, { color: palette.textMuted }]}>•••</Text>
                    </TouchableOpacity>
                  </View>
                );
              })
            )}

            <View style={styles.homeStats}>
              <View style={styles.sectionHeading}>
                <Text style={[styles.h2, { color: palette.text }]}>Look how far you’re growing</Text>
                <TouchableOpacity onPress={() => navigate("stats")}>
                  <Text style={{ color: palette.green, fontWeight: "700" }}>View all stats</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.summaryRow}>
                <View style={[styles.summaryCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                  <Text style={[styles.summaryLabel, { color: palette.textMuted }]}>🔥 Current streak</Text>
                  <Text style={[styles.summaryValue, { color: palette.text }]}>
                    {currentStreak} <Text style={styles.summaryUnit}>days</Text>
                  </Text>
                </View>
                <View style={[styles.summaryCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                  <Text style={[styles.summaryLabel, { color: palette.textMuted }]}>💧 Today</Text>
                  <Text style={[styles.summaryValue, { color: palette.text }]}>
                    {currentHabits.length ? Math.round((done / currentHabits.length) * 100) : 0}
                    <Text style={styles.summaryUnit}>%</Text>
                  </Text>
                </View>
              </View>
              <View style={[styles.summaryCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
                <Text style={[styles.summaryLabel, { color: palette.textMuted }]}>Your week, in little wins</Text>
                <WeeklyBars habits={habits} today={today} palette={palette} />
              </View>
            </View>
          </>
        )}

        {page === "months" && !selectedMonth && (
          <>
            <View style={styles.heading}>
              <Text style={[styles.eyebrow, { color: palette.bluishGreen }]}>YOUR SEASONS OF GROWTH</Text>
              <Text style={[styles.h1, { color: palette.text }]}>A year of little beginnings.</Text>
              <Text style={[styles.lede, { color: palette.textMuted }]}>
                Every month, a new garden. Every habit, a lasting story.
              </Text>
              <View style={styles.yearControl}>
                <TouchableOpacity onPress={() => setYear((y) => y - 1)} style={[styles.yearButton, { borderColor: palette.border }]}>
                  <Text style={{ color: palette.text, fontSize: 18 }}>‹</Text>
                </TouchableOpacity>
                <Text style={[styles.yearLabel, { color: palette.text }]}>
                  {monthWindowLabel}
                </Text>
                <TouchableOpacity onPress={() => setYear((y) => y + 1)} style={[styles.yearButton, { borderColor: palette.border }]}>
                  <Text style={{ color: palette.text, fontSize: 18 }}>›</Text>
                </TouchableOpacity>
              </View>
            </View>
            <View style={styles.monthGrid}>
              {visibleMonths.map((m) => {
                const i = Number(m.slice(5, 7)) - 1;
                const active = habits.filter((h) => h.createdAt.slice(0, 7) <= m && count(h, m) > 0);
                const hs = m === month ? habits.filter((h) => h.createdAt.slice(0, 7) <= m) : active;
                const total = active.reduce((n, h) => n + count(h, m), 0);
                const season = seasonFor(i + 1);
                return (
                  <TouchableOpacity
                    key={m}
                    onPress={() => setSelectedMonth(m)}
                    style={[
                      styles.monthCard,
                      {
                        width: monthCardWidth,
                        backgroundColor: palette.card,
                        borderColor: palette.border,
                      },
                      m === month && { borderColor: palette.golden, borderWidth: 2 },
                    ]}
                  >
                    <Image source={seasonImage(season.image)} style={styles.seasonImage} resizeMode="cover" />
                    <View style={styles.seasonTag}>
                      <Text style={styles.seasonTagText} numberOfLines={1}>
                        {season.name}{m === month ? " · Now" : ""}
                      </Text>
                    </View>
                    <View style={styles.monthCardBody}>
                      <Text
                        style={[styles.monthName, { color: palette.text }]}
                        numberOfLines={1}
                      >
                        {monthName(m)}
                      </Text>
                      <Text style={[styles.monthMeta, { color: palette.textMuted }]}>
                        {total} check-ins
                      </Text>
                      <Text style={[styles.monthMeta, { color: palette.textMuted }]}>
                        {hs.length} plants
                      </Text>
                      <Text style={[styles.monthRate, { color: palette.textMuted }]}>
                        {(total ? monthlyRate(active, m) : 0).toFixed(1)}% complete
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </>
        )}

        {page === "months" && selectedMonth && (
          <>
            <TouchableOpacity onPress={() => setSelectedMonth(null)} style={styles.backButton}>
              <Text style={{ color: palette.green, fontWeight: "700", fontSize: 16 }}>‹ All months</Text>
            </TouchableOpacity>
            <View style={styles.heading}>
              <Text style={[styles.eyebrow, { color: palette.bluishGreen }]}>YOUR GARDEN JOURNAL</Text>
              <Text style={[styles.h1, { color: palette.text }]}>
                {monthName(selectedMonth)} {selectedMonth.slice(0, 4)}.
              </Text>
              <Text style={[styles.lede, { color: palette.textMuted }]}>A snapshot of the care you put into yourself.</Text>
              <View style={[styles.streakPill, { backgroundColor: palette.card, borderColor: palette.border }]}>
                <Text style={[styles.streakText, { color: palette.text }]}>
                  {monthlyRate(
                    habits.filter(
                      (h) =>
                        h.createdAt.slice(0, 7) <= selectedMonth &&
                        (selectedMonth === month || count(h, selectedMonth) > 0),
                    ),
                    selectedMonth,
                  ).toFixed(1)}
                  % grown
                </Text>
              </View>
            </View>
            <Garden
              habits={habits.filter(
                (h) =>
                  h.createdAt.slice(0, 7) <= selectedMonth &&
                  (selectedMonth === month || count(h, selectedMonth) > 0),
              )}
              month={selectedMonth}
              watering={watering}
              palette={palette}
              monthLabel={`${monthName(selectedMonth)} ${selectedMonth.slice(0, 4)}`}
              width={screenWidth - 32}
            />
            <Text style={[styles.h2, { color: palette.text, marginTop: 18 }]}>This month’s habits</Text>
            <Text style={[styles.lede, { color: palette.textMuted }]}>
              {selectedMonth < month
                ? "A finished month"
                : selectedMonth > month
                  ? "Not started yet"
                  : `${plural(daysInMonth(selectedMonth) - Number(today.slice(8, 10)) + 1, "day")} left to grow`}
            </Text>
            {habits
              .filter(
                (h) =>
                  h.createdAt.slice(0, 7) <= selectedMonth &&
                  (selectedMonth === month || count(h, selectedMonth) > 0),
              )
              .map((h) => (
                <View key={h.id} style={[styles.habitRow, { backgroundColor: palette.card, borderColor: palette.border }]}>
                  <View style={[styles.habitThumb, { backgroundColor: palette.surfaceMuted }]}>
                    <StageSprite
                      id={h.plantId}
                      growthPercent={growth(h, selectedMonth)}
                      size={44}
                    />
                  </View>
                  <View style={styles.habitText}>
                    <Text style={[styles.habitName, { color: palette.text }]}>{h.name}</Text>
                    <Text style={[styles.habitMeta, { color: palette.textMuted }]}>
                      {plural(count(h, selectedMonth), "day")} watered · {growth(h, selectedMonth).toFixed(1)}% grown
                    </Text>
                  </View>
                </View>
              ))}
            {habits.filter(
              (h) =>
                h.createdAt.slice(0, 7) <= selectedMonth &&
                (selectedMonth === month || count(h, selectedMonth) > 0),
            ).length === 0 && (
              <Text style={[styles.lede, { color: palette.textMuted }]}>
                No habits were planted in this month yet — the season still shows above.
              </Text>
            )}
          </>
        )}

        {page === "stats" && (
          <>
            <View style={styles.heading}>
              <Text style={[styles.eyebrow, { color: palette.bluishGreen }]}>YOUR GROWTH, MEASURED GENTLY</Text>
              <Text style={[styles.h1, { color: palette.text }]}>Small steps, deep roots.</Text>
              <Text style={[styles.lede, { color: palette.textMuted }]}>
                Best streak {best} {best === 1 ? "day" : "days"} · {fully} {fully === 1 ? "plant" : "plants"} fully grown · {monthly.toFixed(1)}% this month.
              </Text>
            </View>
            <StatsSummary habits={habits} today={today} palette={palette} />
            {syncNote ? <Text style={[styles.syncNote, { color: palette.textMuted }]}>{syncNote}</Text> : null}
            <TouchableOpacity
              onPress={() => {
                if (resetConfirm) {
                  void resetDemoData().then((fresh) => {
                    setData(fresh);
                    setResetConfirm(false);
                    setToast("Demo data reset — fresh garden planted.");
                  });
                } else {
                  setResetConfirm(true);
                  setTimeout(() => setResetConfirm(false), 4000);
                }
              }}
              style={[styles.resetButton, { borderColor: palette.border }]}
            >
              <Text style={{ color: palette.textMuted, fontWeight: "700" }}>
                {resetConfirm ? "Tap again to confirm reset" : "Reset demo data"}
              </Text>
            </TouchableOpacity>
            {apiConfigured() && (
              <TouchableOpacity
                onPress={() => (signedIn ? void logout().then(() => setSignedIn(false)) : setAuthOpen(true))}
                style={[styles.resetButton, { borderColor: palette.border }]}
              >
                <Text style={{ color: palette.textMuted, fontWeight: "700" }}>
                  {signedIn ? "Sign out of Growly account" : "Sign in to sync with the Growly backend"}
                </Text>
              </TouchableOpacity>
            )}
          </>
        )}
      </ScrollView>

      {/* A dedicated dock keeps Add reachable without covering habit cards. */}
      <View style={styles.fabDock} pointerEvents="box-none">
        <TouchableOpacity
          onPress={() => {
            setEditing(null);
            setModal(true);
          }}
          onLongPress={() => setToast("Add a habit")}
          accessibilityLabel="Add a habit"
          style={[
            styles.fab,
            {
              backgroundColor: palette.green,
              borderColor: palette.glassBorder,
              borderTopColor: palette.glassTop,
            },
          ]}
        >
          <View
            pointerEvents="none"
            style={[styles.fabSheen, { backgroundColor: palette.glassSheen }]}
          />
          <Text style={styles.fabText}>+</Text>
        </TouchableOpacity>
      </View>

      {toast ? (
        <View style={[styles.toast, { backgroundColor: palette.deepGreen }]}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}

      <HabitDialog
        visible={modal}
        editing={editing}
        palette={palette}
        onSave={saveHabit}
        onDelete={deleteHabit}
        onClose={() => {
          setModal(false);
          setEditing(null);
        }}
      />

      {/* Role-task offer — shown when a role is set/changed in Profile */}
      <Modal visible={roleOffer !== ""} animationType="fade" transparent onRequestClose={() => setRoleOffer("")}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.offerCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
            <Text style={[styles.h2, { color: palette.text }]}>Add daily tasks for {roleOffer}?</Text>
            <Text style={[styles.lede, { color: palette.textMuted }]}>
              {(roleTasks[roleOffer] ?? []).join(" · ")}
            </Text>
            <View style={styles.offerActions}>
              <TouchableOpacity
                onPress={() => {
                  applyRole(roleOffer);
                  setRoleOffer("");
                  setToast(`Daily tasks for ${roleOffer} added.`);
                }}
                style={[styles.primaryButton, { backgroundColor: palette.green }]}
              >
                <Text style={styles.primaryText}>Add tasks</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setRoleOffer("")} style={[styles.backButton, { borderColor: palette.border }]}>
                <Text style={{ color: palette.text }}>Not now</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Profile sheet */}
      <Modal visible={profileOpen} animationType="slide" transparent onRequestClose={() => setProfileOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.profileCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <View style={styles.headingRow}>
                <Text style={[styles.h2, { color: palette.text }]}>Profile</Text>
                <TouchableOpacity onPress={() => setProfileOpen(false)} accessibilityLabel="Close profile">
                  <Text style={[styles.close, { color: palette.textMuted }]}>✕</Text>
                </TouchableOpacity>
              </View>
              <Text style={[styles.label, { color: palette.text }]}>Name</Text>
              <TextInput
                value={draft.name}
                onChangeText={(v) => setDraft((d) => ({ ...d, name: v }))}
                maxLength={40}
                style={[styles.input, { borderColor: palette.border, color: palette.text, backgroundColor: palette.surface }]}
              />
              <Text style={[styles.label, { color: palette.text }]}>Avatar</Text>
              <View style={styles.avatarGrid}>
                {avatars.map((a) => (
                  <TouchableOpacity
                    key={a.id}
                    onPress={() => setDraft((d) => ({ ...d, avatar: a.id }))}
                    accessibilityState={{ selected: draft.avatar === a.id }}
                    style={[
                      styles.avatarCell,
                      { borderColor: palette.border, backgroundColor: palette.surface },
                      draft.avatar === a.id && { borderColor: palette.golden, borderWidth: 2 },
                    ]}
                  >
                    <Text style={styles.avatarCellIcon}>{a.icon}</Text>
                    <Text style={[styles.avatarCellLabel, { color: palette.text }]}>{a.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={[styles.label, { color: palette.text }]}>Theme</Text>
              <View style={styles.themeList}>
                {themes.map((t) => (
                  <TouchableOpacity
                    key={t.id}
                    onPress={() => setDraft((d) => ({ ...d, theme: t.id }))}
                    accessibilityState={{ selected: draft.theme === t.id }}
                    style={[
                      styles.themeRow,
                      { borderColor: palette.border, backgroundColor: palette.surface },
                      draft.theme === t.id && { borderColor: palette.golden, borderWidth: 2 },
                    ]}
                  >
                    <Text style={[styles.themeLabel, { color: palette.text }]}>{t.label}</Text>
                    {draft.theme === t.id && <Text style={{ color: palette.green }}>✓</Text>}
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={[styles.label, { color: palette.text }]}>Watering sound</Text>
              <TouchableOpacity
                onPress={() => setDraft((d) => ({ ...d, sound: !d.sound }))}
                accessibilityState={{ selected: draft.sound }}
                accessibilityLabel={draft.sound ? "Watering sound on. Tap to mute." : "Watering sound off. Tap to enable."}
                style={[
                  styles.themeRow,
                  { borderColor: palette.border, backgroundColor: palette.surface },
                ]}
              >
                <Text style={[styles.themeLabel, { color: palette.text }]}>
                  {draft.sound ? "🔔 Sound on" : "🔕 Muted"}
                </Text>
                {draft.sound && <Text style={{ color: palette.green }}>✓</Text>}
              </TouchableOpacity>
              <Text style={[styles.label, { color: palette.text }]}>What do you do?</Text>
              <View style={styles.themeList}>
                {roles.map((r) => (
                  <TouchableOpacity
                    key={r}
                    onPress={() => setDraft((d) => ({ ...d, role: r }))}
                    accessibilityState={{ selected: draft.role === r }}
                    style={[
                      styles.themeRow,
                      { borderColor: palette.border, backgroundColor: palette.surface },
                      draft.role === r && { borderColor: palette.golden, borderWidth: 2 },
                    ]}
                  >
                    <Text style={[styles.themeLabel, { color: palette.text }]}>{r}</Text>
                    {draft.role === r && <Text style={{ color: palette.green }}>✓</Text>}
                  </TouchableOpacity>
                ))}
                <TouchableOpacity
                  onPress={() => setDraft((d) => ({ ...d, role: "" }))}
                  style={[styles.themeRow, { borderColor: palette.border, backgroundColor: palette.surface }]}
                >
                  <Text style={[styles.themeLabel, { color: palette.textMuted }]}>Not set</Text>
                  {draft.role === "" && <Text style={{ color: palette.green }}>✓</Text>}
                </TouchableOpacity>
              </View>
              {draftError ? <Text style={[styles.error, { color: palette.danger }]}>{draftError}</Text> : null}
              <TouchableOpacity
                onPress={saveProfileDraft}
                style={[styles.primaryButton, { backgroundColor: palette.green, marginTop: 18 }]}
              >
                <Text style={styles.primaryText}>Save profile</Text>
              </TouchableOpacity>
              <Text style={[styles.profileMeta, { color: palette.textMuted }]}>
                {profile.name} · {currentStreak} day streak · {habits.length} {habits.length === 1 ? "habit" : "habits"}
              </Text>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Backend sign-in sheet (only when EXPO_PUBLIC_API_URL is set) */}
      <Modal visible={authOpen} animationType="slide" transparent onRequestClose={() => setAuthOpen(false)}>
        <View style={styles.modalBackdrop}>
          <View style={[styles.offerCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
            <Text style={[styles.h2, { color: palette.text }]}>
              {authMode === "login" ? "Sign in to sync" : "Create your Growly account"}
            </Text>
            <Text style={[styles.lede, { color: palette.textMuted }]}>
              Sync keeps your garden safe across devices. The app works fully offline without it.
            </Text>
            <Text style={[styles.label, { color: palette.text }]}>Username</Text>
            <TextInput
              value={authUser}
              onChangeText={setAuthUser}
              autoCapitalize="none"
              style={[styles.input, { borderColor: palette.border, color: palette.text, backgroundColor: palette.surface }]}
            />
            {authMode === "register" && (
              <>
                <Text style={[styles.label, { color: palette.text }]}>Email</Text>
                <TextInput
                  value={authEmail}
                  onChangeText={setAuthEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  style={[styles.input, { borderColor: palette.border, color: palette.text, backgroundColor: palette.surface }]}
                />
              </>
            )}
            <Text style={[styles.label, { color: palette.text }]}>Password</Text>
            <TextInput
              value={authPass}
              onChangeText={setAuthPass}
              secureTextEntry
              style={[styles.input, { borderColor: palette.border, color: palette.text, backgroundColor: palette.surface }]}
            />
            {authError ? <Text style={[styles.error, { color: palette.danger }]}>{authError}</Text> : null}
            <TouchableOpacity
              onPress={() => void submitAuth()}
              disabled={authBusy}
              style={[styles.primaryButton, { backgroundColor: palette.green, marginTop: 18, opacity: authBusy ? 0.6 : 1 }]}
            >
              <Text style={styles.primaryText}>{authBusy ? "Please wait…" : authMode === "login" ? "Sign in" : "Create account"}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setAuthMode(authMode === "login" ? "register" : "login");
                setAuthError("");
              }}
            >
              <Text style={[styles.switchAuth, { color: palette.bluishGreen }]}>
                {authMode === "login" ? "New to Growly? Create an account" : "Already have an account? Sign in"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setAuthOpen(false)}>
              <Text style={[styles.switchAuth, { color: palette.textMuted }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1 },
  header: {
    marginHorizontal: 10,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  // Liquid Glass (pure styles — no blur dependency): a glossy sheen strip
  // across the top of the pill, translucent fills, light rims, bright top
  // edges on the header buttons and the + button.
  headerSheen: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "45%",
    borderTopLeftRadius: 999,
    borderTopRightRadius: 999,
  },
  glassButton: { borderWidth: 1 },
  glassCircle: { borderRadius: 999 },
  brand: { flexDirection: "row", alignItems: "center", gap: 5 },
  logo: { width: 28, height: 28, borderRadius: 14 },
  brandText: { fontSize: 17, fontWeight: "800" },
  nav: { flexDirection: "row", gap: 2 },
  navButton: { borderRadius: 999, paddingHorizontal: 6, paddingVertical: 6 },
  navLabel: { fontSize: 12, fontWeight: "700" },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 2 },
  headerDate: { fontSize: 11, fontWeight: "600", marginRight: 2 },
  iconButton: { padding: 4 },
  iconText: { fontSize: 15 },
  avatarButton: { borderRadius: 999, width: 28, height: 28, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 16 },
  main: { flex: 1 },
  mainContent: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24 },
  heading: { marginBottom: 16 },
  eyebrow: { fontSize: 11, fontWeight: "800", letterSpacing: 1.2, marginBottom: 6 },
  h1: { fontSize: 30, fontWeight: "800", lineHeight: 34 },
  h2: { fontSize: 20, fontWeight: "800" },
  lede: { fontSize: 15, lineHeight: 21, marginTop: 6 },
  streakPill: {
    flexDirection: "row",
    alignSelf: "flex-start",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginTop: 12,
  },
  streakText: { fontSize: 14, fontWeight: "700" },
  gardenCard: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 10,
    marginBottom: 18,
  },
  gardenHeading: { paddingHorizontal: 8, paddingTop: 12, paddingBottom: 6 },
  sectionHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 6,
    marginBottom: 4,
  },
  badge: { fontSize: 13, fontWeight: "700", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, overflow: "hidden" },
  empty: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 22,
    alignItems: "center",
    gap: 6,
    marginTop: 10,
  },
  emptyIcon: { fontSize: 40 },
  habitRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderWidth: 1,
    borderRadius: 18,
    padding: 12,
    marginTop: 10,
  },
  checkButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  checkMark: { color: "#FFFFFF", fontSize: 16, fontWeight: "800" },
  habitThumb: {
    width: 56,
    height: 56,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  rowDroplet: { position: "absolute", top: 2, right: 4, fontSize: 14 },
  habitText: { flex: 1 },
  habitName: { fontSize: 16, fontWeight: "700" },
  habitMeta: { fontSize: 12, marginTop: 3 },
  growthTrack: { height: 6, borderRadius: 3, marginTop: 8, overflow: "hidden" },
  growthFill: { height: "100%", borderRadius: 3 },
  growthLabel: { fontSize: 11, marginTop: 4 },
  moreButton: { padding: 6 },
  moreText: { fontSize: 18, fontWeight: "800" },
  homeStats: { marginTop: 24, gap: 10 },
  summaryRow: { flexDirection: "row", gap: 10 },
  summaryCard: { flex: 1, borderWidth: 1, borderRadius: 16, padding: 14 },
  summaryLabel: { fontSize: 12, fontWeight: "700" },
  summaryValue: { fontSize: 26, fontWeight: "800", marginTop: 4 },
  summaryUnit: { fontSize: 14, fontWeight: "600" },
  monthGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: 10,
    rowGap: 12,
  },
  monthCard: {
    borderWidth: 1,
    borderRadius: 14,
    overflow: "hidden",
  },
  seasonImage: { width: "100%", height: 82 },
  seasonTag: {
    position: "absolute",
    top: 6,
    left: 6,
    flexDirection: "row",
    backgroundColor: "rgba(20,40,24,0.55)",
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  seasonTagText: { color: "#FFFFFF", fontSize: 9, fontWeight: "700" },
  monthCardBody: { paddingHorizontal: 10, paddingVertical: 10, minHeight: 96 },
  monthName: { fontSize: 16, fontWeight: "800" },
  monthMeta: { fontSize: 11, marginTop: 2 },
  monthRate: { fontSize: 11, marginTop: 1 },
  yearControl: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 12 },
  yearButton: { borderWidth: 1, borderRadius: 999, width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  yearLabel: { fontSize: 14, fontWeight: "800", textAlign: "center", minWidth: 170 },
  backButton: { alignSelf: "flex-start", paddingVertical: 6, marginBottom: 4 },
  resetButton: {
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 14,
  },
  syncNote: { fontSize: 13, textAlign: "center", marginTop: 14 },
  fabDock: {
    height: 68,
    alignItems: "flex-end",
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingBottom: 6,
  },
  fab: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 1,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  fabSheen: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 28,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
  },
  fabText: { color: "#FFFFFF", fontSize: 30, fontWeight: "300", marginTop: -3 },
  toast: {
    position: "absolute",
    left: 20,
    right: 20,
    bottom: 76,
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: "center",
  },
  toastText: { color: "#FFFFFF", fontSize: 14, fontWeight: "600", textAlign: "center" },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  offerCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    padding: 20,
    paddingBottom: 32,
  },
  offerActions: { flexDirection: "row", gap: 10, marginTop: 18 },
  profileCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    padding: 20,
    paddingBottom: 32,
    maxHeight: "88%",
  },
  headingRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },
  close: { fontSize: 20, padding: 6 },
  label: { fontSize: 14, fontWeight: "700", marginTop: 14, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  avatarGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  avatarCell: {
    width: "31%",
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: "center",
  },
  avatarCellIcon: { fontSize: 28 },
  avatarCellLabel: { fontSize: 12, fontWeight: "600", marginTop: 2 },
  themeList: { gap: 8 },
  themeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  themeLabel: { fontSize: 15, fontWeight: "600" },
  error: { marginTop: 10, fontSize: 13 },
  primaryButton: { borderRadius: 999, paddingVertical: 13, alignItems: "center", flex: 1 },
  primaryText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  profileMeta: { fontSize: 13, textAlign: "center", marginTop: 16 },
  switchAuth: { textAlign: "center", marginTop: 14, fontSize: 14, fontWeight: "600" },
});

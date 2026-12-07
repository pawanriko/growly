// Stats views — ported from the web app's Statistics.tsx + App summary.
// Weekly bars show the last 7 days (done / eligible habits per day).

import React from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  bestStreak,
  count,
  daysInMonth,
  eligible,
  growth,
  monthlyRate,
  shift,
  streak,
  type Habit,
} from "../model";
import type { Palette } from "../themes";

export function WeeklyBars({
  habits,
  today,
  palette,
}: {
  habits: Habit[];
  today: string;
  palette: Palette;
}) {
  const days = Array.from({ length: 7 }, (_, i) => shift(today, i - 6));
  return (
    <View style={styles.weekly}>
      {days.map((d) => {
        const due = habits.filter((h) => eligible(h, d));
        const done = due.filter((h) => h.completions.includes(d)).length;
        const pct = due.length ? done / due.length : 0;
        return (
          <View key={d} style={styles.dayCol}>
            <View style={[styles.barTrack, { backgroundColor: palette.track }]}>
              <View
                style={[
                  styles.barFill,
                  {
                    height: `${Math.max(pct * 100, pct > 0 ? 12 : 0)}%`,
                    backgroundColor: pct === 1 ? palette.golden : palette.green,
                  },
                ]}
              />
            </View>
            <Text style={[styles.dayLabel, { color: palette.textMuted }]}>
              {parseDayLabel(d)}
            </Text>
            <Text style={[styles.dayCount, { color: palette.textMuted }]}>
              {done}/{due.length}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function parseDayLabel(d: string): string {
  return new Date(d + "T12:00:00").toLocaleDateString("en", { weekday: "short" }).slice(0, 2);
}

export function StatsSummary({
  habits,
  today,
  palette,
}: {
  habits: Habit[];
  today: string;
  palette: Palette;
}) {
  const month = today.slice(0, 7);
  const currentHabits = habits.filter((h) => h.createdAt.slice(0, 7) <= month);
  const allDates = habits.flatMap((h) => h.completions);
  const current = streak(allDates, today);
  const best = bestStreak(allDates);
  const done = currentHabits.filter((h) => h.completions.includes(today)).length;
  const monthly = monthlyRate(currentHabits, month);
  const fully = habits.reduce(
    (n, h) =>
      n +
      [...new Set(h.completions.map((d) => d.slice(0, 7)))].filter(
        (m) => count(h, m) === daysInMonth(m),
      ).length,
    0,
  );
  const cards = [
    { label: "Current streak", value: `${current}`, unit: current === 1 ? "day" : "days", note: "Keep showing up for yourself." },
    { label: "Best streak", value: `${best}`, unit: best === 1 ? "day" : "days", note: "Your longest run of care." },
    { label: "Today's completion", value: `${currentHabits.length ? Math.round((done / currentHabits.length) * 100) : 0}`, unit: "%", note: `${done} of ${currentHabits.length} watered` },
    { label: "This month", value: monthly.toFixed(1), unit: "%", note: "Of all possible check-ins." },
    { label: "Fully grown plants", value: `${fully}`, unit: fully === 1 ? "plant" : "plants", note: "Months completed 100%." },
  ];
  return (
    <View style={styles.grid}>
      {cards.map((c) => (
        <View key={c.label} style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <Text style={[styles.cardLabel, { color: palette.textMuted }]}>{c.label}</Text>
          <Text style={[styles.cardValue, { color: palette.text }]}>
            {c.value}
            <Text style={[styles.cardUnit, { color: palette.textMuted }]}> {c.unit}</Text>
          </Text>
          <Text style={[styles.cardNote, { color: palette.textMuted }]}>{c.note}</Text>
        </View>
      ))}
      <View style={[styles.card, styles.wideCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
        <Text style={[styles.cardLabel, { color: palette.textMuted }]}>Your week, in little wins</Text>
        <WeeklyBars habits={habits} today={today} palette={palette} />
      </View>
      <Text style={[styles.growthNote, { color: palette.textMuted }]}>
        Growth = days watered ÷ days in the month. A plant at 100% is fully grown.
      </Text>
    </View>
  );
}

export function growthOf(habit: Habit, month: string): number {
  return growth(habit, month);
}

const styles = StyleSheet.create({
  grid: { gap: 12 },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
  },
  wideCard: { paddingBottom: 8 },
  cardLabel: { fontSize: 13, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
  cardValue: { fontSize: 30, fontWeight: "800", marginTop: 6 },
  cardUnit: { fontSize: 15, fontWeight: "600" },
  cardNote: { fontSize: 13, marginTop: 4 },
  growthNote: { fontSize: 12, textAlign: "center", marginTop: 4 },
  weekly: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
  },
  dayCol: { alignItems: "center", flex: 1 },
  barTrack: {
    width: 22,
    height: 72,
    borderRadius: 11,
    overflow: "hidden",
    justifyContent: "flex-end",
  },
  barFill: { width: "100%", borderRadius: 11 },
  dayLabel: { fontSize: 11, fontWeight: "700", marginTop: 6 },
  dayCount: { fontSize: 10 },
});

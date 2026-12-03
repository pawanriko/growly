import { useState, useEffect, useRef, useId, type CSSProperties } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Sprout,
  Sun,
  Moon,
  LayoutGrid,
  BarChart3,
  Plus,
  Check,
  Droplets,
  Flame,
  ChevronLeft,
  ChevronRight,
  X,
  MoreHorizontal,
  Leaf,
  Volume2,
  VolumeX,
  Clock,
  RotateCcw,
  TreePine,
  CalendarDays,
  Info,
} from "lucide-react";
import {
  KEY,
  plants,
  type Habit,
  type PlantId,
  load,
  seed,
  appToday,
  parseDay,
  shift,
  growth,
  count,
  streak,
  bestStreak,
  eligible,
  monthlyRate,
  daysInMonth,
} from "./model";
import {
  LoadingScreen,
  Onboarding,
  avatars,
  themes,
  roles,
  type ThemeChoice,
} from "./Startup";
import { addRoleTasks, roleTasks } from "./roleTasks";
import { monthName, seasonFor, LogoMark, plural, Sprite } from "./shared";
export function StatNumber({ value }: { value: number }) {
  return (
    <motion.span
      key={value}
      initial={{ opacity: 0.5, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
    >
      {value}
    </motion.span>
  );
}
export function Weekly({ habits, today }: { habits: Habit[]; today: string }) {
  const days = Array.from({ length: 7 }, (_, i) => shift(today, i - 6));
  return (
    <div className="weekly-chart">
      {days.map((d) => {
        const available = habits.filter((h) => eligible(h, d));
        const n = available.filter((h) => h.completions.includes(d)).length;
        const pct = available.length ? (n / available.length) * 100 : 0;
        return (
          <div
            className="bar-column"
            key={d}
            title={`${d}: ${n} of ${available.length} habits completed`}
          >
            <span className="bar-count">{n}</span>
            <div className="bar-track">
              {n > 0 && (
                <motion.div
                  initial={false}
                  animate={{ height: `${pct}%` }}
                  transition={{ duration: 0.5 }}
                  className={d === today ? "bar current" : "bar"}
                />
              )}
            </div>
            <span className={d === today ? "day-current" : ""}>
              {parseDay(d)
                .toLocaleDateString("en", { weekday: "short" })
                .slice(0, 1)}
            </span>
          </div>
        );
      })}
    </div>
  );
}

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
export const monthName = (m: string) =>
  parseDay(m + "-01").toLocaleDateString("en", { month: "long" });
export function seasonFor(m: number) {
  return m <= 2 || m === 12
    ? { name: "Winter", image: 0 }
    : m <= 5
      ? { name: "Spring", image: 1 }
      : m <= 8
        ? { name: "Summer", image: 2 }
        : { name: "Autumn", image: 3 };
}
export function LogoMark() {
  return (
    <span className="logo-mark" aria-hidden="true">
      <img src="/assets/growly-logo.webp" alt="" />
    </span>
  );
}
export const plural = (n: number, word: string) =>
  `${n} ${word}${n === 1 ? "" : "s"}`;
export function Sprite({
  id,
  young = false,
  className = "",
  style = {},
}: {
  id: string;
  young?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const index = id === "sprout" ? 11 : plants.findIndex((p) => p.id === id);
  return (
    <span
      aria-hidden="true"
      className={"sprite " + className}
      style={{
        backgroundImage: `url(/assets/${young ? "plants-young" : "plants"}.png)`,
        backgroundPosition: `${((index % 4) * 100) / 3}% ${Math.floor(index / 4) * 50}%`,
        ...style,
      }}
    />
  );
}

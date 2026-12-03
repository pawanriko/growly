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
export function Garden({
  habits,
  month,
  watering,
  mini = false,
}: {
  habits: Habit[];
  month: string;
  watering?: string;
  mini?: boolean;
}) {
  const reduced = useReducedMotion();
  return (
    <div
      className={"garden " + (mini ? "mini" : "")}
      role="img"
      aria-label={`${monthName(month)} garden with ${habits.length} plants. ${habits.map((h) => `${h.name}: ${growth(h, month).toFixed(1)}% grown`).join(". ")}`}
    >
      <div className="garden-image" />
      <div className="night-wash" />
      <div className="sunbeam" />

      {habits.map((h, i) => {
        const g = growth(h, month) / 100;
        const size = plants.findIndex((p) => p.id === h.plantId) > 6 ? 1.3 : 1;
        const x =
          habits.length === 1
            ? 50
            : 18 + (i % 6) * (64 / (Math.min(habits.length, 6) - 1 || 1));
        const row = Math.floor(i / 6);
        const y = 19 + (i % 2) * 9 + (row % 3) * 5;
        const sprout = 1 - Math.min(1, g / 0.22);
        const full = Math.max(0, (g - 0.45) / 0.55);
        return (
          <div
            className="plant-position"
            key={h.id}
            style={{
              left: `${x}%`,
              bottom: `${y}%`,
              zIndex: 10 - Math.floor(y / 4),
              width: `${mini ? 25 : 110}px`,
              height: `${mini ? 36 : 160}px`,
            }}
          >
            <i className="soil" />
            {g === 0 ? (
              <span className="seed-marker" aria-hidden="true" />
            ) : (
              <motion.div
                className="plant-growth"
                initial={false}
                animate={{ scale: (0.6 + 0.4 * Math.sqrt(g)) * size }}
                transition={{ duration: reduced ? 0 : 0.55, ease: "easeOut" }}
              >
                <div
                  className="sway"
                  style={{ animationDelay: `-${i * 1.8}s` }}
                >
                  <Sprite id="sprout" young style={{ opacity: sprout }} />
                  <Sprite
                    id={h.plantId}
                    young
                    style={{ opacity: (1 - sprout) * (1 - full) }}
                  />
                  <Sprite id={h.plantId} style={{ opacity: full }} />
                </div>
              </motion.div>
            )}
            {watering === h.id && (
              <div className="watering">
                <span className="water-glow" />
                {[0, 1, 2, 3, 4, 5].map((j) => (
                  <i
                    key={j}
                    style={{
                      left: `${15 + j * 14}%`,
                      animationDelay: `${j * 0.12}s`,
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        );
      })}
      {!mini && (
        <div className="garden-bottom">
          <span>
            <span className="live-dot" />A little care. A little growth.
          </span>
          <span>
            <Leaf size={14} />
            {habits.length} {habits.length === 1 ? "plant" : "plants"} growing
          </span>
        </div>
      )}
    </div>
  );
}

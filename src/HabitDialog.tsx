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
export function HabitModal({
  editing,
  onClose,
  onSave,
  onDelete,
  habits,
}: {
  editing: Habit | null;
  onClose: () => void;
  onSave: (name: string, plantId: PlantId, reminder: string) => void;
  onDelete: () => void;
  habits: Habit[];
}) {
  const [name, setName] = useState(editing?.name ?? "");
  const [plant, setPlant] = useState<PlantId>(editing?.plantId ?? "sunflower");
  const [reminder, setReminder] = useState(editing?.reminder ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [nameError, setNameError] = useState("");
  const panel = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useEffect(() => {
    const old = document.activeElement as HTMLElement;
    document.body.style.overflow = "hidden";
    panel.current?.querySelector("input")?.focus();
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab") {
        const els =
          panel.current?.querySelectorAll<HTMLElement>("button,input");
        if (!els?.length) return;
        const first = els[0],
          last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", handler);
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", handler);
      old?.focus();
    };
  }, []);
  return (
    <motion.div
      className="modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        ref={panel}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        initial={{ y: 30, scale: 0.97 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 20 }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          className="icon-button modal-close"
          aria-label="Close habit form"
          onClick={onClose}
        >
          <X size={20} />
        </button>
        <span className="eyebrow">
          <Sprout size={15} /> {editing ? "EDIT HABIT" : "A FRESH START"}
        </span>
        <h2 id={titleId}>
          {editing ? "Tend your habit." : "Plant a little intention."}
        </h2>
        <p>Small actions today. Something beautiful tomorrow.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const clean = name.trim();
            if (!clean) {
              setNameError("Enter a habit name.");
              return;
            }
            if (
              habits.some(
                (h) =>
                  h.id !== editing?.id &&
                  h.name.trim().toLocaleLowerCase() ===
                    clean.toLocaleLowerCase(),
              )
            ) {
              setNameError("You already have a habit with this name.");
              return;
            }
            setNameError("");
            onSave(clean, plant, reminder);
          }}
        >
          <label className="field-label" htmlFor="habit-name">
            What would you like to make a habit?
          </label>
          <input
            id="habit-name"
            placeholder="e.g. Read a little every day"
            maxLength={80}
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setNameError("");
            }}
            aria-invalid={!!nameError}
            aria-describedby={nameError ? "habit-name-error" : undefined}
          />
          {nameError && (
            <p id="habit-name-error" className="field-error" role="alert">
              {nameError}
            </p>
          )}
          <div className="picker-heading">
            <label className="field-label">Choose your plant</label>
            <span>Any plant. Any habit.</span>
          </div>
          <div className="plant-picker">
            {plants.map((p, i) => (
              <button
                type="button"
                key={p.id}
                className={"plant-option " + (plant === p.id ? "selected" : "")}
                aria-pressed={plant === p.id}
                onClick={() => setPlant(p.id)}
              >
                <Sprite id={p.id} />
                <span>{p.name}</span>
                {i > 6 && <small>Long-term tree</small>}
                {plant === p.id && (
                  <Check className="selected-check" size={14} />
                )}
              </button>
            ))}
          </div>
          <label className="field-label reminder-label" htmlFor="reminder">
            <Clock size={15} /> Gentle reminder <span>optional</span>
          </label>
          <input
            type="time"
            id="reminder"
            value={reminder}
            onChange={(e) => setReminder(e.target.value)}
          />
          <p className="field-help">
            A gentle nudge while Growly is open. Trees grow larger; all plants
            follow the same monthly rhythm.
          </p>
          <button className="primary save-button" type="submit">
            <Sprout size={18} />
            {editing ? "Save changes" : "Plant my habit"}
          </button>
          {editing && (
            <button
              className="delete-button"
              type="button"
              onClick={() =>
                confirmDelete ? onDelete() : setConfirmDelete(true)
              }
            >
              {confirmDelete
                ? "Confirm delete habit and its history"
                : "Delete habit"}
            </button>
          )}
        </form>
      </motion.div>
    </motion.div>
  );
}

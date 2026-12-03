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
import { Garden } from "./Garden";
import { StatNumber, Weekly } from "./Statistics";
import { HabitModal } from "./HabitDialog";
export default function App() {
  const [data, setData] = useState(() =>
    localStorage.getItem(KEY) === null
      ? { theme: "light" as const, habits: [] as Habit[] }
      : load(),
  );
  const [today, setToday] = useState(appToday);
  const [page, setPage] = useState<"today" | "months" | "stats">("today");
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const [year, setYear] = useState(2026);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Habit | null>(null);
  const [watering, setWatering] = useState<string>();
  const [toast, setToast] = useState("");
  const [sound, setSound] = useState(
    () => localStorage.getItem("growly-sound") === "on",
  );
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileDraft, setProfileDraft] = useState("");
  const [profileError, setProfileError] = useState("");
  const profilePanel = useRef<HTMLElement>(null);
  const profileTrigger = useRef<HTMLButtonElement>(null);
  const mainPanel = useRef<HTMLElement>(null);
  const [profileName, setProfileName] = useState(
    () => localStorage.getItem("growly-profile-name") || "Gardener",
  );
  const [avatar, setAvatar] = useState(
    () => localStorage.getItem("growly-profile-avatar") || "sprout",
  );
  const [themeChoice, setThemeChoice] = useState<ThemeChoice>(() => {
    const value = localStorage.getItem("growly-profile-theme");
    return themes.some((t) => t.id === value)
      ? (value as ThemeChoice)
      : load().theme;
  });
  const [resetConfirm, setResetConfirm] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const notified = useRef(new Set<string>());
  const waterTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const month = today.slice(0, 7);
  const habits = data.habits;
  const currentHabits = habits.filter((h) => h.createdAt.slice(0, 7) <= month);
  const allDates = habits.flatMap((h) => h.completions);
  const currentStreak = streak(allDates, today);
  const best = bestStreak(allDates);
  const done = currentHabits.filter((h) =>
    h.completions.includes(today),
  ).length;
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
  const [role, setRole] = useState(
    () => localStorage.getItem("growly-profile-role") || "",
  );
  const [roleOffer, setRoleOffer] = useState("");
  const offerPanel = useRef<HTMLElement>(null);
  const [appliedRoles, setAppliedRoles] = useState<string[]>(() => {
    try {
      const parsed = JSON.parse(
        localStorage.getItem("growly-role-task-sets") || "[]",
      );
      return Array.isArray(parsed)
        ? parsed.filter((item): item is string => typeof item === "string")
        : [];
    } catch {
      return [];
    }
  });
  const [onboardName, setOnboardName] = useState("");
  const [onboardingCompleted, setOnboardingCompleted] = useState(() => {
    const saved = localStorage.getItem("growly-onboarding-completed");
    if (saved !== null) return saved === "true";
    const legacy =
      localStorage.getItem(KEY) !== null &&
      !!localStorage.getItem("growly-profile-name")?.trim();
    localStorage.setItem(
      "growly-onboarding-completed",
      legacy ? "true" : "false",
    );
    return legacy;
  });
  const [startup, setStartup] = useState<"loading" | "onboarding" | "home">(
    "loading",
  );
  useEffect(() => {
    const timer = setTimeout(
      () => setStartup(onboardingCompleted ? "home" : "onboarding"),
      2000,
    );
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    localStorage.setItem("growly-profile-role", role);
  }, [role]);
  useEffect(() => {
    localStorage.setItem("growly-role-task-sets", JSON.stringify(appliedRoles));
  }, [appliedRoles]);
  useEffect(() => {
    if (!roleOffer) return;
    const previous = document.activeElement as HTMLElement;
    offerPanel.current?.querySelector("button")?.focus();
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setRoleOffer("");
      }
      if (event.key === "Tab") {
        const controls =
          offerPanel.current?.querySelectorAll<HTMLElement>("button");
        if (!controls?.length) return;
        const first = controls[0],
          last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", handler);
    return () => {
      document.removeEventListener("keydown", handler);
      (profileTrigger.current || previous)?.focus();
    };
  }, [roleOffer]);
  useEffect(() => {
    localStorage.setItem("growly-sound", sound ? "on" : "off");
  }, [sound]);
  useEffect(() => {
    if (!profileOpen) return;
    const previous = document.activeElement as HTMLElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    profilePanel.current?.querySelector("input")?.focus();
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setProfileOpen(false);
      }
      if (e.key === "Tab") {
        const controls =
          profilePanel.current?.querySelectorAll<HTMLElement>("button,input");
        if (!controls?.length) return;
        const first = controls[0],
          last = controls[controls.length - 1];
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
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", handler);
      (profileTrigger.current || previous)?.focus();
    };
  }, [profileOpen]);
  useEffect(() => {
    localStorage.setItem("growly-profile-name", profileName);
    localStorage.setItem("growly-profile-avatar", avatar);
    localStorage.setItem("growly-profile-theme", themeChoice);
    document.documentElement.dataset.theme = themeChoice;
  }, [profileName, avatar, themeChoice]);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [data]);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 4000);
    return () => clearTimeout(id);
  }, [toast]);
  useEffect(() => {
    const check = () => {
      const day = appToday();
      setToday(day);
      const d = new Date();
      const time = d.toTimeString().slice(0, 5);
      habits.forEach((h) => {
        const key = h.id + day;
        if (
          h.reminder === time &&
          !h.completions.includes(day) &&
          !notified.current.has(key)
        ) {
          notified.current.add(key);
          setToast(`Time for ${h.name.toLowerCase()}. Your plant is waiting.`);
        }
      });
    };
    check();
    const id = setInterval(check, 15000);
    return () => clearInterval(id);
  }, [habits]);
  function navigate(p: typeof page) {
    setPage(p);
    setSelectedMonth(null);
    mainPanel.current?.scrollTo({ top: 0, behavior: "instant" });
  }
  function chime() {
    if (!sound) return;
    try {
      const c = new AudioContext();
      [523, 659, 784].forEach((freq, i) => {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = "sine";
        o.frequency.value = freq;
        g.gain.setValueAtTime(0, c.currentTime + i * 0.08);
        g.gain.linearRampToValueAtTime(0.045, c.currentTime + i * 0.08 + 0.03);
        g.gain.exponentialRampToValueAtTime(
          0.001,
          c.currentTime + i * 0.08 + 0.65,
        );
        o.connect(g);
        g.connect(c.destination);
        o.start(c.currentTime + i * 0.08);
        o.stop(c.currentTime + 1);
      });
      setTimeout(() => c.close(), 1500);
    } catch {}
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
      chime();
    } else {
      setToast("Today’s check-in undone.");
    }
  }
  function openAdd() {
    setEditing(null);
    setModal(true);
  }
  function openProfile() {
    setProfileDraft(profileName);
    setProfileError("");
    setProfileOpen(true);
  }
  function applyRole(roleToAdd: string) {
    if (!roleTasks[roleToAdd] || appliedRoles.includes(roleToAdd)) return;
    setData((d) => ({
      ...d,
      habits: addRoleTasks(d.habits, roleToAdd, today),
    }));
    setAppliedRoles((list) => [...list, roleToAdd]);
  }
  function saveProfile() {
    const clean = profileDraft.trim();
    if (!clean) {
      setProfileError("Please enter your name.");
      return;
    }
    setProfileName(clean);
    setProfileOpen(false);
    if (roleTasks[role] && !appliedRoles.includes(role)) {
      setRoleOffer(role);
      setToast("");
    } else setToast("Profile saved");
  }
  function finishOnboarding() {
    setProfileName(onboardName.trim());
    if (role) applyRole(role);
    setOnboardingCompleted(true);
    localStorage.setItem("growly-onboarding-completed", "true");
    setStartup("home");
  }
  function chooseTheme(next: ThemeChoice) {
    setThemeChoice(next);
    if (next === "light" || next === "dark")
      setData((d) => ({ ...d, theme: next }));
  }
  function save(name: string, plantId: PlantId, reminder: string) {
    setData((d) => ({
      ...d,
      habits: editing
        ? d.habits.map((h) =>
            h.id === editing.id ? { ...h, name, plantId, reminder } : h,
          )
        : [
            ...d.habits,
            {
              id: crypto.randomUUID(),
              name,
              plantId,
              reminder,
              createdAt: today + "T12:00:00",
              completions: [],
            },
          ],
    }));
    setModal(false);
    setToast(
      editing
        ? "Your habit has been updated."
        : "A new beginning. Your seed is planted.",
    );
  }
  const navItems = [
    { id: "today" as const, label: "Today", icon: Sprout },
    { id: "months" as const, label: "Months", icon: LayoutGrid },
    { id: "stats" as const, label: "Stats", icon: BarChart3 },
  ];
  function summary() {
    return (
      <div className="summary-grid">
        <div className="summary-card">
          <span>
            <Flame size={17} />
            Current streak
          </span>
          <strong>
            <StatNumber value={currentStreak} />
            <small> {currentStreak === 1 ? "day" : "days"}</small>
          </strong>
          <p>Keep showing up for yourself.</p>
        </div>
        <div className="summary-card">
          <span>
            <Droplets size={17} />
            Today’s completion
          </span>
          <strong>
            <StatNumber
              value={
                currentHabits.length
                  ? Math.round((done / currentHabits.length) * 100)
                  : 0
              }
            />
            <small>%</small>
          </strong>
          <p>
            {done} of {plural(currentHabits.length, "habit")} watered
          </p>
        </div>
        <div className="summary-card weekly-summary">
          <span>
            <BarChart3 size={17} />
            Your week, in little wins
          </span>
          <Weekly habits={habits} today={today} />
        </div>
      </div>
    );
  }
  function checklist(items: Habit[], m: string, interactive: boolean) {
    return (
      <div className="habit-list">
        {items.length === 0 ? (
          <div className="empty-state">
            <Sprout size={30} />
            <h3>A little space for possibility.</h3>
            <p>
              {interactive
                ? "Plant your first habit and watch it grow."
                : "No habits were planted in this month."}
            </p>
            {interactive && (
              <button className="text-button" onClick={openAdd}>
                Plant a habit
              </button>
            )}
          </div>
        ) : (
          items.map((h) => {
            const checked = h.completions.includes(today);
            const p = plants.find((p) => p.id === h.plantId)!;
            return (
              <motion.div
                layout
                className={
                  "habit-row " +
                  (interactive && checked ? "checked" : "") +
                  (watering === h.id ? " just-watered" : "")
                }
                key={h.id}
              >
                {interactive ? (
                  <button
                    className="check-button"
                    aria-label={`${checked ? "Undo" : "Complete"} ${h.name}`}
                    aria-pressed={checked}
                    onClick={() => tick(h)}
                  >
                    {checked && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                      >
                        <Check size={17} />
                      </motion.span>
                    )}
                  </button>
                ) : (
                  <span className="archive-leaf">
                    <Leaf size={20} />
                  </span>
                )}
                <div className="habit-thumb">
                  <Sprite id={h.plantId} />
                  {watering === h.id && (
                    <span className="row-droplet" aria-hidden="true">
                      <Droplets size={15} />
                    </span>
                  )}
                </div>
                <div className="habit-text">
                  <h3 title={h.name} tabIndex={0}>
                    {h.name}
                  </h3>
                  <p>
                    {p.name}
                    <span>·</span>
                    {interactive
                      ? `${plural(streak(h.completions, today), "day")} streak`
                      : `${plural(count(h, m), "day")} watered`}
                    {h.reminder && (
                      <span className="habit-reminder">
                        <Clock size={12} />
                        {h.reminder}
                      </span>
                    )}
                  </p>
                </div>
                <div className="growth-detail">
                  <strong>
                    {growth(h, m).toFixed(1)}
                    <small>%</small>
                  </strong>
                  <span className="growth-track">
                    <i
                      style={{
                        width:
                          growth(h, m) > 0
                            ? `max(10px, ${growth(h, m)}%)`
                            : "0%",
                      }}
                    />
                  </span>
                </div>
                <button
                  className="icon-button more"
                  aria-label={`Edit ${h.name}`}
                  onClick={() => {
                    setEditing(h);
                    setModal(true);
                  }}
                >
                  <MoreHorizontal size={19} />
                </button>
              </motion.div>
            );
          })
        )}
      </div>
    );
  }
  if (startup === "loading") return <LoadingScreen />;
  if (startup === "onboarding")
    return (
      <Onboarding
        name={onboardName}
        avatar={avatar}
        theme={themeChoice}
        role={role}
        onName={setOnboardName}
        onAvatar={setAvatar}
        onTheme={chooseTheme}
        onRole={setRole}
        onFinish={finishOnboarding}
      />
    );
  return (
    <>
      <div className="app-shell">
        <header className="floating-header">
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              navigate("today");
            }}
            className="header-brand"
            aria-label="Growly home"
          >
            <LogoMark />
            <span>Growly</span>
          </a>
          <nav className="header-nav" aria-label="Main navigation">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={page === item.id ? "active" : ""}
                aria-current={page === item.id ? "page" : undefined}
              >
                <item.icon size={17} />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
          <div className="header-actions">
            <span className="header-date">
              <CalendarDays size={15} />
              <span>
                {parseDay(today).toLocaleDateString("en", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </span>
            <button
              className="icon-button sound-button"
              onClick={() => setSound(!sound)}
              aria-label={
                sound ? "Mute watering sound" : "Enable watering sound"
              }
              title={sound ? "Sound on" : "Sound off"}
            >
              {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>
            <button
              className="theme-toggle"
              onClick={() =>
                chooseTheme(
                  themes[
                    (themes.findIndex((t) => t.id === themeChoice) + 1) %
                      themes.length
                  ].id,
                )
              }
              aria-label={`Current theme ${themes.find((t) => t.id === themeChoice)?.label}. Switch to ${themes[(themes.findIndex((t) => t.id === themeChoice) + 1) % themes.length].label}`}
            >
              <span>
                {themeChoice === "dark" ? (
                  <Moon size={17} />
                ) : (
                  <Sun size={17} />
                )}
              </span>
              <span>{themes.find((t) => t.id === themeChoice)?.label}</span>
            </button>
            <button
              ref={profileTrigger}
              className="profile-trigger"
              onClick={openProfile}
              aria-label={`Open profile for ${profileName}`}
              title="Profile"
            >
              <span aria-hidden="true">
                {avatars.find((a) => a.id === avatar)?.icon}
              </span>
            </button>
          </div>
        </header>
        <main ref={mainPanel}>
          {storageError && (
            <div className="storage-warning" role="alert">
              Your browser couldn’t save changes. Please free up storage or
              allow local storage before closing Growly.
            </div>
          )}
          <AnimatePresence mode="wait">
            <motion.div
              key={page + (selectedMonth ?? "")}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.22 }}
            >
              {page === "today" && (
                <>
                  <div className="page-heading">
                    <div>
                      <span className="eyebrow">A FRESH DAY TO FLOURISH</span>
                      <h1>
                        Good things take growing<span>.</span>
                      </h1>
                      <p>
                        A little intention. A little consistency. A garden
                        that’s yours.
                      </p>
                    </div>
                    <div className="streak-pill">
                      <Flame size={18} />
                      <strong>{currentStreak}</strong>{" "}
                      {currentStreak === 1 ? "day" : "days"} streak
                    </div>
                  </div>
                  <section className="garden-card">
                    <Garden
                      habits={currentHabits}
                      month={month}
                      watering={watering}
                    />
                    <div className="garden-heading">
                      <span className="garden-eyebrow">YOUR LIVING GARDEN</span>
                      <h2>{monthName(month)} in bloom</h2>
                      <p>Every small habit plants a better tomorrow.</p>
                    </div>
                    <span className="season-badge">
                      <Sun size={14} />A season of possibility
                    </span>
                  </section>
                  <div className="daily-layout">
                    <section className="daily-section">
                      <div className="section-heading">
                        <div>
                          <h2>
                            Today’s little rituals{" "}
                            <span>{currentHabits.length}</span>
                          </h2>
                          <p>
                            {complete
                              ? "All watered. Take a moment to enjoy your garden."
                              : "Show up for yourself. Your garden will follow."}
                          </p>
                        </div>
                        <span className="completion-badge">
                          {done} / {currentHabits.length} done
                        </span>
                      </div>
                      {checklist(currentHabits, month, true)}
                      <div className="list-foot">
                        <Droplets size={14} />
                        {complete
                          ? "Your garden is feeling the love today."
                          : "A check-in is a little water for your plant."}
                      </div>
                    </section>
                    <aside className="intention-card">
                      <span className="quote-leaf">
                        <Leaf size={22} />
                      </span>
                      <span className="eyebrow">THE GROWLY WAY</span>
                      <h3>
                        Small steps.
                        <br />
                        Deeper roots.
                      </h3>
                      <p>
                        You don’t have to do it all.
                        <br />
                        Just a little, every day.
                      </p>
                      <div className="intention-bottom">
                        <span className="tiny-line" />
                        Growth, at your own pace.
                      </div>
                    </aside>
                  </div>
                  <section className="home-stats">
                    <div className="section-heading">
                      <div>
                        <h2>Look how far you’re growing</h2>
                        <p>The little things are adding up.</p>
                      </div>
                      <button
                        className="text-button"
                        onClick={() => navigate("stats")}
                      >
                        View all stats
                      </button>
                    </div>
                    {summary()}
                  </section>
                </>
              )}
              {page === "months" && !selectedMonth && (
                <>
                  <div className="page-heading">
                    <div>
                      <span className="eyebrow">YOUR SEASONS OF GROWTH</span>
                      <h1>
                        A year of little beginnings<span>.</span>
                      </h1>
                      <p>
                        Every month, a new garden. Every habit, a lasting story.
                      </p>
                    </div>
                    <div className="year-control">
                      <button
                        className="icon-button"
                        aria-label="Previous year"
                        onClick={() => setYear((y) => y - 1)}
                      >
                        <ChevronLeft size={17} />
                      </button>
                      <strong>{year}</strong>
                      <button
                        className="icon-button"
                        aria-label="Next year"
                        onClick={() => setYear((y) => y + 1)}
                      >
                        <ChevronRight size={17} />
                      </button>
                    </div>
                  </div>
                  <div className="month-grid">
                    {Array.from({ length: 12 }, (_, i) => {
                      const m = `${year}-${String(i + 1).padStart(2, "0")}`;
                      const active = habits.filter(
                        (h) => h.createdAt.slice(0, 7) <= m && count(h, m) > 0,
                      );
                      const hs =
                        m === month
                          ? habits.filter((h) => h.createdAt.slice(0, 7) <= m)
                          : active;
                      const total = active.reduce((n, h) => n + count(h, m), 0);
                      return (
                        <motion.button
                          whileHover={{ y: -4 }}
                          className={
                            "month-card " + (m === month ? "current-month" : "")
                          }
                          key={m}
                          onClick={() => {
                            setSelectedMonth(m);
                            mainPanel.current?.scrollTo({
                              top: 0,
                              behavior: "instant",
                            });
                          }}
                        >
                          <div className="month-scene">
                            <div
                              className="season-image"
                              style={{
                                backgroundImage: `url(/assets/season-${seasonFor(i + 1).image}.webp)`,
                                backgroundPosition: `${42 + (i % 3) * 8}% center`,
                              }}
                              role="img"
                              aria-label={`${seasonFor(i + 1).name} garden`}
                            />
                            <span className="season-name">
                              {seasonFor(i + 1).name}
                            </span>
                            {m === month && (
                              <span className="current-month-label">
                                This month
                              </span>
                            )}
                          </div>
                          <div className="month-card-body">
                            <h3>{monthName(m)}</h3>
                            <span>{plural(total, "check-in")}</span>
                          </div>
                          <div className="month-card-footer">
                            <span>
                              {plural(
                                m === month ? hs.length : active.length,
                                "plant",
                              )}
                            </span>
                            <strong>
                              {(total ? monthlyRate(active, m) : 0).toFixed(1)}%
                              complete
                            </strong>
                          </div>
                        </motion.button>
                      );
                    })}
                  </div>
                </>
              )}
              {page === "months" && selectedMonth && (
                <>
                  <button
                    className="back-button"
                    onClick={() => setSelectedMonth(null)}
                  >
                    <ChevronLeft size={16} />
                    All months
                  </button>
                  <div className="page-heading">
                    <div>
                      <span className="eyebrow">YOUR GARDEN JOURNAL</span>
                      <h1>
                        {monthName(selectedMonth)} {selectedMonth.slice(0, 4)}
                        <span>.</span>
                      </h1>
                      <p>A snapshot of the care you put into yourself.</p>
                    </div>
                    <span className="streak-pill">
                      <Leaf size={17} />
                      {monthlyRate(
                        habits.filter(
                          (h) =>
                            h.createdAt.slice(0, 7) <= selectedMonth &&
                            (selectedMonth === month ||
                              count(h, selectedMonth) > 0),
                        ),
                        selectedMonth,
                      ).toFixed(1)}
                      % grown
                    </span>
                  </div>
                  <section className="garden-card archive-garden">
                    <Garden
                      habits={habits.filter(
                        (h) =>
                          h.createdAt.slice(0, 7) <= selectedMonth &&
                          (selectedMonth === month ||
                            count(h, selectedMonth) > 0),
                      )}
                      month={selectedMonth}
                      watering={watering}
                    />
                  </section>
                  <div className="section-heading archive-heading">
                    <h2>This month’s habits</h2>
                    <span className="muted">
                      {plural(daysInMonth(selectedMonth), "day")} to grow
                    </span>
                  </div>
                  {checklist(
                    habits.filter(
                      (h) =>
                        h.createdAt.slice(0, 7) <= selectedMonth &&
                        (selectedMonth === month ||
                          count(h, selectedMonth) > 0),
                    ),
                    selectedMonth,
                    selectedMonth === month,
                  )}
                </>
              )}
              {page === "stats" && (
                <>
                  <div className="page-heading">
                    <div>
                      <span className="eyebrow">LITTLE WINS, BIG PICTURE</span>
                      <h1>
                        Rooted in your progress<span>.</span>
                      </h1>
                      <p>
                        Consistency looks good on you. Here’s your growing
                        story.
                      </p>
                    </div>
                    <span className="streak-pill">
                      <Sprout size={18} />
                      {monthName(month)} {month.slice(0, 4)}
                    </span>
                  </div>
                  {summary()}
                  <div className="stats-grid">
                    <section className="stats-panel">
                      <div className="section-heading">
                        <div>
                          <h2>A month of showing up</h2>
                          <p>Each filled day is a little win.</p>
                        </div>
                        <span className="gold-icon">
                          <CalendarDays size={20} />
                        </span>
                      </div>
                      <div className="calendar-labels">
                        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                          <span key={i}>{d}</span>
                        ))}
                      </div>
                      <div className="calendar-grid">
                        {Array.from(
                          {
                            length: (parseDay(month + "-01").getDay() + 6) % 7,
                          },
                          (_, i) => (
                            <span key={"empty" + i} />
                          ),
                        )}
                        {Array.from({ length: daysInMonth(month) }, (_, i) => {
                          const day = `${month}-${String(i + 1).padStart(2, "0")}`;
                          const n = habits.filter((h) =>
                            h.completions.includes(day),
                          ).length;
                          return (
                            <span
                              className={
                                (n ? "has-completions " : "") +
                                (day === today ? "is-today" : "")
                              }
                              title={`${day}: ${plural(n, "habit")} completed`}
                              key={day}
                            >
                              {i + 1}
                              {n > 0 && <i />}
                            </span>
                          );
                        })}
                      </div>
                      <div className="calendar-legend">
                        <span>
                          <i />A day you showed up
                        </span>
                        <span>Today is outlined</span>
                      </div>
                    </section>
                    <section className="stats-panel milestone-panel">
                      <span className="eyebrow">GROWTH WORTH CELEBRATING</span>
                      <h2>Your little milestones</h2>
                      <div className="milestone">
                        <Flame />
                        <div>
                          <strong>
                            <StatNumber value={best} />{" "}
                            {best === 1 ? "day" : "days"}
                          </strong>
                          <span>Longest streak</span>
                        </div>
                      </div>
                      <div className="milestone">
                        <Sprout />
                        <div>
                          <strong>{monthly.toFixed(1)}%</strong>
                          <span>Of this month’s possible check-ins</span>
                        </div>
                      </div>
                      <div className="milestone">
                        <TreePine />
                        <div>
                          <strong>
                            <StatNumber value={fully} />
                          </strong>
                          <span>Plants fully grown across all months</span>
                        </div>
                      </div>
                    </section>
                  </div>
                  <section className="stats-panel habit-breakdown">
                    <div className="section-heading">
                      <h2>One habit at a time</h2>
                      <span className="muted">{monthName(month)}</span>
                    </div>
                    {checklist(currentHabits, month, false)}
                  </section>
                  <div className="reset-area">
                    <div>
                      <Info size={17} />
                      <span>
                        Your garden is saved in this browser, on this device.
                      </span>
                    </div>
                    <button
                      className="text-button"
                      onClick={() => {
                        if (resetConfirm) {
                          setData((d) => ({ ...seed(), theme: d.theme }));
                          setResetConfirm(false);
                          setToast(
                            "Demo garden restored. A fresh start awaits.",
                          );
                        } else setResetConfirm(true);
                      }}
                    >
                      <RotateCcw size={14} />
                      {resetConfirm
                        ? "Confirm reset — deletes all habits"
                        : "Reset demo data"}
                    </button>
                    {resetConfirm && (
                      <button
                        className="text-button"
                        onClick={() => setResetConfirm(false)}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
          <footer className="main-footer">
            <Sprout size={15} />
            <span>Grow a little. Every day.</span>
            <span className="footer-right">Made for your own pace.</span>
          </footer>
        </main>
      </div>
      <button className="add-fab" onClick={openAdd} aria-label="Add habit">
        <Plus size={23} />
        <span>Add</span>
        <span className="fab-tooltip">Habit</span>
      </button>
      <AnimatePresence>
        {profileOpen && (
          <motion.div
            className="profile-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setProfileOpen(false)}
          >
            <section
              ref={profilePanel}
              className="profile-panel"
              role="dialog"
              aria-modal="true"
              aria-label="Profile"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className="icon-button profile-close"
                onClick={() => setProfileOpen(false)}
                aria-label="Close profile"
              >
                <X size={20} />
              </button>
              <h2>Profile</h2>
              <label className="field-label" htmlFor="profile-name">
                Name
              </label>
              <input
                id="profile-name"
                maxLength={40}
                value={profileDraft}
                onChange={(e) => {
                  setProfileDraft(e.target.value);
                  setProfileError("");
                }}
                aria-invalid={!!profileError}
                aria-describedby={profileError ? "profile-error" : undefined}
              />
              {profileError && (
                <p id="profile-error" className="field-error" role="alert">
                  {profileError}
                </p>
              )}
              <fieldset>
                <legend>Avatar</legend>
                <div className="avatar-options">
                  {avatars.map((option) => (
                    <button
                      key={option.id}
                      className={avatar === option.id ? "selected" : ""}
                      aria-label={option.label}
                      aria-pressed={avatar === option.id}
                      onClick={() => setAvatar(option.id)}
                    >
                      <span aria-hidden="true">{option.icon}</span>
                      <small>{option.label}</small>
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend>Theme</legend>
                <div className="theme-options">
                  {themes.map((option) => (
                    <button
                      key={option.id}
                      className={themeChoice === option.id ? "selected" : ""}
                      aria-pressed={themeChoice === option.id}
                      onClick={() => chooseTheme(option.id)}
                    >
                      <i className={"swatch " + option.id} />
                      {option.label}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend>What do you do?</legend>
                <div
                  className="profile-role-options"
                  role="group"
                  aria-label="Role"
                >
                  {roles.map((option) => (
                    <button
                      type="button"
                      key={option}
                      className={role === option ? "selected" : ""}
                      aria-pressed={role === option}
                      onClick={() => setRole(option)}
                    >
                      {option}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="profile-role-clear"
                  onClick={() => setRole("")}
                >
                  {role ? "Clear role" : "Not set"}
                </button>
              </fieldset>
              <button className="primary profile-save" onClick={saveProfile}>
                Save profile
              </button>
            </section>
          </motion.div>
        )}
        {roleOffer && (
          <div
            className="profile-backdrop role-offer-backdrop"
            onClick={() => setRoleOffer("")}
          >
            <section
              ref={offerPanel}
              className="role-offer-panel"
              role="dialog"
              aria-modal="true"
              aria-labelledby="role-offer-title"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 id="role-offer-title">Add daily tasks for {roleOffer}?</h2>
              <p>These habits can be edited or deleted later.</p>
              <div className="role-offer-actions">
                <button type="button" onClick={() => setRoleOffer("")}>
                  Not now
                </button>
                <button
                  type="button"
                  className="primary"
                  onClick={() => {
                    applyRole(roleOffer);
                    setRoleOffer("");
                    setToast("Daily tasks added");
                  }}
                >
                  Add tasks
                </button>
              </div>
            </section>
          </div>
        )}
        {modal && (
          <HabitModal
            habits={habits}
            editing={editing}
            onClose={() => setModal(false)}
            onSave={save}
            onDelete={() => {
              setData((d) => ({
                ...d,
                habits: d.habits.filter((h) => h.id !== editing?.id),
              }));
              setModal(false);
              setToast("Habit and its history deleted.");
            }}
          />
        )}
        {toast && !profileOpen && !modal && !roleOffer && (
          <motion.div
            className="toast"
            role="status"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
          >
            <Check size={17} />
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

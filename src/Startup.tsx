import { useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, Droplets, Sun } from "lucide-react";

export type ThemeChoice = "light" | "dark" | "dawn" | "mist";
export const themes: { id: ThemeChoice; label: string }[] = [
  { id: "light", label: "Daylight" },
  { id: "dark", label: "Moonlight" },
  { id: "dawn", label: "Dawn" },
  { id: "mist", label: "Mist" },
];
export const avatars = [
  { id: "sprout", label: "Sprout", icon: "🌱" },
  { id: "flower", label: "Flower", icon: "🌼" },
  { id: "fox", label: "Fox", icon: "🦊" },
  { id: "cat", label: "Cat", icon: "🐱" },
  { id: "frog", label: "Frog", icon: "🐸" },
  { id: "bird", label: "Bird", icon: "🐦" },
];
export const roles = [
  "Developer",
  "Student",
  "Finance student",
  "Business student",
  "Content creator",
  "Other",
];

export function LoadingScreen() {
  return (
    <div
      className="startup-screen loading-screen"
      role="status"
      aria-label="Growly is loading"
    >
      <div className="loading-art" aria-hidden="true">
        <span className="loading-sun">
          <Sun size={58} />
        </span>
        <span className="loading-water">
          <Droplets size={18} />
        </span>
        <span className="loading-soil" />
        <span className="loading-sprout">
          <span />
          <span />
          <i />
        </span>
      </div>
      <div className="loading-wordmark">
        <strong>Growly</strong>
      </div>
      <span className="loading-caption">Loading your garden</span>
    </div>
  );
}

type Props = {
  name: string;
  avatar: string;
  theme: ThemeChoice;
  role: string;
  onName: (name: string) => void;
  onAvatar: (avatar: string) => void;
  onTheme: (theme: ThemeChoice) => void;
  onRole: (role: string) => void;
  onFinish: () => void;
};
export function Onboarding({
  name,
  avatar,
  theme,
  role,
  onName,
  onAvatar,
  onTheme,
  onRole,
  onFinish,
}: Props) {
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus();
  }, [step]);
  const next = () => {
    if (step === 1 && !name.trim()) {
      setError("Please enter your name.");
      return;
    }
    setError("");
    if (step === 1) onName(name.trim());
    if (step === 5) onFinish();
    else setStep(step + 1);
  };
  return (
    <div className="startup-screen onboarding-screen">
      <section className="onboarding-card" aria-labelledby="onboarding-title">
        <div className="onboarding-top">
          <span className="onboarding-brand">
            <span aria-hidden="true">🌱</span>Growly
          </span>
          <span className="onboarding-count">{step + 1} / 6</span>
        </div>
        <div className="onboarding-progress" aria-hidden="true">
          <i style={{ width: `${((step + 1) / 6) * 100}%` }} />
        </div>
        <div className="onboarding-content" key={step}>
          {step === 0 && (
            <>
              <span className="onboarding-illustration" aria-hidden="true">
                🌱
              </span>
              <h1 id="onboarding-title" ref={title} tabIndex={-1}>
                Welcome to Growly
              </h1>
              <p>Build habits and watch your garden grow.</p>
            </>
          )}
          {step === 1 && (
            <>
              <h1 id="onboarding-title" ref={title} tabIndex={-1}>
                What should we call you?
              </h1>
              <p>You can change this later in Profile.</p>
              <label className="field-label" htmlFor="onboarding-name">
                Name
              </label>
              <input
                id="onboarding-name"
                autoComplete="given-name"
                maxLength={40}
                value={name}
                onChange={(e) => {
                  onName(e.target.value);
                  setError("");
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") next();
                }}
                aria-invalid={!!error}
                aria-describedby={error ? "onboarding-error" : undefined}
              />
              {error && (
                <p
                  className="onboarding-error"
                  id="onboarding-error"
                  role="alert"
                >
                  {error}
                </p>
              )}
            </>
          )}
          {step === 2 && (
            <>
              <h1 id="onboarding-title" ref={title} tabIndex={-1}>
                Choose an avatar
              </h1>
              <p>You can change it later in Profile.</p>
              <div className="onboarding-preview" aria-live="polite">
                <span>{avatars.find((a) => a.id === avatar)?.icon}</span>
                <strong>{avatars.find((a) => a.id === avatar)?.label}</strong>
              </div>
              <div
                className="onboarding-options avatar-options"
                role="group"
                aria-label="Avatar"
              >
                {avatars.map((option) => (
                  <button
                    type="button"
                    key={option.id}
                    className={avatar === option.id ? "selected" : ""}
                    aria-pressed={avatar === option.id}
                    onClick={() => onAvatar(option.id)}
                  >
                    <span aria-hidden="true">{option.icon}</span>
                    <small>{option.label}</small>
                  </button>
                ))}
              </div>
            </>
          )}
          {step === 3 && (
            <>
              <h1 id="onboarding-title" ref={title} tabIndex={-1}>
                Choose a theme
              </h1>
              <p>Preview it now. You can change it later in Profile.</p>
              <div
                className="onboarding-options theme-options"
                role="group"
                aria-label="Theme"
              >
                {themes.map((option) => (
                  <button
                    type="button"
                    key={option.id}
                    className={theme === option.id ? "selected" : ""}
                    aria-pressed={theme === option.id}
                    onClick={() => onTheme(option.id)}
                  >
                    <i className={"swatch " + option.id} />
                    {option.label}
                    {theme === option.id && <Check size={15} />}
                  </button>
                ))}
              </div>
            </>
          )}
          {step === 4 && (
            <>
              <h1 id="onboarding-title" ref={title} tabIndex={-1}>
                What do you do?
              </h1>
              <p>We’ll save your choice for later.</p>
              <div
                className="onboarding-options role-options"
                role="group"
                aria-label="Role"
              >
                {roles.map((option) => (
                  <button
                    type="button"
                    key={option}
                    className={role === option ? "selected" : ""}
                    aria-pressed={role === option}
                    onClick={() => onRole(option)}
                  >
                    {option}
                    {role === option && <Check size={16} />}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="choose-later"
                onClick={() => {
                  onRole("");
                  setStep(5);
                }}
              >
                I'll choose later
              </button>
            </>
          )}
          {step === 5 && (
            <>
              <span className="onboarding-illustration" aria-hidden="true">
                {avatars.find((a) => a.id === avatar)?.icon}
              </span>
              <h1 id="onboarding-title" ref={title} tabIndex={-1}>
                Your garden is ready
              </h1>
              <p>Start with one habit. Grow at your pace.</p>
            </>
          )}
        </div>
        <div className="onboarding-actions">
          {step > 0 && (
            <button
              type="button"
              className="onboarding-back"
              onClick={() => setStep(step - 1)}
            >
              <ChevronLeft size={16} />
              Back
            </button>
          )}
          <button
            type="button"
            className="primary onboarding-next"
            onClick={next}
          >
            {step === 0
              ? "Continue"
              : step === 5
                ? "Start growing"
                : "Continue"}
          </button>
        </div>
      </section>
    </div>
  );
}

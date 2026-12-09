// Loading screen + first-time onboarding — ported from the web app's
// Startup.tsx. Loading lasts ~2s (the parent dismisses it); onboarding is
// 6 steps: welcome, name, avatar, theme, role (with "I'll choose later"),
// finish. Returning users never see onboarding again.

import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { avatars } from "../storage";
import { themes, type Palette, type ThemeChoice } from "../themes";
import { roles } from "../roleTasks";

export function LoadingScreen({ palette }: { palette: Palette }) {
  const sprout = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0.4)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(sprout, {
        toValue: 1,
        duration: 1200,
        easing: Easing.out(Easing.back(1.4)),
        useNativeDriver: true,
      }),
      Animated.loop(
        Animated.sequence([
          Animated.timing(glow, { toValue: 1, duration: 900, useNativeDriver: true }),
          Animated.timing(glow, { toValue: 0.4, duration: 900, useNativeDriver: true }),
        ]),
      ),
      Animated.timing(fade, { toValue: 1, duration: 700, delay: 350, useNativeDriver: true }),
      Animated.timing(progress, { toValue: 1, duration: 1900, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
    ]).start();
  }, [sprout, glow, fade, progress]);
  const sproutScale = sprout.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] });
  const progressWidth = progress.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] });
  return (
    <SafeAreaView style={[styles.loading, { backgroundColor: palette.bg }]}>
      <View style={styles.loadingHero}>
        <Animated.View style={[styles.sunGlow, { opacity: glow, backgroundColor: palette.golden }]} />
        <Animated.View style={{ transform: [{ scale: sproutScale }] }}>
          <Text style={styles.loadingSprout}>🌱</Text>
        </Animated.View>
      </View>
      <Animated.View style={{ opacity: fade, alignItems: "center" }}>
        <Text style={[styles.wordmark, { color: palette.text }]}>Growly</Text>
        <Text style={[styles.loadingCaption, { color: palette.textMuted }]}>
          Loading your garden
        </Text>
      </Animated.View>
      <View style={[styles.progressTrack, { backgroundColor: palette.track }]}>
        <Animated.View style={[styles.progressFill, { width: progressWidth, backgroundColor: palette.golden }]} />
      </View>
    </SafeAreaView>
  );
}

type OnboardingProps = {
  palette: Palette;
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
  palette,
  name,
  avatar,
  theme,
  role,
  onName,
  onAvatar,
  onTheme,
  onRole,
  onFinish,
}: OnboardingProps) {
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");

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

  const selectedAvatar = avatars.find((a) => a.id === avatar) ?? avatars[0];

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: palette.bg }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.onboarding}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
        <View style={styles.topRow}>
          <Text style={[styles.brand, { color: palette.green }]}>🌱 Growly</Text>
          <Text style={{ color: palette.textMuted }}>{step + 1} / 6</Text>
        </View>
        <View style={[styles.progressTrack, { backgroundColor: palette.track }]}>
          <View
            style={[styles.progressFill, { width: `${((step + 1) / 6) * 100}%`, backgroundColor: palette.golden }]}
          />
        </View>

        {step === 0 && (
          <View style={styles.stepBody}>
            <Text style={styles.illustration}>🌱</Text>
            <Text style={[styles.title, { color: palette.text }]}>Welcome to Growly</Text>
            <Text style={[styles.sub, { color: palette.textMuted }]}>
              Build habits and watch your garden grow.
            </Text>
          </View>
        )}

        {step === 1 && (
          <View style={styles.stepBody}>
            <Text style={[styles.title, { color: palette.text }]}>What should we call you?</Text>
            <Text style={[styles.sub, { color: palette.textMuted }]}>You can change this later in Profile.</Text>
            <Text style={[styles.label, { color: palette.text }]}>Name</Text>
            <TextInput
              value={name}
              onChangeText={(v) => {
                onName(v);
                setError("");
              }}
              placeholder="Your name"
              placeholderTextColor={palette.textMuted}
              maxLength={40}
              autoCapitalize="words"
              style={[styles.input, { borderColor: palette.border, color: palette.text, backgroundColor: palette.surface }]}
            />
            {error ? <Text style={[styles.error, { color: palette.danger }]}>{error}</Text> : null}
          </View>
        )}

        {step === 2 && (
          <View style={styles.stepBody}>
            <Text style={[styles.title, { color: palette.text }]}>Choose an avatar</Text>
            <Text style={[styles.sub, { color: palette.textMuted }]}>You can change it later in Profile.</Text>
            <View style={[styles.preview, { backgroundColor: palette.surfaceMuted }]}>
              <Text style={styles.previewIcon}>{selectedAvatar.icon}</Text>
              <Text style={[styles.previewLabel, { color: palette.text }]}>{selectedAvatar.label}</Text>
            </View>
            <View style={styles.optionsGrid}>
              {avatars.map((option) => (
                <TouchableOpacity
                  key={option.id}
                  onPress={() => onAvatar(option.id)}
                  accessibilityState={{ selected: avatar === option.id }}
                  style={[
                    styles.option,
                    { borderColor: palette.border, backgroundColor: palette.surface },
                    avatar === option.id && { borderColor: palette.golden, borderWidth: 2, backgroundColor: palette.goldenSoft },
                  ]}
                >
                  <Text style={styles.optionIcon}>{option.icon}</Text>
                  <Text style={[styles.optionLabel, { color: palette.text }]}>{option.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {step === 3 && (
          <View style={styles.stepBody}>
            <Text style={[styles.title, { color: palette.text }]}>Choose a theme</Text>
            <Text style={[styles.sub, { color: palette.textMuted }]}>Preview it now. You can change it later in Profile.</Text>
            <View style={styles.optionsList}>
              {themes.map((option) => (
                <TouchableOpacity
                  key={option.id}
                  onPress={() => onTheme(option.id)}
                  accessibilityState={{ selected: theme === option.id }}
                  style={[
                    styles.optionRow,
                    { borderColor: palette.border, backgroundColor: palette.surface },
                    theme === option.id && { borderColor: palette.golden, borderWidth: 2 },
                  ]}
                >
                  <View style={[styles.swatch, { backgroundColor: swatchColor(option.id) }]} />
                  <Text style={[styles.optionLabel, { color: palette.text }]}>{option.label}</Text>
                  {theme === option.id && <Text style={{ color: palette.green }}>✓</Text>}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {step === 4 && (
          <View style={styles.stepBody}>
            <Text style={[styles.title, { color: palette.text }]}>What do you do?</Text>
            <Text style={[styles.sub, { color: palette.textMuted }]}>We’ll save your choice for later.</Text>
            <View style={styles.optionsList}>
              {roles.map((option) => (
                <TouchableOpacity
                  key={option}
                  onPress={() => onRole(option)}
                  accessibilityState={{ selected: role === option }}
                  style={[
                    styles.optionRow,
                    { borderColor: palette.border, backgroundColor: palette.surface },
                    role === option && { borderColor: palette.golden, borderWidth: 2 },
                  ]}
                >
                  <Text style={[styles.optionLabel, { color: palette.text }]}>{option}</Text>
                  {role === option && <Text style={{ color: palette.green }}>✓</Text>}
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              onPress={() => {
                onRole("");
                setStep(5);
              }}
            >
              <Text style={[styles.later, { color: palette.bluishGreen }]}>I’ll choose later</Text>
            </TouchableOpacity>
          </View>
        )}

        {step === 5 && (
          <View style={styles.stepBody}>
            <Text style={styles.illustration}>{selectedAvatar.icon}</Text>
            <Text style={[styles.title, { color: palette.text }]}>Your garden is ready</Text>
            <Text style={[styles.sub, { color: palette.textMuted }]}>Start with one habit. Grow at your pace.</Text>
          </View>
        )}

        <View style={styles.actions}>
          {step > 0 && (
            <TouchableOpacity
              onPress={() => setStep(step - 1)}
              style={[styles.backButton, { borderColor: palette.border }]}
            >
              <Text style={{ color: palette.text }}>‹ Back</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={next}
            style={[styles.primaryButton, { backgroundColor: palette.green }]}
          >
            <Text style={styles.primaryText}>
              {step === 0 ? "Continue" : step === 5 ? "Start growing" : "Continue"}
            </Text>
          </TouchableOpacity>
        </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function swatchColor(theme: ThemeChoice): string {
  switch (theme) {
    case "light":
      return "#2E7D4F";
    case "dark":
      return "#1B3A5C";
    case "dawn":
      return "#E8A85C";
    case "mist":
      return "#5FA8A0";
  }
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  loadingHero: {
    width: 220,
    height: 170,
    alignItems: "center",
    justifyContent: "center",
  },
  sunGlow: {
    position: "absolute",
    width: 180,
    height: 180,
    borderRadius: 90,
  },
  loadingSprout: { fontSize: 72 },
  wordmark: { fontSize: 40, fontWeight: "800", letterSpacing: 0.5 },
  loadingCaption: { fontSize: 15, marginTop: 4, textAlign: "center" },
  progressTrack: {
    width: 200,
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
    marginTop: 22,
  },
  progressFill: { height: "100%", borderRadius: 3 },
  onboarding: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
    paddingVertical: 24,
  },
  card: {
    width: "100%",
    maxWidth: 440,
    borderRadius: 24,
    borderWidth: 1,
    padding: 22,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  brand: { fontSize: 17, fontWeight: "800" },
  stepBody: { marginTop: 18, minHeight: 240 },
  illustration: { fontSize: 56, textAlign: "center", marginBottom: 8 },
  title: { fontSize: 24, fontWeight: "800", textAlign: "center", marginBottom: 6 },
  sub: { fontSize: 15, textAlign: "center", marginBottom: 14, lineHeight: 21 },
  label: { fontSize: 14, fontWeight: "700", marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  error: { marginTop: 8, fontSize: 13 },
  preview: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: 14,
    paddingVertical: 12,
    marginBottom: 14,
  },
  previewIcon: { fontSize: 30 },
  previewLabel: { fontSize: 16, fontWeight: "700" },
  optionsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    justifyContent: "center",
  },
  option: {
    width: "30%",
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: "center",
  },
  optionIcon: { fontSize: 28 },
  optionLabel: { fontSize: 13, fontWeight: "600", marginTop: 4 },
  optionsList: { gap: 10 },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  swatch: { width: 22, height: 22, borderRadius: 11 },
  later: {
    textAlign: "center",
    marginTop: 16,
    fontSize: 15,
    fontWeight: "600",
    textDecorationLine: "underline",
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 20,
  },
  backButton: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  primaryButton: {
    borderRadius: 999,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  primaryText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
});

// The garden scene — ported from the web app's Garden.tsx.
// garden-day.png as the cinematic backdrop, plants layered from the sprite
// atlas with continuous growth (sprout -> young -> full, blended by
// opacity), Day 0 = only a seed in the soil, gentle sway, drifting light
// particles, and a watering animation (droplets + glow) on tick.
// NO plant name labels inside the garden — by design.

import React, { useEffect, useRef } from "react";
import {
  Animated,
  Easing,
  ImageBackground,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import {
  growth,
  plantScale,
  stageOpacities,
  type Habit,
} from "../model";
import type { Palette } from "../themes";
import { Sprite } from "./Sprite";

const gardenDay = require("../../assets/garden-day.png");

const BOX_W = 110;
const BOX_H = 160;
const MINI_W = 25;
const MINI_H = 36;

function plantPosition(i: number, total: number): { xPct: number; yPct: number } {
  const x =
    total === 1
      ? 50
      : 18 + (i % 6) * (64 / (Math.min(total, 6) - 1 || 1));
  const row = Math.floor(i / 6);
  const y = 19 + (i % 2) * 9 + (row % 3) * 5;
  return { xPct: x, yPct: y };
}

function Sway({ children, delay }: { children: React.ReactNode; delay: number }) {
  const rot = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(rot, {
          toValue: 1,
          duration: 2600,
          delay,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(rot, {
          toValue: -1,
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(rot, {
          toValue: 0,
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [rot, delay]);
  const rotate = rot.interpolate({
    inputRange: [-1, 1],
    outputRange: ["-2.2deg", "2.2deg"],
  });
  return (
    <Animated.View style={{ transform: [{ rotate }] }}>{children}</Animated.View>
  );
}

function Droplet({ index }: { index: number }) {
  const y = useRef(new Animated.Value(0)).current;
  const o = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.delay(index * 120),
        Animated.parallel([
          Animated.timing(y, {
            toValue: 1,
            duration: 700,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(o, { toValue: 1, duration: 120, useNativeDriver: true }),
            Animated.timing(o, { toValue: 0, duration: 580, useNativeDriver: true }),
          ]),
        ]),
        Animated.timing(y, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [y, o, index]);
  const translateY = y.interpolate({ inputRange: [0, 1], outputRange: [-6, 46] });
  return (
    <Animated.View
      style={{
        position: "absolute",
        left: `${15 + index * 14}%`,
        top: 0,
        opacity: o,
        transform: [{ translateY }],
      }}
    >
      <View
        style={{
          width: 7,
          height: 10,
          borderRadius: 4,
          backgroundColor: "#7CC4E8",
          borderWidth: 1,
          borderColor: "rgba(255,255,255,0.7)",
        }}
      />
    </Animated.View>
  );
}

function Droplets({ palette }: { palette: Palette }) {
  return (
    <View style={styles.watering} pointerEvents="none">
      <View
        style={[
          styles.waterGlow,
          { backgroundColor: palette.golden, opacity: 0.35 },
        ]}
      />
      {[0, 1, 2, 3, 4, 5].map((j) => (
        <Droplet key={j} index={j} />
      ))}
    </View>
  );
}

function Particle({ delay, left, top, size }: { delay: number; left: string; top: string; size: number }) {
  const drift = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0.25)).current;
  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(drift, { toValue: 1, duration: 7000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.sequence([
            Animated.timing(opacity, { toValue: 0.9, duration: 3500, useNativeDriver: true }),
            Animated.timing(opacity, { toValue: 0.25, duration: 3500, useNativeDriver: true }),
          ]),
        ]),
        Animated.timing(drift, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [drift, opacity, delay]);
  const translateY = drift.interpolate({ inputRange: [0, 1], outputRange: [0, -26] });
  const translateX = drift.interpolate({ inputRange: [0, 1], outputRange: [0, 14] });
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: "absolute",
        left,
        top,
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: "#F5D99A",
        opacity,
        transform: [{ translateX }, { translateY }],
      }}
    />
  );
}

export function Garden({
  habits,
  month,
  watering,
  mini = false,
  palette,
  monthLabel,
}: {
  habits: Habit[];
  month: string;
  watering?: string;
  mini?: boolean;
  palette: Palette;
  monthLabel: string;
}) {
  const { width } = useWindowDimensions();
  const gardenWidth = mini ? width : width - 32;
  const gardenHeight = mini ? 110 : Math.round((width - 32) * 0.62);
  const boxW = mini ? MINI_W : BOX_W;
  const boxH = mini ? MINI_H : BOX_H;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={`${monthLabel} garden with ${habits.length} ${
        habits.length === 1 ? "plant" : "plants"
      }. ${habits
        .map((h) => `${h.name}: ${growth(h, month).toFixed(1)}% grown`)
        .join(". ")}`}
      style={[styles.garden, { width: gardenWidth, height: gardenHeight }]}
    >
      <ImageBackground
        source={gardenDay}
        style={StyleSheet.absoluteFill}
        imageStyle={{ borderRadius: mini ? 12 : 20 }}
        resizeMode="cover"
      >
        <View
          style={[StyleSheet.absoluteFill, { backgroundColor: palette.nightWash }]}
        />
        {/* Warm sunbeam glow, top-left */}
        <View
          pointerEvents="none"
          style={[
            styles.sunbeam,
            { backgroundColor: palette.golden, opacity: mini ? 0.1 : 0.16 },
          ]}
        />
        {!mini && (
          <>
            <Particle delay={0} left="12%" top="22%" size={6} />
            <Particle delay={1800} left="38%" top="12%" size={5} />
            <Particle delay={3200} left="64%" top="26%" size={6} />
            <Particle delay={900} left="82%" top="14%" size={4} />
            <Particle delay={2600} left="52%" top="34%" size={4} />
          </>
        )}

        {habits.map((h, i) => {
          const g = growth(h, month);
          const { xPct, yPct } = plantPosition(i, habits.length);
          const op = stageOpacities(g);
          const scale = plantScale(g, h.plantId);
          const cell = mini ? boxW : boxW * 0.92;
          return (
            <View
              key={h.id}
              style={[
                styles.plantPosition,
                {
                  left: `${xPct}%`,
                  bottom: `${yPct}%`,
                  width: boxW,
                  height: boxH,
                  marginLeft: -boxW / 2,
                },
              ]}
            >
              {/* soil patch */}
              <View style={[styles.soil, { backgroundColor: "#4A3220" }]} />
              {g === 0 ? (
                <View style={styles.seedMarker} />
              ) : (
                <View style={[styles.plantGrowth, { transform: [{ scale }] }]}>
                  <Sway delay={i * 400}>
                    <View style={{ width: cell, height: cell }}>
                      <View style={[StyleSheet.absoluteFill, { opacity: op.sprout }]}>
                        <Sprite id="sprout" young size={cell} />
                      </View>
                      <View style={[StyleSheet.absoluteFill, { opacity: op.young }]}>
                        <Sprite id={h.plantId} young size={cell} />
                      </View>
                      <View style={[StyleSheet.absoluteFill, { opacity: op.full }]}>
                        <Sprite id={h.plantId} size={cell} />
                      </View>
                    </View>
                  </Sway>
                </View>
              )}
              {watering === h.id && <Droplets palette={palette} />}
            </View>
          );
        })}

        {!mini && (
          <View style={styles.gardenBottom}>
            <Text style={styles.gardenBottomText}>
              <Text style={styles.liveDot}>● </Text>A little care. A little growth.
            </Text>
            <Text style={styles.gardenBottomText}>
              {habits.length} {habits.length === 1 ? "plant" : "plants"} growing
            </Text>
          </View>
        )}
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  garden: {
    borderRadius: 20,
    overflow: "hidden",
    alignSelf: "center",
    backgroundColor: "#2E7D4F",
  },
  sunbeam: {
    position: "absolute",
    top: -60,
    left: -40,
    width: 260,
    height: 260,
    borderRadius: 130,
  },
  plantPosition: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  soil: {
    position: "absolute",
    bottom: 0,
    width: "86%",
    height: 10,
    borderRadius: 5,
    opacity: 0.85,
  },
  seedMarker: {
    width: 9,
    height: 7,
    borderRadius: 4,
    backgroundColor: "#5A3A22",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
    marginBottom: 4,
  },
  plantGrowth: {
    alignItems: "center",
    justifyContent: "flex-end",
    marginBottom: 2,
  },
  watering: {
    position: "absolute",
    top: -30,
    left: 0,
    right: 0,
    height: 70,
  },
  waterGlow: {
    position: "absolute",
    top: 6,
    left: "18%",
    right: "18%",
    height: 34,
    borderRadius: 17,
  },
  gardenBottom: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: "rgba(20, 40, 24, 0.45)",
  },
  gardenBottomText: {
    color: "#F6F1E3",
    fontSize: 12,
    fontWeight: "600",
  },
  liveDot: {
    color: "#E9B44C",
  },
});

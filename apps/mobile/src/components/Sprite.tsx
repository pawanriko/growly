// Plant sprite rendered from the shared atlas (plants.png / plants-young.png).
// The atlas is 4 columns x 3 rows of 362x362 cells (1448x1086 total),
// 12 sprites in the same order as the plants list in model.ts.
// "sprout" is sprite index 11. Cropping is done with an overflow-hidden
// frame and a negatively offset full-atlas image — the same framing the
// web app gets from CSS background-position.

import React from "react";
import { Image, StyleSheet, View, type ImageStyle, type ViewStyle } from "react-native";
import { plants, stageOpacities, type PlantId } from "../model";

const plantsImg = require("../../assets/plants.png");
const plantsYoungImg = require("../../assets/plants-young.png");

const COLS = 4;
const ROWS = 3;

export function spriteIndex(id: PlantId | "sprout"): number {
  if (id === "sprout") return 11;
  return plants.findIndex((p) => p.id === id);
}

export function Sprite({
  id,
  young = false,
  size,
  style,
}: {
  id: PlantId | "sprout";
  young?: boolean;
  /** Width/height of one atlas cell on screen. */
  size: number;
  style?: ViewStyle;
}) {
  const index = spriteIndex(id);
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return (
    <View
      style={[
        { width: size, height: size, overflow: "hidden" },
        style,
      ]}
    >
      <Image
        source={young ? plantsYoungImg : plantsImg}
        style={
          {
            width: size * COLS,
            height: size * ROWS,
            marginLeft: -col * size,
            marginTop: -row * size,
          } as ImageStyle
        }
        resizeMode="stretch"
      />
    </View>
  );
}

/** A habit's thumbnail at its real growth stage — the same stage blending
 * the garden uses (sprout -> young -> full). At 0% the garden shows only
 * a seed, so the thumbnail shows a seed too, never a mature plant. */
export function StageSprite({
  id,
  growthPercent,
  size,
}: {
  id: PlantId;
  growthPercent: number;
  size: number;
}) {
  if (growthPercent <= 0) {
    return (
      <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
        <View style={styles.seed} />
      </View>
    );
  }
  const op = stageOpacities(growthPercent);
  return (
    <View style={{ width: size, height: size }}>
      <View style={[StyleSheet.absoluteFill, { opacity: op.sprout }]}>
        <Sprite id="sprout" young size={size} />
      </View>
      <View style={[StyleSheet.absoluteFill, { opacity: op.young }]}>
        <Sprite id={id} young size={size} />
      </View>
      <View style={[StyleSheet.absoluteFill, { opacity: op.full }]}>
        <Sprite id={id} size={size} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  seed: {
    width: 14,
    height: 11,
    borderRadius: 6,
    backgroundColor: "#8A5A33",
    borderWidth: 1,
    borderColor: "#3E2716",
  },
});

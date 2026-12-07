// Plant sprite rendered from the shared atlas (plants.png / plants-young.png).
// The atlas is 4 columns x 3 rows of 362x362 cells (1448x1086 total),
// 12 sprites in the same order as the plants list in model.ts.
// "sprout" is sprite index 11. Cropping is done with an overflow-hidden
// frame and a negatively offset full-atlas image — the same framing the
// web app gets from CSS background-position.

import React from "react";
import { Image, View, type ImageStyle, type ViewStyle } from "react-native";
import { plants, type PlantId } from "../model";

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

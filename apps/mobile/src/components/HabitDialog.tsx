// Add / edit habit sheet — ported from the web app's HabitDialog.tsx.
// Fields: habit name, visual plant picker (all 11 plants), optional
// reminder time (HH:MM). Saving a new habit plants a seed (Day 0).
// Editing offers Delete; deleting never brings the habit back.

import React, { useState } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { plants, type Habit, type PlantId } from "../model";
import type { Palette } from "../themes";
import { Sprite } from "./Sprite";

export function HabitDialog({
  visible,
  editing,
  palette,
  onSave,
  onDelete,
  onClose,
}: {
  visible: boolean;
  editing: Habit | null;
  palette: Palette;
  onSave: (name: string, plantId: PlantId, reminder: string) => void;
  onDelete: (habit: Habit) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(editing?.name ?? "");
  const [plantId, setPlantId] = useState<PlantId>(editing?.plantId ?? "sunflower");
  const [reminder, setReminder] = useState(editing?.reminder ?? "");
  const [error, setError] = useState("");

  // Reset the form whenever the dialog opens for a different habit.
  React.useEffect(() => {
    if (visible) {
      setName(editing?.name ?? "");
      setPlantId(editing?.plantId ?? "sunflower");
      setReminder(editing?.reminder ?? "");
      setError("");
    }
  }, [visible, editing]);

  const validReminder =
    reminder.trim() === "" || /^([01]\d|2[0-3]):[0-5]\d$/.test(reminder.trim());

  const save = () => {
    if (!name.trim()) {
      setError("Give your habit a name.");
      return;
    }
    if (!validReminder) {
      setError("Reminder must be a time like 07:00.");
      return;
    }
    onSave(name.trim(), plantId, reminder.trim());
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.headingRow}>
              <Text style={[styles.heading, { color: palette.text }]}>
                {editing ? "Edit habit" : "Plant a habit"}
              </Text>
              <TouchableOpacity onPress={onClose} accessibilityLabel="Close">
                <Text style={[styles.close, { color: palette.textMuted }]}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={[styles.label, { color: palette.text }]}>Habit name</Text>
            <TextInput
              value={name}
              onChangeText={(v) => {
                setName(v);
                setError("");
              }}
              placeholder="e.g. Morning walk"
              placeholderTextColor={palette.textMuted}
              maxLength={60}
              style={[styles.input, { borderColor: palette.border, color: palette.text, backgroundColor: palette.surface }]}
            />

            <Text style={[styles.label, { color: palette.text }]}>Choose a plant</Text>
            <Text style={[styles.hint, { color: palette.textMuted }]}>
              Any plant can grow any habit — pick the one you like.
            </Text>
            <View style={styles.plantGrid}>
              {plants.map((p) => (
                <TouchableOpacity
                  key={p.id}
                  onPress={() => setPlantId(p.id)}
                  accessibilityState={{ selected: plantId === p.id }}
                  accessibilityLabel={`${p.name} plant`}
                  style={[
                    styles.plantCell,
                    { borderColor: palette.border, backgroundColor: palette.surface },
                    plantId === p.id && { borderColor: palette.golden, borderWidth: 2, backgroundColor: palette.goldenSoft },
                  ]}
                >
                  <Sprite id={p.id} size={54} />
                  <Text style={[styles.plantName, { color: palette.text }]} numberOfLines={1}>
                    {p.name}
                  </Text>
                  <Text style={[styles.plantNote, { color: palette.textMuted }]} numberOfLines={1}>
                    {p.note}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={[styles.label, { color: palette.text }]}>Reminder time (optional)</Text>
            <TextInput
              value={reminder}
              onChangeText={setReminder}
              placeholder="07:00"
              placeholderTextColor={palette.textMuted}
              keyboardType="numbers-and-punctuation"
              maxLength={5}
              style={[styles.input, { borderColor: palette.border, color: palette.text, backgroundColor: palette.surface }]}
            />

            {error ? <Text style={[styles.error, { color: palette.danger }]}>{error}</Text> : null}

            <TouchableOpacity
              onPress={save}
              style={[styles.primaryButton, { backgroundColor: palette.green }]}
            >
              <Text style={styles.primaryText}>
                {editing ? "Save changes" : "Plant my seed"}
              </Text>
            </TouchableOpacity>

            {editing && (
              <TouchableOpacity
                onPress={() => onDelete(editing)}
                style={[styles.deleteButton, { borderColor: palette.danger }]}
              >
                <Text style={[styles.deleteText, { color: palette.danger }]}>Delete this habit</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    padding: 20,
    paddingBottom: 32,
    maxHeight: "88%",
  },
  headingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  heading: { fontSize: 22, fontWeight: "800" },
  close: { fontSize: 20, padding: 6 },
  label: { fontSize: 14, fontWeight: "700", marginTop: 12, marginBottom: 6 },
  hint: { fontSize: 13, marginBottom: 8 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  plantGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  plantCell: {
    width: "31%",
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: "center",
  },
  plantName: { fontSize: 12, fontWeight: "700", marginTop: 2 },
  plantNote: { fontSize: 10 },
  error: { marginTop: 10, fontSize: 13 },
  primaryButton: {
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 20,
  },
  primaryText: { color: "#FFFFFF", fontSize: 16, fontWeight: "700" },
  deleteButton: {
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 12,
  },
  deleteText: { fontSize: 15, fontWeight: "700" },
});

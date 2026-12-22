import {
  addExerciseBlock,
  addExerciseToBlock,
  addSupersetBlock,
  moveBlock,
  replaceDay,
} from "@forge/core/plans/day-editor";
import { isSupersetBlock } from "@forge/core/plans/day-blocks";
import {
  resolveDayLocation,
  type DaySelection,
} from "@forge/core/plans/plan-day-navigator";
import { isDayEditable, isExerciseEditable } from "@forge/core/plans/plan-editability";
import type { Block, Day, Exercise, WorkoutPlan } from "@forge/core/plans/workout-plan";
import { ArrowDown, ArrowUp, CalendarCog, ChevronRight, Plus } from "lucide-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { Badge, Button, Card, IconButton, Message, Text, TextField } from "@/components/ui";
import { makeStyles, useTheme } from "@/theme/theme";
import { radius, space } from "@/theme/tokens";
import { DayPicker } from "../plan/day-picker";
import { DayView } from "../plan/day-view";
import { summarizeSets } from "../plan/format";
import { ExerciseEditorSheet } from "./exercise-editor-sheet";
import { StructureMenu } from "./structure-menu";

/** Edits a plan day by day: tap an exercise to change it in a sheet. */
export function PlanEditor({
  plan,
  onChange,
  initialSelection = { weekPos: 0, dayPos: 0 },
}: {
  plan: WorkoutPlan;
  onChange: (plan: WorkoutPlan) => void;
  initialSelection?: DaySelection;
}) {
  const styles = useStyles();
  const [picked, setPicked] = useState(initialSelection);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const location = resolveDayLocation(plan, picked.weekPos, picked.dayPos);
  const selection = location ? picked : { weekPos: 0, dayPos: 0 };
  const day = location?.day ?? plan.weeks[0].days[0];
  const setDay = (next: Day) => onChange(replaceDay(plan, selection.weekPos, selection.dayPos, next));

  /** Opens whatever was just added, since the next step is always to fill it in. */
  function addAndEdit(next: Day, added: (day: Day) => Exercise) {
    setDay(next);
    setEditingId(added(next).id);
  }

  return (
    <View style={styles.editor}>
      <View style={styles.toolbar}>
        <View style={styles.picker}>
          <DayPicker alwaysShow plan={plan} selection={selection} onSelect={setPicked} />
        </View>
        <IconButton filled icon={CalendarCog} label="Edit weeks and days" onPress={() => setMenuOpen(true)} />
      </View>

      {isDayEditable(day) ? (
        <>
          <TextField
            label="Day name"
            placeholder={`Day ${selection.dayPos + 1}`}
            value={day.name ?? ""}
            onChangeText={(name) => setDay({ ...day, name: name || undefined })}
          />
          {day.blocks.map((block, blockPos) => (
            <BlockEditor
              key={block.id}
              block={block}
              isFirst={blockPos === 0}
              isLast={blockPos === day.blocks.length - 1}
              onEdit={setEditingId}
              onMove={(direction) => setDay(moveBlock(day, blockPos, direction))}
              onAddExercise={() =>
                addAndEdit(addExerciseToBlock(day, blockPos), (next) => next.blocks[blockPos].exercises.at(-1)!)
              }
            />
          ))}
          <View style={styles.add}>
            <Button
              label="Exercise"
              accessibilityLabel="Add exercise"
              icon={Plus}
              variant="secondary"
              style={styles.addButton}
              onPress={() => addAndEdit(addExerciseBlock(day), (next) => next.blocks.at(-1)!.exercises[0])}
            />
            <Button
              label="Superset"
              accessibilityLabel="Add superset"
              icon={Plus}
              variant="secondary"
              style={styles.addButton}
              onPress={() => addAndEdit(addSupersetBlock(day), (next) => next.blocks.at(-1)!.exercises[0])}
            />
          </View>
        </>
      ) : (
        <>
          <Message tone="neutral">This day has been trained, so it can’t be changed.</Message>
          <DayView day={day} />
        </>
      )}

      <ExerciseEditorSheet day={day} exerciseId={editingId} onChange={setDay} onClose={() => setEditingId(null)} />
      <StructureMenu
        open={menuOpen}
        plan={plan}
        selection={selection}
        onChange={(next, nextSelection) => {
          onChange(next);
          setPicked(nextSelection);
        }}
        onClose={() => setMenuOpen(false)}
      />
    </View>
  );
}

function BlockEditor({
  block,
  isFirst,
  isLast,
  onEdit,
  onMove,
  onAddExercise,
}: {
  block: Block;
  isFirst: boolean;
  isLast: boolean;
  onEdit: (exerciseId: string) => void;
  onMove: (direction: -1 | 1) => void;
  onAddExercise: () => void;
}) {
  const styles = useStyles();
  const superset = isSupersetBlock(block);
  return (
    <Card style={styles.block}>
      {superset ? (
        <View style={styles.blockHeader}>
          <Badge label={block.label ?? "Superset"} tone="accent" />
          <View style={styles.blockActions}>
            <IconButton icon={ArrowUp} label="Move superset up" tone="muted" disabled={isFirst} onPress={() => onMove(-1)} />
            <IconButton icon={ArrowDown} label="Move superset down" tone="muted" disabled={isLast} onPress={() => onMove(1)} />
          </View>
        </View>
      ) : null}
      {block.exercises.map((exercise, index) => (
        <View key={exercise.id} style={(index > 0 || superset) && styles.divided}>
          <ExerciseSummary exercise={exercise} onPress={() => onEdit(exercise.id)} />
        </View>
      ))}
      {superset ? (
        <View style={styles.divided}>
          <Button label="Add to superset" icon={Plus} variant="ghost" size="sm" onPress={onAddExercise} style={styles.addTo} />
        </View>
      ) : null}
    </Card>
  );
}

function ExerciseSummary({ exercise, onPress }: { exercise: Exercise; onPress: () => void }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const editable = isExerciseEditable(exercise);
  const summary = summarizeSets(exercise.sets);
  return (
    <Pressable
      role="button"
      accessibilityLabel={`Edit ${exercise.name || "new exercise"}, ${summary.replaceAll("\n", ", ")}`}
      disabled={!editable}
      onPress={onPress}
      style={({ pressed }) => [styles.exercise, pressed && styles.pressed, !editable && styles.locked]}
    >
      <View style={styles.exerciseText}>
        <Text variant="heading" tone={exercise.name ? "text" : "warning"}>
          {exercise.name || "Choose an exercise"}
        </Text>
        <Text variant="label" tone="muted" numeric>
          {summary}
        </Text>
        {exercise.notes ? (
          <Text variant="caption" tone="faint" numberOfLines={2}>
            {exercise.notes}
          </Text>
        ) : null}
      </View>
      {editable ? <ChevronRight size={18} color={colors.faint} /> : null}
    </Pressable>
  );
}

const useStyles = makeStyles((colors) => ({
  editor: { gap: space.lg },
  toolbar: { flexDirection: "row", alignItems: "flex-start", gap: space.sm },
  picker: { flex: 1, minWidth: 0, overflow: "hidden" },
  block: { gap: 0, padding: 0, overflow: "hidden" },
  blockHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: space.lg,
    paddingRight: space.xs,
  },
  blockActions: { flexDirection: "row" },
  divided: { borderTopWidth: 1, borderTopColor: colors.line },
  exercise: { flexDirection: "row", alignItems: "center", gap: space.md, padding: space.lg },
  exerciseText: { flex: 1, minWidth: 0, gap: space.xs },
  pressed: { backgroundColor: colors.raised },
  locked: { opacity: 0.5 },
  addTo: { borderRadius: radius.sm, margin: space.xs },
  add: { flexDirection: "row", gap: space.sm },
  addButton: { flex: 1 },
}));

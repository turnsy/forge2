import {
  appendSet,
  canRemoveExercise,
  findExercise,
  moveBlock,
  moveExerciseInBlock,
  removeExercise,
  updateExercise,
} from "@forge/core/plans/day-editor";
import { exerciseHasPercentageSets, getEffectiveExerciseBasis } from "@forge/core/plans/display";
import type { Day, Exercise } from "@forge/core/plans/workout-plan";
import { ArrowDown, ArrowUp, Play, Plus, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { View } from "react-native";
import { Button, ListGroup, ListRow, Sheet, Text, TextField } from "@/components/ui";
import { makeStyles } from "@/theme/theme";
import { space } from "@/theme/tokens";
import { ExercisePicker } from "../exercises/exercise-picker";
import { useExerciseVideos } from "../exercises/use-exercise-videos";
import { VideoSheet, type VideoTarget } from "../exercises/video-sheet";
import { SetEditorRow } from "./set-editor-row";
import { SetOptionsSheet } from "./set-options-sheet";

/** Edits one exercise. Changes apply straight away; the plan's Save keeps them. */
export function ExerciseEditorSheet({
  day,
  exerciseId,
  onChange,
  onClose,
}: {
  day: Day;
  /** The sheet is open while an exercise is chosen. */
  exerciseId: string | null;
  onChange: (day: Day) => void;
  onClose: () => void;
}) {
  const location = exerciseId ? findExercise(day, exerciseId) : null;
  const exercise = location ? day.blocks[location.blockPos].exercises[location.exercisePos] : null;
  return (
    <Sheet
      tall
      open={exercise !== null}
      title={exercise?.name || "New exercise"}
      onClose={onClose}
      footer={<Button label="Done" onPress={onClose} />}
    >
      {exercise ? (
        <ExerciseEditor key={exercise.id} day={day} exercise={exercise} onChange={onChange} onClose={onClose} />
      ) : null}
    </Sheet>
  );
}

function ExerciseEditor({
  day,
  exercise,
  onChange,
  onClose,
}: {
  day: Day;
  exercise: Exercise;
  onChange: (day: Day) => void;
  onClose: () => void;
}) {
  const styles = useStyles();
  const videos = useExerciseVideos(day);
  const [optionsFor, setOptionsFor] = useState<number | null>(null);
  const [video, setVideo] = useState<VideoTarget | null>(null);

  const location = findExercise(day, exercise.id)!;
  const block = day.blocks[location.blockPos];
  const inSuperset = block.exercises.length > 1;
  const position = inSuperset ? location.exercisePos : location.blockPos;
  const siblings = inSuperset ? block.exercises.length : day.blocks.length;
  const move = (direction: -1 | 1) =>
    onChange(
      inSuperset
        ? moveExerciseInBlock(day, location, direction)
        : moveBlock(day, location.blockPos, direction),
    );
  const change = (next: Exercise) => onChange(updateExercise(day, location, () => next));
  const hasResults = exercise.sets.some((set) => set.status !== "planned");
  const videoUrl = videos[exercise.resolvedExerciseId ?? ""] ?? null;

  return (
    <>
      <ExercisePicker
        label="Exercise"
        value={exercise.name}
        onPick={({ id, name }) => change({ ...exercise, name, resolvedExerciseId: id })}
      />
      <View style={styles.sets}>
        <Text variant="caption" tone="muted">
          Sets
        </Text>
        {exercise.sets.map((set, setPos) => (
          <SetEditorRow
            key={set.id}
            exercise={exercise}
            setPos={setPos}
            onChange={change}
            onOptions={() => setOptionsFor(setPos)}
          />
        ))}
        <Button label="Add set" icon={Plus} variant="ghost" size="sm" onPress={() => change(appendSet(exercise))} />
      </View>
      {exerciseHasPercentageSets(exercise) ? (
        <ExercisePicker
          label="Percentages based on"
          value={getEffectiveExerciseBasis(exercise)}
          onPick={({ id, name }) => {
            const isItself = name.trim().toLowerCase() === exercise.name.trim().toLowerCase();
            change({
              ...exercise,
              basisRaw: isItself ? undefined : name,
              resolvedBasisExerciseId: isItself ? undefined : id,
            });
          }}
        />
      ) : null}
      <TextField
        label="Notes"
        placeholder="Cues for the athlete"
        multiline
        value={exercise.notes ?? ""}
        onChangeText={(notes) => change({ ...exercise, notes: notes || undefined })}
      />
      <ListGroup>
        <ListRow
          title={videoUrl ? "Change video" : "Add video"}
          icon={Play}
          disabled={!exercise.resolvedExerciseId}
          onPress={() => setVideo({ id: exercise.resolvedExerciseId!, name: exercise.name, videoUrl })}
        />
        <ListRow title="Move up" icon={ArrowUp} trailing={null} disabled={position === 0} onPress={() => move(-1)} />
        <ListRow
          title="Move down"
          icon={ArrowDown}
          trailing={null}
          disabled={position === siblings - 1}
          onPress={() => move(1)}
        />
        <ListRow
          title="Delete exercise"
          icon={Trash2}
          tone="danger"
          trailing={null}
          disabled={hasResults || !canRemoveExercise(day, location.blockPos)}
          onPress={() => {
            onChange(removeExercise(day, location));
            onClose();
          }}
        />
      </ListGroup>
      <SetOptionsSheet
        exercise={exercise}
        setPos={optionsFor}
        onChange={change}
        onClose={() => setOptionsFor(null)}
      />
      <VideoSheet target={video} onClose={() => setVideo(null)} />
    </>
  );
}

const useStyles = makeStyles(() => ({ sets: { gap: space.sm } }));

import { errorMessage } from "@forge/core/api/errors";
import type { ExerciseSearchOption } from "@forge/core/exercises/types";
import { WEIGHT_UNITS, normalizeWeightUnit, type WeightUnit } from "@forge/core/maxes/units";
import { useState } from "react";
import { Button, Message, SegmentedControl, Sheet, TextField } from "@/components/ui";
import { normalizeDecimal } from "@/components/ui/value-entry";
import { ExercisePicker } from "../exercises/exercise-picker";
import { useSaveMax } from "./use-maxes";

export type MaxDraft = {
  /** Null when adding a max for an exercise still to be chosen. */
  exercise: ExerciseSearchOption | null;
  value: number | null;
  unit: string;
};

const UNIT_OPTIONS = WEIGHT_UNITS.map((unit) => ({ value: unit, label: unit }));

export function MaxFormSheet({
  athleteId,
  draft,
  onClose,
}: {
  athleteId: string | null;
  /** The sheet is open while there is one. */
  draft: MaxDraft | null;
  onClose: () => void;
}) {
  return (
    <Sheet open={draft !== null} title={draft?.exercise ? `Update ${draft.exercise.name}` : "Add max"} onClose={onClose}>
      {draft ? <MaxForm athleteId={athleteId} draft={draft} onSaved={onClose} /> : null}
    </Sheet>
  );
}

function MaxForm({
  athleteId,
  draft,
  onSaved,
}: {
  athleteId: string | null;
  draft: MaxDraft;
  onSaved: () => void;
}) {
  const [exercise, setExercise] = useState(draft.exercise);
  const [value, setValue] = useState(draft.value === null ? "" : String(draft.value));
  const [unit, setUnit] = useState<WeightUnit>(normalizeWeightUnit(draft.unit) ?? "kg");
  const save = useSaveMax(athleteId);
  const weight = Number(value);
  const valid = exercise !== null && Number.isFinite(weight) && weight > 0;

  return (
    <>
      {draft.exercise ? null : (
        <ExercisePicker label="Exercise" value={exercise?.name ?? ""} onPick={setExercise} />
      )}
      <TextField
        label="One-rep max"
        placeholder="0"
        keyboardType="decimal-pad"
        value={value}
        onChangeText={(next) => setValue(normalizeDecimal(next))}
      />
      <SegmentedControl label="Unit" options={UNIT_OPTIONS} value={unit} onChange={setUnit} />
      <Message>{save.error ? errorMessage(save.error, "Could not save max.") : null}</Message>
      <Button
        label="Save max"
        disabled={!valid}
        loading={save.isPending}
        onPress={() => {
          if (exercise) save.mutate({ exerciseId: exercise.id, value: weight, unit }, { onSuccess: onSaved });
        }}
      />
    </>
  );
}

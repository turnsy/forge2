import { isPresetLoadUnit, PRESET_LOAD_UNITS } from "@forge/core/plans/load-units";
import {
  disablePercentageTarget,
  enablePercentageTarget,
  updateTargetUnit,
} from "@forge/core/plans/percentage-load";
import { copySetToAll, moveSet, removeSet, updatePlannedSet } from "@forge/core/plans/day-editor";
import { isSetEditable } from "@forge/core/plans/plan-editability";
import type { Exercise } from "@forge/core/plans/workout-plan";
import { ArrowDown, ArrowUp, Copy, Trash2 } from "lucide-react-native";
import { useState } from "react";
import { ListGroup, ListRow, SegmentedControl, Sheet, TextField } from "@/components/ui";

const LOAD_TYPES = [
  { value: "absolute", label: "Weight" },
  { value: "percentage", label: "% of max" },
] as const;

const CUSTOM = "custom";
const UNITS = [...PRESET_LOAD_UNITS, CUSTOM].map((unit) => ({
  value: unit as string,
  label: unit === CUSTOM ? "Other" : unit,
}));

/** Everything about a set beyond its two numbers. */
export function SetOptionsSheet({
  exercise,
  setPos,
  onChange,
  onClose,
}: {
  exercise: Exercise;
  /** The sheet is open while a set is chosen. */
  setPos: number | null;
  onChange: (exercise: Exercise) => void;
  onClose: () => void;
}) {
  return (
    <Sheet open={setPos !== null} title={`Set ${(setPos ?? 0) + 1}`} onClose={onClose}>
      {setPos === null ? null : (
        <SetOptions exercise={exercise} setPos={setPos} onChange={onChange} onClose={onClose} />
      )}
    </Sheet>
  );
}

function SetOptions({
  exercise,
  setPos,
  onChange,
  onClose,
}: {
  exercise: Exercise;
  setPos: number;
  onChange: (exercise: Exercise) => void;
  onClose: () => void;
}) {
  const planned = exercise.sets[setPos]?.planned;
  const [customUnit, setCustomUnit] = useState(
    planned?.type === "exact" && !isPresetLoadUnit(planned.target.unit),
  );
  if (planned?.type !== "exact") return null;
  const { target } = planned;
  const editableAt = (index: number) => exercise.sets[index] && isSetEditable(exercise.sets[index]);
  const finish = (next: Exercise) => {
    onChange(next);
    onClose();
  };

  return (
    <>
      <SegmentedControl
        label="Load type"
        options={LOAD_TYPES}
        value={target.type}
        onChange={(type) =>
          onChange(
            updatePlannedSet(exercise, setPos, {
              target: type === "percentage" ? enablePercentageTarget(target) : disablePercentageTarget(target),
            }),
          )
        }
      />
      <SegmentedControl
        label="Unit"
        options={UNITS}
        value={customUnit ? CUSTOM : target.unit}
        onChange={(unit) => {
          setCustomUnit(unit === CUSTOM);
          if (unit !== CUSTOM) {
            onChange(updatePlannedSet(exercise, setPos, { target: updateTargetUnit(target, unit) }));
          }
        }}
      />
      {customUnit ? (
        <TextField
          label="Custom unit"
          placeholder="e.g. mi"
          autoCapitalize="none"
          defaultValue={isPresetLoadUnit(target.unit) ? "" : target.unit}
          onChangeText={(unit) => {
            // A blank unit isn't valid, so the last one stays until there is another.
            if (unit.trim()) {
              onChange(updatePlannedSet(exercise, setPos, { target: updateTargetUnit(target, unit) }));
            }
          }}
        />
      ) : null}
      <TextField
        label="Set notes"
        placeholder="Tempo, rest, cues"
        value={planned.notes ?? ""}
        onChangeText={(notes) => onChange(updatePlannedSet(exercise, setPos, { notes: notes || undefined }))}
      />
      <ListGroup>
        <ListRow
          title="Copy to all sets"
          icon={Copy}
          trailing={null}
          disabled={exercise.sets.length < 2}
          onPress={() => finish(copySetToAll(exercise, setPos))}
        />
        <ListRow
          title="Move up"
          icon={ArrowUp}
          trailing={null}
          disabled={!editableAt(setPos - 1)}
          onPress={() => finish(moveSet(exercise, setPos, -1))}
        />
        <ListRow
          title="Move down"
          icon={ArrowDown}
          trailing={null}
          disabled={!editableAt(setPos + 1)}
          onPress={() => finish(moveSet(exercise, setPos, 1))}
        />
        <ListRow
          title="Delete set"
          icon={Trash2}
          tone="danger"
          trailing={null}
          disabled={exercise.sets.length < 2}
          onPress={() => finish(removeSet(exercise, setPos))}
        />
      </ListGroup>
    </>
  );
}

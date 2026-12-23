import { updatePlannedSet } from "@forge/core/plans/day-editor";
import { parseRepsInput } from "@forge/core/plans/parse-reps";
import { parseTargetNumber } from "@forge/core/plans/percentage-load";
import { isSetEditable } from "@forge/core/plans/plan-editability";
import type { Exercise } from "@forge/core/plans/workout-plan";
import { Ellipsis } from "lucide-react-native";
import { View } from "react-native";
import { IconButton, Text } from "@/components/ui";
import { normalizeDecimal } from "@/components/ui/value-entry";
import { makeStyles } from "@/theme/theme";
import { space, TOUCH_SIZE } from "@/theme/tokens";
import { formatActual, formatPlanned } from "../plan/format";
import { NumberInput } from "./number-input";

export function SetEditorRow({
  exercise,
  setPos,
  onChange,
  onOptions,
}: {
  exercise: Exercise;
  setPos: number;
  onChange: (exercise: Exercise) => void;
  onOptions: () => void;
}) {
  const styles = useStyles();
  const set = exercise.sets[setPos];
  const { planned } = set;
  const number = setPos + 1;

  if (!isSetEditable(set) || planned.type === "target") {
    return (
      <View style={styles.row}>
        <Text variant="caption" tone="faint" numeric style={styles.number}>
          {number}
        </Text>
        <Text tone="muted" style={styles.fixed}>
          {formatPlanned(set)}
        </Text>
        {set.status === "planned" ? null : (
          <Text variant="caption" tone={set.status === "completed" ? "success" : "warning"}>
            {set.status === "completed" ? formatActual(set) : "Skipped"}
          </Text>
        )}
      </View>
    );
  }

  const isPercentage = planned.target.type === "percentage";
  return (
    <View>
      <View style={styles.row}>
        <Text variant="caption" tone="faint" numeric style={styles.number}>
          {number}
        </Text>
        <NumberInput
          label={`Set ${number} reps`}
          value={String(planned.reps)}
          keyboardType="numbers-and-punctuation"
          parse={(text) => parseRepsInput(text) ?? undefined}
          onCommit={(reps) => onChange(updatePlannedSet(exercise, setPos, { reps }))}
        />
        <Text variant="label" tone="faint">
          ×
        </Text>
        <NumberInput
          label={`Set ${number} ${isPercentage ? "percentage" : "weight"}`}
          value={String(planned.target.value)}
          parse={(text) => parseTargetNumber(normalizeDecimal(text))}
          onCommit={(value) =>
            onChange(updatePlannedSet(exercise, setPos, { target: { ...planned.target, value } }))
          }
        />
        <Text variant="label" tone="muted" numberOfLines={1} style={styles.unit}>
          {isPercentage ? "%" : planned.target.unit}
        </Text>
        <IconButton icon={Ellipsis} label={`Set ${number} options`} tone="muted" onPress={onOptions} />
      </View>
      {planned.notes ? (
        <Text variant="caption" tone="faint" style={styles.notes}>
          {planned.notes}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  row: { flexDirection: "row", alignItems: "center", gap: space.sm, minHeight: TOUCH_SIZE },
  number: { width: 16 },
  fixed: { flex: 1 },
  unit: { width: 28 },
  notes: { paddingLeft: 24, paddingTop: space.xs },
}));

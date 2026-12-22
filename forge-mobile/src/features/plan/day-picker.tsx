import { dayHasSkippedSets, isDayResolved } from "@forge/core/athlete/plan/domain";
import { getDayTitle, getWeekTitle } from "@forge/core/plans/display";
import type { DaySelection } from "@forge/core/plans/plan-day-navigator";
import type { Day, WorkoutPlan } from "@forge/core/plans/workout-plan";
import { View } from "react-native";
import { Chip, ChipRow } from "@/components/ui";
import { makeStyles } from "@/theme/theme";
import { space } from "@/theme/tokens";

function dayDot(day: Day): "success" | "warning" | undefined {
  if (!isDayResolved(day)) return undefined;
  return dayHasSkippedSets(day) ? "warning" : "success";
}

/** Weeks above, that week's days below. Each row hides when there is only one choice. */
export function DayPicker({
  plan,
  selection,
  onSelect,
  alwaysShow = false,
}: {
  plan: WorkoutPlan;
  selection: DaySelection;
  onSelect: (selection: DaySelection) => void;
  /** Editing needs the rows even for a single day. */
  alwaysShow?: boolean;
}) {
  const styles = useStyles();
  const week = plan.weeks[selection.weekPos];
  return (
    <View style={styles.wrap}>
      {plan.weeks.length > 1 || alwaysShow ? (
        <ChipRow label="Weeks">
          {plan.weeks.map((item, weekPos) => (
            <Chip
              key={weekPos}
              label={getWeekTitle(item, weekPos)}
              selected={weekPos === selection.weekPos}
              dot={item.days.every(isDayResolved) ? "success" : undefined}
              onPress={() => onSelect({ weekPos, dayPos: 0 })}
            />
          ))}
        </ChipRow>
      ) : null}
      {week && (week.days.length > 1 || alwaysShow) ? (
        <ChipRow label="Days">
          {week.days.map((day, dayPos) => (
            <Chip
              key={dayPos}
              label={getDayTitle(day, dayPos)}
              selected={dayPos === selection.dayPos}
              dot={dayDot(day)}
              onPress={() => onSelect({ weekPos: selection.weekPos, dayPos })}
            />
          ))}
        </ChipRow>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(() => ({ wrap: { gap: space.sm } }));

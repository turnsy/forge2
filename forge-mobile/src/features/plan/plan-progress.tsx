import { computePlanCompletionPercent } from "@forge/core/athlete/plan/domain";
import type { WorkoutPlan } from "@forge/core/plans/workout-plan";
import { View } from "react-native";
import { ProgressBar, Text } from "@/components/ui";
import { makeStyles } from "@/theme/theme";
import { space } from "@/theme/tokens";

export function PlanProgress({ plan }: { plan: WorkoutPlan }) {
  const styles = useStyles();
  const percent = computePlanCompletionPercent(plan);
  return (
    <View style={styles.wrap}>
      <ProgressBar percent={percent} label="Plan completed" />
      <Text variant="caption" tone="muted" numeric>
        {percent}% complete
      </Text>
    </View>
  );
}

const useStyles = makeStyles(() => ({ wrap: { gap: space.sm } }));

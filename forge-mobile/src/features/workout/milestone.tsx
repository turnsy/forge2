import {
  milestoneDescription,
  milestoneTitle,
  type AthletePlanMilestone,
} from "@forge/core/athlete/plan/milestones";
import { CircleCheck } from "lucide-react-native";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button, Text } from "@/components/ui";
import { makeStyles, useTheme } from "@/theme/theme";
import { space } from "@/theme/tokens";

export function Milestone({
  milestone,
  onContinue,
}: {
  milestone: AthletePlanMilestone;
  onContinue: () => void;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <CircleCheck size={56} strokeWidth={1.5} color={colors.accent} />
      <View style={styles.copy}>
        <Text variant="display" align="center">
          {milestoneTitle(milestone)}
        </Text>
        <Text tone="muted" align="center">
          {milestoneDescription(milestone)}
        </Text>
      </View>
      <Button label={milestone.kind === "day" ? "Continue" : "Done"} onPress={onContinue} style={styles.button} />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  screen: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: space.xl,
    padding: space.xl,
    backgroundColor: colors.background,
  },
  copy: { alignItems: "center", gap: space.sm, maxWidth: 360 },
  button: { alignSelf: "center", minWidth: 200, marginTop: space.lg },
}));

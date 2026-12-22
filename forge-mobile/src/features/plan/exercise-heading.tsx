import { getEffectiveExerciseBasis, hasCustomBasis } from "@forge/core/plans/display";
import type { Exercise } from "@forge/core/plans/workout-plan";
import * as WebBrowser from "expo-web-browser";
import { Play } from "lucide-react-native";
import { View } from "react-native";
import { IconButton, Text } from "@/components/ui";
import { makeStyles } from "@/theme/theme";

/** An exercise's name, coaching notes and demo video. */
export function ExerciseHeading({ exercise, videoUrl }: { exercise: Exercise; videoUrl?: string | null }) {
  const styles = useStyles();
  const name = exercise.name || "New exercise";
  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        <Text variant="heading">{name}</Text>
        {hasCustomBasis(exercise) ? (
          <Text variant="caption" tone="muted">
            % of {getEffectiveExerciseBasis(exercise)}
          </Text>
        ) : null}
        {exercise.notes ? (
          <Text variant="caption" tone="muted">
            {exercise.notes}
          </Text>
        ) : null}
      </View>
      {videoUrl ? (
        <View style={styles.action}>
          <IconButton
            icon={Play}
            label={`Watch ${name} video`}
            tone="accent"
            onPress={() => void WebBrowser.openBrowserAsync(videoUrl)}
          />
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  row: { flexDirection: "row", alignItems: "flex-start" },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  action: { marginVertical: -10, marginRight: -10 },
}));

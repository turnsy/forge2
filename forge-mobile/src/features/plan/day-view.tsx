import { isSupersetBlock } from "@forge/core/plans/day-blocks";
import { getSetNotes } from "@forge/core/plans/display";
import type { Block, Day, Exercise, Set } from "@forge/core/plans/workout-plan";
import { View } from "react-native";
import { Badge, Card, Text } from "@/components/ui";
import { makeStyles } from "@/theme/theme";
import { space } from "@/theme/tokens";
import { useExerciseVideos } from "../exercises/use-exercise-videos";
import { ExerciseHeading } from "./exercise-heading";
import { formatActual, formatPlanned, groupSets } from "./format";

/** A day as prescribed and, where it has been trained, as performed. */
export function DayView({ day }: { day: Day }) {
  const styles = useStyles();
  const videos = useExerciseVideos(day);
  return (
    <View style={styles.day}>
      {day.notes ? <Text tone="muted">{day.notes}</Text> : null}
      {day.blocks.map((block) => (
        <BlockView key={block.id} block={block} videos={videos} />
      ))}
    </View>
  );
}

function BlockView({ block, videos }: { block: Block; videos: Record<string, string | null> }) {
  const styles = useStyles();
  return (
    <Card>
      {isSupersetBlock(block) ? <Badge label={block.label ?? "Superset"} tone="accent" /> : null}
      {block.exercises.map((exercise, index) => (
        <View key={exercise.id} style={[styles.exercise, index > 0 && styles.divided]}>
          <ExerciseHeading exercise={exercise} videoUrl={videos[exercise.resolvedExerciseId ?? ""]} />
          <SetLines exercise={exercise} />
        </View>
      ))}
    </Card>
  );
}

function SetLines({ exercise }: { exercise: Exercise }) {
  const styles = useStyles();
  return (
    <View style={styles.sets}>
      {groupSets(exercise.sets).map(({ count, set }) => (
        <View key={set.id}>
          <View style={styles.line}>
            <Text variant="label" tone={set.planned.type === "target" ? "text" : "muted"} numeric style={styles.planned}>
              {count > 1 ? `${count} sets of ${formatPlanned(set)}` : formatPlanned(set)}
            </Text>
            <SetResult set={set} />
          </View>
          {getSetNotes(set) ? (
            <Text variant="caption" tone="faint">
              {getSetNotes(set)}
            </Text>
          ) : null}
        </View>
      ))}
    </View>
  );
}

function SetResult({ set }: { set: Set }) {
  if (set.status === "skipped") {
    return (
      <Text variant="label" tone="warning">
        Skipped
      </Text>
    );
  }
  // An athlete partway through a day has results before the day is completed.
  if (set.status !== "completed" && !set.actual) return null;
  return (
    <Text variant="label" tone="success" numeric>
      {formatActual(set)}
    </Text>
  );
}

const useStyles = makeStyles((colors) => ({
  day: { gap: space.md },
  exercise: { gap: space.md },
  divided: { paddingTop: space.md, borderTopWidth: 1, borderTopColor: colors.line },
  sets: { gap: space.sm },
  line: { flexDirection: "row", justifyContent: "space-between", gap: space.md },
  planned: { flexShrink: 1 },
}));

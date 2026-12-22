import { formatDate } from "@forge/core/format/date";
import { maxSourceLabel } from "@forge/core/maxes/source-label";
import { useState } from "react";
import { Badge, Button, EmptyState, ListGroup, ListRow, QueryView, Screen, Text } from "@/components/ui";
import { MaxFormSheet, type MaxDraft } from "./max-form-sheet";
import { useMaxes } from "./use-maxes";

export function MaxHistoryScreen({
  athleteId,
  exerciseId,
  onBack,
}: {
  athleteId: string | null;
  exerciseId: string;
  onBack: () => void;
}) {
  const maxes = useMaxes(athleteId);
  const summary = maxes.data?.find((candidate) => candidate.exerciseId === exerciseId);
  const [draft, setDraft] = useState<MaxDraft | null>(null);
  return (
    <Screen
      title={summary?.exerciseName ?? "Max"}
      onBack={onBack}
      onRefresh={() => maxes.refetch()}
      footer={
        summary ? (
          <Button
            label="Update max"
            onPress={() =>
              setDraft({
                exercise: { id: summary.exerciseId, name: summary.exerciseName },
                value: summary.currentValue,
                unit: summary.currentUnit,
              })
            }
          />
        ) : null
      }
    >
      <QueryView
        query={maxes}
        isEmpty={() => !summary}
        empty={<EmptyState title="No maxes recorded" description="This exercise has no max history." />}
      >
        {() => (
          <>
            <Text variant="display" tone="accent" numeric>
              {summary!.currentValue === null ? "Not recorded" : `${summary!.currentValue} ${summary!.currentUnit}`}
            </Text>
            <ListGroup title="History">
              {summary!.history.map((entry) => (
                <ListRow
                  key={entry.id}
                  title={`${entry.value} ${entry.unit}`}
                  subtitle={`${formatDate(entry.logged_at)} · ${maxSourceLabel(entry.source)}`}
                  trailing={
                    entry.voided_at ? (
                      <Badge label="Invalidated" tone="warning" />
                    ) : entry.id === summary!.currentMaxId ? (
                      <Badge label="Current" tone="success" />
                    ) : null
                  }
                />
              ))}
            </ListGroup>
          </>
        )}
      </QueryView>
      <MaxFormSheet athleteId={athleteId} draft={draft} onClose={() => setDraft(null)} />
    </Screen>
  );
}

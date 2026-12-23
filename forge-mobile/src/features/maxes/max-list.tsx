import { formatDate } from "@forge/core/format/date";
import { filterMaxSummaries, type ExerciseMaxSummary } from "@forge/core/maxes/group-by-exercise";
import { Dumbbell } from "lucide-react-native";
import { useState } from "react";
import { Button, EmptyState, ListGroup, ListRow, QueryView, SearchField, Text } from "@/components/ui";
import { useMaxes } from "./use-maxes";

/** Search only earns its space once the list is longer than a screen. */
const SEARCH_FROM = 8;

export function currentMax({ currentValue, currentUnit }: ExerciseMaxSummary): string {
  return currentValue === null ? "Not recorded" : `${currentValue} ${currentUnit}`;
}

export function MaxList({
  athleteId,
  onOpen,
  onAdd,
}: {
  athleteId: string | null;
  onOpen: (exerciseId: string) => void;
  onAdd: () => void;
}) {
  const maxes = useMaxes(athleteId);
  const [search, setSearch] = useState("");
  return (
    <QueryView
      query={maxes}
      isEmpty={(summaries) => summaries.length === 0}
      empty={
        <EmptyState
          icon={Dumbbell}
          title="No maxes yet"
          description="Percentage-based sets turn into weights once a max is recorded."
          action={<Button label="Add max" size="sm" onPress={onAdd} />}
        />
      }
    >
      {(summaries) => {
        const shown = filterMaxSummaries(summaries, search);
        return (
          <>
            {summaries.length >= SEARCH_FROM ? (
              <SearchField value={search} onChange={setSearch} placeholder="Search maxes" />
            ) : null}
            {shown.length === 0 ? (
              <EmptyState title="No matching maxes" description="Try a different exercise name." />
            ) : (
              <ListGroup>
                {shown.map((summary) => (
                  <ListRow
                    key={summary.exerciseId}
                    title={summary.exerciseName}
                    subtitle={formatDate(summary.loggedAt)}
                    accessibilityLabel={`${summary.exerciseName}, ${currentMax(summary)}`}
                    trailing={
                      <Text variant="heading" tone={summary.currentValue === null ? "muted" : "text"} numeric>
                        {currentMax(summary)}
                      </Text>
                    }
                    onPress={() => onOpen(summary.exerciseId)}
                  />
                ))}
              </ListGroup>
            )}
          </>
        );
      }}
    </QueryView>
  );
}

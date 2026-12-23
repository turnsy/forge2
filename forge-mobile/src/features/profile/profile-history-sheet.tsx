import { formatDate } from "@forge/core/format/date";
import { HISTORY_PAGE_SIZE, type Field, type HistoryEvent } from "@forge/core/metadata/domain";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Button, EmptyState, ListGroup, ListRow, QueryView, Sheet } from "@/components/ui";
import { queryKeys } from "@/lib/query-keys";
import { useApi } from "@/lib/services/context";
import { displayValue } from "./values";

/** Every change to an athlete's answers, newest first. */
export function ProfileHistorySheet({
  athleteId,
  open,
  onClose,
}: {
  athleteId: string;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <Sheet tall open={open} title="Change history" onClose={onClose}>
      {open ? <ProfileHistory athleteId={athleteId} /> : null}
    </Sheet>
  );
}

function ProfileHistory({ athleteId }: { athleteId: string }) {
  const api = useApi();
  const history = useInfiniteQuery({
    queryKey: queryKeys.profileHistory(athleteId),
    queryFn: ({ pageParam }) => api.profileHistory(athleteId, pageParam),
    initialPageParam: undefined as number | undefined,
    getNextPageParam: ({ events }) => (events.length === HISTORY_PAGE_SIZE ? events.at(-1)?.id : undefined),
    select: ({ pages }) => ({ events: pages.flatMap((page) => page.events), fields: pages[0].fields }),
  });
  return (
    <QueryView query={history} isEmpty={({ events }) => events.length === 0} empty={<EmptyState title="No changes yet" />}>
      {({ events, fields }) => (
        <>
          <ListGroup>
            {events.map((event) => (
              <ListRow key={event.id} {...describeEvent(event, fields)} />
            ))}
          </ListGroup>
          {history.hasNextPage ? (
            <Button
              label="Show more"
              variant="secondary"
              loading={history.isFetchingNextPage}
              onPress={() => void history.fetchNextPage()}
            />
          ) : null}
        </>
      )}
    </QueryView>
  );
}

/** Uses the question as it was at the time, so old units and options still read correctly. */
function describeEvent(event: HistoryEvent, fields: Field[]) {
  const field = fields.find((candidate) => candidate.id === event.field_id);
  const asked = field && { ...field, ...event.definition };
  const actor = event.actor?.full_name || (event.actor?.role === "athlete" ? "Athlete" : "Coach");
  const value = asked ? displayValue(asked, event.value) : String(event.value ?? "");
  return {
    // A label can be a question, which reads badly with a colon after it.
    title: `${field?.label ?? "Removed field"}${field?.label.endsWith("?") ? "" : ":"} ${value || "cleared"}`,
    subtitle: `${actor} · ${formatDate(event.created_at)}`,
  };
}

import { useQuery } from "@tanstack/react-query";
import { Mail, UserPlus, Users } from "lucide-react-native";
import { useState } from "react";
import { Avatar, Button, EmptyState, IconButton, ListGroup, ListRow, PagedList, ProgressRing, Screen, Sheet } from "@/components/ui";
import { queryKeys } from "@/lib/query-keys";
import { useApi } from "@/lib/services/context";
import { useDebounced } from "@/lib/use-debounced";
import { usePagedQuery } from "@/lib/use-paged-query";
import { InviteCode } from "../account/invite-code";

export function AthletesScreen({
  onOpen,
  onOpenInvites,
}: {
  onOpen: (athleteId: string) => void;
  onOpenInvites: () => void;
}) {
  const api = useApi();
  const [search, setSearch] = useState("");
  const [inviting, setInviting] = useState(false);
  const q = useDebounced(search.trim());
  const athletes = usePagedQuery(queryKeys.athletes(q), (page) => api.coach.athletes({ q, page }));
  const invites = useQuery({ queryKey: queryKeys.invites, queryFn: api.coach.invites });
  const waiting = invites.data?.length ?? 0;

  return (
    <Screen
      title="Athletes"
      onRefresh={() => Promise.all([athletes.refetch(), invites.refetch()])}
      actions={<IconButton icon={UserPlus} label="Invite athlete" onPress={() => setInviting(true)} />}
    >
      {waiting > 0 ? (
        <ListGroup>
          <ListRow
            title={waiting === 1 ? "1 athlete wants to link" : `${waiting} athletes want to link`}
            icon={Mail}
            onPress={onOpenInvites}
          />
        </ListGroup>
      ) : null}
      <PagedList
        query={athletes}
        search={search}
        onSearch={setSearch}
        placeholder="Search athletes"
        empty={
          <EmptyState
            icon={Users}
            title="No athletes yet"
            description="Share your invite code and they’ll appear here once they link."
            action={<Button label="Invite athlete" size="sm" onPress={() => setInviting(true)} />}
          />
        }
      >
        {(athlete) => (
          <ListRow
            key={athlete.id}
            leading={<Avatar name={athlete.name} size={44} />}
            title={athlete.name}
            subtitle={athlete.currentPlanName ?? "No plan assigned"}
            trailing={athlete.completionPercent === null ? undefined : <ProgressRing percent={athlete.completionPercent} />}
            onPress={() => onOpen(athlete.id)}
          />
        )}
      </PagedList>
      <Sheet open={inviting} title="Invite athlete" onClose={() => setInviting(false)}>
        <InviteCode />
      </Sheet>
    </Screen>
  );
}

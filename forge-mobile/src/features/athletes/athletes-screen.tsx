import type { MetadataFilter } from "@forge/core/metadata/filters";
import { useQuery } from "@tanstack/react-query";
import { ListFilter, Mail, UserPen, UserPlus, Users, X } from "lucide-react-native";
import { useState } from "react";
import {
  ActionChip,
  Avatar,
  Button,
  ChipRow,
  EmptyState,
  IconButton,
  ListGroup,
  ListRow,
  PagedList,
  ProgressRing,
  Screen,
  Sheet,
  Text,
} from "@/components/ui";
import { queryKeys } from "@/lib/query-keys";
import { useApi } from "@/lib/services/context";
import { useDebounced } from "@/lib/use-debounced";
import { usePagedQuery } from "@/lib/use-paged-query";
import { InviteCode } from "../account/invite-code";
import { FilterSheet } from "../profile/filter-sheet";
import { describeFilter } from "../profile/roster-filters";
import { useProfileFields } from "../profile/use-profile";
import { missingLabel } from "../profile/values";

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
  const [filters, setFilters] = useState<MetadataFilter[]>([]);
  const [filtering, setFiltering] = useState(false);
  const [incomplete, setIncomplete] = useState(false);
  const roster = { q, filters, incomplete };
  const athletes = usePagedQuery(queryKeys.roster(roster), (page) => api.coach.roster({ ...roster, page }));
  const unfinished = useQuery({
    queryKey: queryKeys.incompleteCount,
    queryFn: () => api.coach.roster({ incomplete: true, limit: 1 }),
  });
  const unfinishedCount = unfinished.data?.total ?? 0;
  // Archived fields can't be filtered by, but one may be archived while its filter is on.
  const allFields = useProfileFields();
  const fields = allFields.data?.filter((field) => !field.archived) ?? [];
  const invites = useQuery({ queryKey: queryKeys.invites, queryFn: api.coach.invites });
  const waiting = invites.data?.length ?? 0;

  return (
    <Screen
      title="Athletes"
      onRefresh={() => Promise.all([athletes.refetch(), unfinished.refetch(), allFields.refetch(), invites.refetch()])}
      actions={<IconButton icon={UserPlus} label="Invite athlete" onPress={() => setInviting(true)} />}
    >
      <ListGroup>
        {waiting > 0 ? (
          <ListRow
            title={waiting === 1 ? "1 athlete wants to link" : `${waiting} athletes want to link`}
            icon={Mail}
            onPress={onOpenInvites}
          />
        ) : null}
        {unfinishedCount > 0 && !incomplete ? (
          <ListRow
            title={unfinishedCount === 1 ? "1 profile is missing answers" : `${unfinishedCount} profiles are missing answers`}
            icon={UserPen}
            onPress={() => setIncomplete(true)}
          />
        ) : null}
      </ListGroup>
      <PagedList
        query={athletes}
        search={search}
        onSearch={setSearch}
        placeholder="Search athletes"
        filtered={filters.length > 0 || incomplete}
        filters={
          fields.length > 0 || filters.length > 0 ? (
            <ChipRow label="Filters" role="toolbar">
              <ActionChip label="Filter" icon={ListFilter} onPress={() => setFiltering(true)} />
              {incomplete ? (
                <ActionChip
                  label="Missing answers"
                  icon={X}
                  accessibilityLabel="Remove filter Missing answers"
                  onPress={() => setIncomplete(false)}
                />
              ) : null}
              {filters.map((filter, index) => {
                const field = allFields.data?.find((candidate) => candidate.id === filter.fieldId);
                const label = field ? describeFilter(field, filter) : "Filter";
                return (
                  <ActionChip
                    key={index}
                    label={label}
                    icon={X}
                    accessibilityLabel={`Remove filter ${label}`}
                    onPress={() => setFilters(filters.filter((other) => other !== filter))}
                  />
                );
              })}
            </ChipRow>
          ) : null
        }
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
            footer={
              athlete.missing.length > 0 ? (
                <Text variant="caption" tone="warning">
                  {missingLabel(athlete.missing.length)}
                </Text>
              ) : null
            }
            trailing={athlete.completionPercent == null ? undefined : <ProgressRing percent={athlete.completionPercent} />}
            onPress={() => onOpen(athlete.id)}
          />
        )}
      </PagedList>
      <Sheet open={inviting} title="Invite athlete" onClose={() => setInviting(false)}>
        <InviteCode />
      </Sheet>
      <FilterSheet
        open={filtering}
        fields={fields}
        onAdd={(filter) => setFilters([...filters, filter])}
        onClose={() => setFiltering(false)}
      />
    </Screen>
  );
}

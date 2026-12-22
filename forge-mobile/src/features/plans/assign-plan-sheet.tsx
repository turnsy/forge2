import { errorMessage } from "@forge/core/api/errors";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button, EmptyState, ListRow, Message, PagedList, Sheet, Text, useToast } from "@/components/ui";
import { queryKeys } from "@/lib/query-keys";
import { useApi } from "@/lib/services/context";
import { useDebounced } from "@/lib/use-debounced";
import { usePagedQuery } from "@/lib/use-paged-query";
import { weeksLabel } from "./labels";

function useAssign(onDone: () => void) {
  const api = useApi();
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: ({ planId, athleteIds }: { planId: string; athleteIds: string[] }) =>
      api.coach.assignPlan(planId, athleteIds),
    onSuccess: async (_, { athleteIds }) => {
      await queryClient.invalidateQueries({ queryKey: ["coach"] });
      toast(athleteIds.length === 1 ? "Plan assigned" : `Plan assigned to ${athleteIds.length} athletes`);
      onDone();
    },
  });
}

/** Choose a plan for one athlete. */
export function AssignPlanSheet({
  open,
  athlete,
  replaces,
  onClose,
}: {
  open: boolean;
  athlete: { id: string; name: string };
  /** The plan this would take the place of. */
  replaces?: string;
  onClose: () => void;
}) {
  const api = useApi();
  const [search, setSearch] = useState("");
  const [planId, setPlanId] = useState<string | null>(null);
  const q = useDebounced(search.trim());
  const plans = usePagedQuery(queryKeys.plans(q), (page) => api.coach.plans({ q, page }));
  const close = () => {
    setPlanId(null);
    onClose();
  };
  const assign = useAssign(close);
  return (
    <Sheet
      tall
      open={open}
      title={`Assign to ${athlete.name}`}
      onClose={close}
      footer={
        <Button
          label="Assign plan"
          disabled={!planId}
          loading={assign.isPending}
          onPress={() => {
            if (planId) assign.mutate({ planId, athleteIds: [athlete.id] });
          }}
        />
      }
    >
      {replaces ? <Text tone="muted">This replaces {replaces}, which moves to their history.</Text> : null}
      <Message>{assign.error ? errorMessage(assign.error) : null}</Message>
      <PagedList
        query={plans}
        search={search}
        onSearch={setSearch}
        placeholder="Search plans"
        empty={<EmptyState title="No plans yet" description="Create a plan first, then assign it here." />}
      >
        {(plan) => (
          <ListRow
            key={plan.id}
            title={plan.title}
            subtitle={weeksLabel(plan.weekCount)}
            selected={plan.id === planId}
            onPress={() => setPlanId(plan.id)}
          />
        )}
      </PagedList>
    </Sheet>
  );
}

/** Choose the athletes who get a plan. */
export function AssignAthletesSheet({
  open,
  plan,
  onClose,
}: {
  open: boolean;
  plan: { id: string; title: string };
  onClose: () => void;
}) {
  const api = useApi();
  const [search, setSearch] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
  const q = useDebounced(search.trim());
  const athletes = usePagedQuery(queryKeys.athletes(q), (page) => api.coach.athletes({ q, page }));
  const close = () => {
    setChosen([]);
    onClose();
  };
  const assign = useAssign(close);
  const toggle = (id: string) =>
    setChosen((current) => (current.includes(id) ? current.filter((other) => other !== id) : [...current, id]));
  return (
    <Sheet
      tall
      open={open}
      title={`Assign ${plan.title}`}
      onClose={close}
      footer={
        <Button
          label={chosen.length > 1 ? `Assign to ${chosen.length} athletes` : "Assign plan"}
          disabled={chosen.length === 0}
          loading={assign.isPending}
          onPress={() => assign.mutate({ planId: plan.id, athleteIds: chosen })}
        />
      }
    >
      <Text tone="muted">Athletes who already have a plan will switch to this one.</Text>
      <Message>{assign.error ? errorMessage(assign.error) : null}</Message>
      <PagedList
        query={athletes}
        search={search}
        onSearch={setSearch}
        placeholder="Search athletes"
        empty={<EmptyState title="No athletes yet" description="Invite an athlete before assigning a plan." />}
      >
        {(athlete) => (
          <ListRow
            key={athlete.id}
            title={athlete.name}
            subtitle={athlete.currentPlanName ?? "No plan assigned"}
            selected={chosen.includes(athlete.id)}
            onPress={() => toggle(athlete.id)}
          />
        )}
      </PagedList>
    </Sheet>
  );
}

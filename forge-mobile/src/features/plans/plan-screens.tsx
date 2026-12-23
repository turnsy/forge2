import { errorMessage } from "@forge/core/api/errors";
import { formatDate } from "@forge/core/format/date";
import { createEmptyWorkoutPlan } from "@forge/core/plans/plan-defaults";
import { getPlanStats } from "@forge/core/plans/stats";
import type { WorkoutPlan } from "@forge/core/plans/workout-plan";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Ellipsis, History, Pencil, Trash2 } from "lucide-react-native";
import { useState } from "react";
import {
  ActionSheet,
  Badge,
  Button,
  ConfirmSheet,
  IconButton,
  ListGroup,
  ListRow,
  QueryView,
  Screen,
  Sheet,
  useToast,
} from "@/components/ui";
import { queryKeys } from "@/lib/query-keys";
import { useApi } from "@/lib/services/context";
import { PlanViewer } from "../plan/plan-viewer";
import { PlanEditorScreen } from "../plan-editor/plan-editor-screen";
import { AssignAthletesSheet } from "./assign-plan-sheet";
import { weeksLabel } from "./labels";

function usePlan(planId: string) {
  const api = useApi();
  return useQuery({ queryKey: queryKeys.plan(planId), queryFn: () => api.coach.plan(planId) });
}

export function PlanScreen({
  planId,
  onBack,
  onEdit,
}: {
  planId: string;
  onBack: () => void;
  onEdit: () => void;
}) {
  const plan = usePlan(planId);
  const [open, setOpen] = useState<"menu" | "assign" | "versions" | "delete" | null>(null);
  const close = () => setOpen(null);
  const title = plan.data?.plan.name ?? "Plan";
  const stats = getPlanStats(plan.data?.plan);
  return (
    <Screen
      title={title}
      subtitle={plan.data ? `${weeksLabel(stats.weekCount)} · ${stats.daysPerWeek} days a week` : undefined}
      onBack={onBack}
      onRefresh={() => plan.refetch()}
      actions={
        plan.data ? <IconButton icon={Ellipsis} label="Plan options" onPress={() => setOpen("menu")} /> : null
      }
      footer={plan.data ? <Button label="Assign to athletes" onPress={() => setOpen("assign")} /> : null}
    >
      <QueryView query={plan}>{(detail) => <PlanViewer plan={detail.plan} />}</QueryView>
      <ActionSheet
        open={open === "menu"}
        title={title}
        onClose={close}
        actions={[
          { label: "Edit plan", icon: Pencil, onPress: onEdit },
          { label: "Version history", icon: History, onPress: () => setOpen("versions") },
          { label: "Delete plan", icon: Trash2, destructive: true, onPress: () => setOpen("delete") },
        ]}
      />
      <AssignAthletesSheet open={open === "assign"} plan={{ id: planId, title }} onClose={close} />
      <Sheet open={open === "versions"} title="Version history" onClose={close}>
        {open === "versions" ? <VersionList planId={planId} /> : null}
      </Sheet>
      <DeletePlanSheet open={open === "delete"} planId={planId} title={title} onClose={close} onDeleted={onBack} />
    </Screen>
  );
}

function VersionList({ planId }: { planId: string }) {
  const api = useApi();
  const versions = useQuery({
    queryKey: queryKeys.planVersions(planId),
    queryFn: () => api.coach.planVersions(planId),
  });
  return (
    <QueryView query={versions}>
      {(items) => (
        <ListGroup>
          {items.map((version, index) => (
            <ListRow
              key={version.id}
              title={version.changeSummary ?? `Version ${items.length - index}`}
              subtitle={formatDate(version.createdAt)}
              trailing={version.isActive ? <Badge label="Current" tone="success" /> : null}
            />
          ))}
        </ListGroup>
      )}
    </QueryView>
  );
}

function DeletePlanSheet({
  open,
  planId,
  title,
  onClose,
  onDeleted,
}: {
  open: boolean;
  planId: string;
  title: string;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const api = useApi();
  const queryClient = useQueryClient();
  const toast = useToast();
  const info = useQuery({
    queryKey: queryKeys.planDeleteInfo(planId),
    queryFn: () => api.coach.planDeleteInfo(planId),
    enabled: open,
    staleTime: 0,
  });
  const remove = useMutation({
    mutationFn: () => api.coach.deletePlan(planId),
    onSuccess: () => {
      toast("Plan deleted");
      onDeleted();
      queryClient.removeQueries({ queryKey: queryKeys.plan(planId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.allPlans });
      void queryClient.invalidateQueries({ queryKey: queryKeys.allAthletes });
    },
  });
  const count = info.data?.activeAssignmentCount ?? 0;
  const error = remove.error ?? info.error;
  return (
    <ConfirmSheet
      destructive
      open={open}
      title={`Delete ${title}?`}
      description={
        info.data === undefined && !info.error
          ? "Checking who is using this plan…"
          : count > 0
            ? `This permanently deletes the plan and its version history. ${count === 1 ? "1 athlete is" : `${count} athletes are`} currently assigned. They will be unassigned, but their workout history will be kept.`
            : "This permanently deletes the plan and its version history."
      }
      confirmLabel="Delete plan"
      // Never delete without having said who is affected.
      pending={remove.isPending || info.isFetching}
      error={error ? errorMessage(error) : null}
      onConfirm={() => (info.data ? remove.mutate() : void info.refetch())}
      onClose={onClose}
    />
  );
}

/** Saves a plan as new, or as the next version of an existing one. */
export function useSavePlan() {
  const api = useApi();
  const queryClient = useQueryClient();
  return async (plan: WorkoutPlan, planId: string | null): Promise<string> => {
    const input = { plan, title: plan.name };
    let savedId = planId;
    if (savedId) await api.coach.savePlan(savedId, input);
    else savedId = (await api.coach.createPlan(input)).planId;
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.allPlans }),
      queryClient.invalidateQueries({ queryKey: queryKeys.plan(savedId) }),
    ]);
    return savedId;
  };
}

export function NewPlanScreen({ onClose }: { onClose: () => void }) {
  const save = useSavePlan();
  const toast = useToast();
  return (
    <PlanEditorScreen
      title="New plan"
      initialPlan={createEmptyWorkoutPlan()}
      startsUnsaved
      onSave={async (plan) => {
        await save(plan, null);
        toast("Plan created");
      }}
      onClose={onClose}
    />
  );
}

export function EditPlanScreen({ planId, onClose }: { planId: string; onClose: () => void }) {
  const plan = usePlan(planId);
  const save = useSavePlan();
  const toast = useToast();
  if (!plan.data) {
    return (
      <Screen title="Edit plan" onBack={onClose}>
        <QueryView query={plan}>{() => null}</QueryView>
      </Screen>
    );
  }
  return (
    <PlanEditorScreen
      title="Edit plan"
      initialPlan={plan.data.plan}
      onSave={async (next) => {
        await save(next, planId);
        toast("Plan saved");
      }}
      onClose={onClose}
    />
  );
}

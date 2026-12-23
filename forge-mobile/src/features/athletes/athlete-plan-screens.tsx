import { getAssignedPlanHistoryMeta } from "@forge/core/athlete/plan/display";
import { getInitialDaySelection } from "@forge/core/plans/plan-day-navigator";
import { useQueryClient } from "@tanstack/react-query";
import { EmptyState, QueryView, Screen, useToast } from "@/components/ui";
import { queryKeys } from "@/lib/query-keys";
import { useApi } from "@/lib/services/context";
import { PlanProgress } from "../plan/plan-progress";
import { PlanViewer } from "../plan/plan-viewer";
import { PlanEditorScreen } from "../plan-editor/plan-editor-screen";
import { useAthlete } from "./use-athlete";

type Props = { athleteId: string; onBack: () => void };

/** One of an athlete's finished or unassigned plans. */
export function AthleteHistoryScreen({ athleteId, assignmentId, onBack }: Props & { assignmentId: string }) {
  const athlete = useAthlete(athleteId);
  const assigned = athlete.data?.previousPlans.find((item) => item.id === assignmentId);
  const meta = assigned && getAssignedPlanHistoryMeta(assigned);
  return (
    <Screen
      title={assigned?.plan.name ?? "Plan"}
      subtitle={meta ? `${meta.label} ${meta.value}` : undefined}
      onBack={onBack}
    >
      <QueryView query={athlete} isEmpty={() => !assigned} empty={<EmptyState title="Plan not found" />}>
        {() => (
          <>
            <PlanProgress plan={assigned!.plan} />
            <PlanViewer plan={assigned!.plan} />
          </>
        )}
      </QueryView>
    </Screen>
  );
}

/** Changes only this athlete's copy. The plan it came from stays as it is. */
export function EditAthletePlanScreen({ athleteId, onBack }: Props) {
  const api = useApi();
  const queryClient = useQueryClient();
  const toast = useToast();
  const athlete = useAthlete(athleteId);
  const assigned = athlete.data?.activePlan;
  if (!assigned) {
    return (
      <Screen title="Edit plan" onBack={onBack}>
        <QueryView query={athlete} isEmpty={() => true} empty={<EmptyState title="No plan assigned" />}>
          {() => null}
        </QueryView>
      </Screen>
    );
  }
  return (
    <PlanEditorScreen
      title={`${athlete.data!.relationship.athleteName}’s plan`}
      nameEditable={false}
      initialPlan={assigned.plan}
      initialSelection={getInitialDaySelection(assigned.plan, "athlete")}
      onSave={async (plan) => {
        await api.coach.saveAssignment(assigned.id, plan);
        await queryClient.invalidateQueries({ queryKey: queryKeys.athlete(athleteId) });
        toast("Plan updated");
      }}
      onClose={onBack}
    />
  );
}

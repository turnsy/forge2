import { getAssignedPlanHistoryMeta } from "@forge/core/athlete/plan/display";
import { useQuery } from "@tanstack/react-query";
import { History } from "lucide-react-native";
import { EmptyState, QueryView, Screen } from "@/components/ui";
import { queryKeys } from "@/lib/query-keys";
import { useApi } from "@/lib/services/context";
import { AssignedPlanList } from "../plan/assigned-plan-list";
import { PlanProgress } from "../plan/plan-progress";
import { PlanViewer } from "../plan/plan-viewer";

function useHistory() {
  const api = useApi();
  return useQuery({ queryKey: queryKeys.athleteHistory, queryFn: api.athlete.history });
}

export function HistoryScreen({ onOpen }: { onOpen: (assignmentId: string) => void }) {
  const history = useHistory();
  return (
    <Screen title="History" onRefresh={() => history.refetch()}>
      <QueryView
        query={history}
        isEmpty={(plans) => plans.length === 0}
        empty={
          <EmptyState
            icon={History}
            title="No previous plans"
            description="Completed and unassigned plans will appear here."
          />
        }
      >
        {(plans) => <AssignedPlanList plans={plans} onOpen={onOpen} />}
      </QueryView>
    </Screen>
  );
}

export function HistoryPlanScreen({ assignmentId, onBack }: { assignmentId: string; onBack: () => void }) {
  const history = useHistory();
  const assigned = history.data?.find((item) => item.id === assignmentId);
  const meta = assigned && getAssignedPlanHistoryMeta(assigned);
  return (
    <Screen
      title={assigned?.plan.name ?? "Plan"}
      subtitle={meta ? `${meta.label} ${meta.value}` : undefined}
      onBack={onBack}
    >
      <QueryView
        query={history}
        isEmpty={() => !assigned}
        empty={<EmptyState title="Plan not found" description="It may have been removed." />}
      >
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

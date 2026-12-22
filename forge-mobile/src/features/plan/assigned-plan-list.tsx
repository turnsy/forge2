import { getAssignedPlanHistoryMeta } from "@forge/core/athlete/plan/display";
import type { AssignedPlan } from "@forge/core/athlete/plan/types";
import { Badge, ListGroup, ListRow } from "@/components/ui";

/** Finished and unassigned plans. */
export function AssignedPlanList({
  plans,
  onOpen,
}: {
  plans: readonly AssignedPlan[];
  onOpen: (assignmentId: string) => void;
}) {
  return (
    <ListGroup>
      {plans.map((assigned) => {
        const meta = getAssignedPlanHistoryMeta(assigned);
        return (
          <ListRow
            key={assigned.id}
            title={assigned.plan.name}
            subtitle={`${meta.label} ${meta.value}`}
            trailing={assigned.status === "completed" ? <Badge label="Completed" tone="success" /> : undefined}
            onPress={() => onOpen(assigned.id)}
          />
        );
      })}
    </ListGroup>
  );
}

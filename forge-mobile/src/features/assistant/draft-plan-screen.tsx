import { EmptyState, Screen, useToast } from "@/components/ui";
import { PlanEditorScreen } from "../plan-editor/plan-editor-screen";
import { useSavePlan } from "../plans/plan-screens";
import { useAssistant } from "./assistant-store";

/** Reviews, edits and saves the plan from the current chat. */
export function DraftPlanScreen({ onClose }: { onClose: () => void }) {
  const { conversation, planSaved } = useAssistant();
  const save = useSavePlan();
  const toast = useToast();
  if (!conversation.plan) {
    return (
      <Screen title="Plan" onBack={onClose}>
        <EmptyState title="No plan yet" description="Ask the assistant to write one first." />
      </Screen>
    );
  }
  return (
    <PlanEditorScreen
      title="Review plan"
      initialPlan={conversation.plan}
      startsUnsaved
      onSave={async (plan) => {
        planSaved(plan, await save(plan, conversation.planId));
        toast(conversation.planId ? "Plan saved" : "Saved to your plans");
      }}
      onClose={onClose}
    />
  );
}

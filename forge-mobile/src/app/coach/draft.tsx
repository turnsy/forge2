import { DraftPlanScreen } from "@/features/assistant/draft-plan-screen";
import { goBack } from "@/lib/go-back";

export default function DraftPlan() {
  return <DraftPlanScreen onClose={() => goBack("/coach")} />;
}

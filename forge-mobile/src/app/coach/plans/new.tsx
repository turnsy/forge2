import { NewPlanScreen } from "@/features/plans/plan-screens";
import { goBack } from "@/lib/go-back";

export default function NewPlan() {
  return <NewPlanScreen onClose={() => goBack("/coach/plans")} />;
}

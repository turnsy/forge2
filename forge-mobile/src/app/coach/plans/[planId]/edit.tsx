import { useLocalSearchParams } from "expo-router";
import { EditPlanScreen } from "@/features/plans/plan-screens";
import { goBack } from "@/lib/go-back";

export default function EditPlan() {
  const { planId } = useLocalSearchParams<{ planId: string }>();
  return <EditPlanScreen planId={planId} onClose={() => goBack("/coach/plans")} />;
}

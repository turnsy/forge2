import { router, useLocalSearchParams } from "expo-router";
import { PlanScreen } from "@/features/plans/plan-screens";
import { goBack } from "@/lib/go-back";

export default function Plan() {
  const { planId } = useLocalSearchParams<{ planId: string }>();
  return (
    <PlanScreen
      planId={planId}
      onBack={() => goBack("/coach/plans")}
      onEdit={() => router.push({ pathname: "/coach/plans/[planId]/edit", params: { planId } })}
    />
  );
}

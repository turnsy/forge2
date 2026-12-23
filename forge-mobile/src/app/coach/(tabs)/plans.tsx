import { router } from "expo-router";
import { PlansScreen } from "@/features/plans/plans-screen";

export default function Plans() {
  return (
    <PlansScreen
      onOpen={(planId) => router.push({ pathname: "/coach/plans/[planId]", params: { planId } })}
      onCreate={() => router.push("/coach/plans/new")}
    />
  );
}

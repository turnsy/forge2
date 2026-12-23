import { useLocalSearchParams } from "expo-router";
import { EditAthletePlanScreen } from "@/features/athletes/athlete-plan-screens";
import { goBack } from "@/lib/go-back";

export default function EditAthletePlan() {
  const { athleteId } = useLocalSearchParams<{ athleteId: string }>();
  return <EditAthletePlanScreen athleteId={athleteId} onBack={() => goBack("/coach/athletes")} />;
}

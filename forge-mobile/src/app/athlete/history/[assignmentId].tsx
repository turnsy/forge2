import { useLocalSearchParams } from "expo-router";
import { HistoryPlanScreen } from "@/features/workout/history-screens";
import { goBack } from "@/lib/go-back";

export default function HistoryPlan() {
  const { assignmentId } = useLocalSearchParams<{ assignmentId: string }>();
  return <HistoryPlanScreen assignmentId={assignmentId} onBack={() => goBack("/athlete/history")} />;
}

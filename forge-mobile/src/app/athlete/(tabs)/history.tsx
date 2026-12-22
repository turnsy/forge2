import { router } from "expo-router";
import { HistoryScreen } from "@/features/workout/history-screens";

export default function History() {
  return (
    <HistoryScreen
      onOpen={(assignmentId) => router.push({ pathname: "/athlete/history/[assignmentId]", params: { assignmentId } })}
    />
  );
}

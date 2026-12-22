import { router } from "expo-router";
import { AssistantScreen } from "@/features/assistant/assistant-screen";

export default function Assistant() {
  return <AssistantScreen onOpenPlan={() => router.push("/coach/draft")} />;
}

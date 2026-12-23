import { ClipboardList, Dumbbell, Users } from "lucide-react-native";
import { router } from "expo-router";
import { TabBar } from "@/components/tab-bar";
import { ForgeMark, type TabItem } from "@/components/ui";

const TABS: readonly TabItem[] = [
  { name: "index", title: "Assistant", icon: ForgeMark },
  { name: "athletes", title: "Athletes", icon: Users },
  { name: "plans", title: "Plans", icon: ClipboardList },
  { name: "exercises", title: "Exercises", icon: Dumbbell },
];

const openAccount = () => router.push("/coach/settings");

export default function CoachTabs() {
  return <TabBar items={TABS} onOpenAccount={openAccount} />;
}

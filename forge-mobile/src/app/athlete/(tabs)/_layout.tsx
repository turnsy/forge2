import { CalendarCheck, Dumbbell, History } from "lucide-react-native";
import { router } from "expo-router";
import { TabBar } from "@/components/tab-bar";
import type { TabItem } from "@/components/ui";

const TABS: readonly TabItem[] = [
  { name: "index", title: "Today", icon: CalendarCheck },
  { name: "maxes", title: "Maxes", icon: Dumbbell },
  { name: "history", title: "History", icon: History },
];

const openAccount = () => router.push("/athlete/settings");

export default function AthleteTabs() {
  return <TabBar items={TABS} onOpenAccount={openAccount} />;
}

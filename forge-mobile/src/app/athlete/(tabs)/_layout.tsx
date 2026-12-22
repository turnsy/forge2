import { CalendarCheck, Dumbbell, History, Settings } from "lucide-react-native";
import { TabBar, type TabItem } from "@/components/tab-bar";

const TABS: readonly TabItem[] = [
  { name: "index", title: "Today", icon: CalendarCheck },
  { name: "maxes", title: "Maxes", icon: Dumbbell },
  { name: "history", title: "History", icon: History },
  { name: "settings", title: "Settings", icon: Settings },
];

export default function AthleteTabs() {
  return <TabBar items={TABS} />;
}

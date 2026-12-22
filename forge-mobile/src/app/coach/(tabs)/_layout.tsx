import { ClipboardList, Dumbbell, MessageCircle, Settings, Users } from "lucide-react-native";
import { TabBar, type TabItem } from "@/components/tab-bar";

const TABS: readonly TabItem[] = [
  { name: "index", title: "Assistant", icon: MessageCircle },
  { name: "athletes", title: "Athletes", icon: Users },
  { name: "plans", title: "Plans", icon: ClipboardList },
  { name: "exercises", title: "Exercises", icon: Dumbbell },
  { name: "settings", title: "Settings", icon: Settings },
];

export default function CoachTabs() {
  return <TabBar items={TABS} />;
}

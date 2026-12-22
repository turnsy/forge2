import type { LucideIcon } from "lucide-react-native";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/theme/theme";
import { typeScale } from "@/theme/tokens";

export type TabItem = { name: string; title: string; icon: LucideIcon };

const BAR_HEIGHT = 58;

/** Bottom navigation for one side of the app. Screens draw their own headers. */
export function TabBar({ items }: { items: readonly TabItem[] }) {
  const { colors } = useTheme();
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.faint,
        tabBarLabelStyle: { fontFamily: typeScale.label.fontFamily, fontSize: 11, lineHeight: 14 },
        tabBarStyle: { height: BAR_HEIGHT + bottom, backgroundColor: colors.background, borderTopColor: colors.line },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {items.map(({ name, title, icon: Icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{ title, tabBarIcon: ({ color }) => <Icon size={22} color={color} /> }}
        />
      ))}
    </Tabs>
  );
}

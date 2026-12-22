import { Tabs } from "expo-router";
import { useMemo } from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Avatar, EdgeFade, PageFrameProvider, TabPicker, TAB_PICKER_HEIGHT, type TabItem } from "@/components/ui";
import { haptics } from "@/lib/haptics";
import { useMe } from "@/lib/services/session";
import { useKeyboardOpen } from "@/lib/use-keyboard-open";
import { useTheme } from "@/theme/theme";
import { space, TOUCH_SIZE } from "@/theme/tokens";

const PICKER_WIDTH = 400;

/** The tabs for one side of the app, with the account button their pages show. */
export function TabBar({ items, onOpenAccount }: { items: readonly TabItem[]; onOpenAccount: () => void }) {
  const { colors } = useTheme();
  const { fullName, email } = useMe();
  const insets = useSafeAreaInsets();
  const keyboardOpen = useKeyboardOpen();
  const margin = Math.max(insets.bottom - space.sm, space.md);
  const covered = keyboardOpen ? 0 : margin + TAB_PICKER_HEIGHT + space.sm;
  const name = fullName || email || "";

  const frame = useMemo(
    () => ({
      bottom: covered,
      leading: (
        <Pressable
          role="button"
          accessibilityLabel="Settings"
          onPress={onOpenAccount}
          style={{ width: TOUCH_SIZE, height: TOUCH_SIZE, alignItems: "center", justifyContent: "center" }}
        >
          <Avatar name={name} size={34} />
        </Pressable>
      ),
    }),
    [covered, name, onOpenAccount],
  );

  return (
    <PageFrameProvider value={frame}>
      <Tabs
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.background } }}
        tabBar={({ state, emitter, navigateToTab }) =>
          keyboardOpen ? null : (
            <View pointerEvents="box-none" style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}>
              <EdgeFade edge="bottom" height={covered + space.lg} />
              <View
                pointerEvents="box-none"
                style={{ alignSelf: "center", width: "100%", maxWidth: PICKER_WIDTH, paddingHorizontal: space.lg, paddingBottom: margin }}
              >
                <TabPicker
                  items={items}
                  index={state.index}
                  onSelect={(index) => {
                    const route = state.routes[index];
                    const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
                    if (index === state.index || event.defaultPrevented) return;
                    haptics.tap();
                    navigateToTab(route.key);
                  }}
                />
              </View>
            </View>
          )
        }
      >
        {items.map(({ name: route, title }) => (
          <Tabs.Screen key={route} name={route} options={{ title }} />
        ))}
      </Tabs>
    </PageFrameProvider>
  );
}

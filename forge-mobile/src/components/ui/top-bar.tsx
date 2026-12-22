import { LinearGradient } from "expo-linear-gradient";
import { createContext, useContext, type ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { makeStyles, useTheme } from "@/theme/theme";
import { CONTENT_WIDTH, radius, space, TOP_BAR_HEIGHT, TOUCH_SIZE } from "@/theme/tokens";
import { Glass } from "./glass";
import { Text } from "./text";

/** What the navigation around a page adds to it. */
export type PageFrame = {
  /** Top-left button for pages that can't go back. */
  leading: ReactNode;
  /** Space the floating tab picker covers, or 0 while it is hidden. */
  bottom: number;
};

const PageFrameContext = createContext<PageFrame>({ leading: null, bottom: 0 });
export const PageFrameProvider = PageFrameContext.Provider;
export function usePageFrame(): PageFrame {
  return useContext(PageFrameContext);
}

/** Floating glass buttons above a page. Content scrolls beneath them. */
export function TopBar({
  leading,
  title,
  actions,
}: {
  leading?: ReactNode;
  /** Shown between the buttons. Leave out while the page shows its own title. */
  title?: string | null;
  actions?: ReactNode;
}) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <>
      <EdgeFade edge="top" height={insets.top + (leading || title || actions ? TOP_BAR_HEIGHT : 0)} />
      <View pointerEvents="box-none" style={[styles.bar, { top: insets.top }]}>
        <View pointerEvents="box-none" style={styles.side}>
          {leading ? (
            <Glass interactive style={styles.buttons}>
              {leading}
            </Glass>
          ) : (
            <View style={styles.spacer} />
          )}
        </View>
        {title ? (
          <Glass style={styles.title}>
            <Text variant="label" numberOfLines={1} aria-hidden>
              {title}
            </Text>
          </Glass>
        ) : null}
        <View pointerEvents="box-none" style={[styles.side, styles.end]}>
          {actions ? (
            <Glass interactive style={styles.buttons}>
              {actions}
            </Glass>
          ) : (
            <View style={styles.spacer} />
          )}
        </View>
      </View>
    </>
  );
}

/** Dissolves content into the page as it passes under floating controls. */
export function EdgeFade({ edge, height }: { edge: "top" | "bottom"; height: number }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const solid = colors.background;
  const clear = `${colors.background}00` as const;
  return (
    <LinearGradient
      pointerEvents="none"
      colors={edge === "top" ? [solid, `${solid}d9`, clear] : [clear, `${solid}b3`]}
      style={[styles.fade, { [edge]: 0, height }]}
    />
  );
}

const useStyles = makeStyles(() => ({
  bar: {
    position: "absolute",
    alignSelf: "center",
    width: "100%",
    maxWidth: CONTENT_WIDTH + space.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: space.sm,
    height: TOP_BAR_HEIGHT,
    paddingHorizontal: space.lg,
  },
  side: { flexGrow: 1, flexShrink: 0, flexDirection: "row" },
  /** Keeps the title centred when one side is empty. */
  spacer: { width: TOUCH_SIZE },
  end: { justifyContent: "flex-end" },
  buttons: { flexDirection: "row", borderRadius: radius.full },
  title: {
    flexShrink: 1,
    minWidth: 0,
    height: TOUCH_SIZE,
    justifyContent: "center",
    paddingHorizontal: space.lg,
    borderRadius: radius.full,
  },
  fade: { position: "absolute", left: 0, right: 0 },
}));

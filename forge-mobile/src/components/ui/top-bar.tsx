import { LinearGradient } from "expo-linear-gradient";
import { createContext, useContext, useState, type ReactNode } from "react";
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

/** The page title between floating glass buttons. Content scrolls beneath them. */
export function TopBar({
  leading,
  title,
  actions,
}: {
  leading?: ReactNode;
  title?: string | null;
  actions?: ReactNode;
}) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [actionsWidth, setActionsWidth] = useState(TOUCH_SIZE);
  // The same room on both sides keeps the title centred on the page, not between the buttons.
  const titleInset = space.lg + Math.max(actionsWidth, TOUCH_SIZE) + space.sm;
  return (
    <>
      <EdgeFade edge="top" height={insets.top + TOP_BAR_HEIGHT + space.md} />
      <View pointerEvents="box-none" style={[styles.bar, { top: insets.top }]}>
        {leading ? (
          <Glass interactive style={styles.buttons}>
            {leading}
          </Glass>
        ) : null}
        {title ? (
          <View pointerEvents="none" style={[styles.title, { left: titleInset, right: titleInset }]}>
            <Text variant="heading" align="center" numberOfLines={2} maxFontSizeMultiplier={1.2} style={styles.titleText}>
              {title}
            </Text>
          </View>
        ) : null}
        {actions ? (
          <Glass
            interactive
            onLayout={(event) => setActionsWidth(event.nativeEvent.layout.width)}
            style={[styles.buttons, styles.end]}
          >
            {actions}
          </Glass>
        ) : null}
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
      colors={edge === "top" ? [solid, `${solid}f2`, clear] : [clear, `${solid}b3`]}
      // Stays nearly solid behind the title, which has nothing else to stand on.
      locations={edge === "top" ? [0, 0.75, 1] : undefined}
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
    height: TOP_BAR_HEIGHT,
    paddingHorizontal: space.lg,
  },
  end: { marginLeft: "auto" },
  buttons: { flexDirection: "row", borderRadius: radius.full },
  title: { position: "absolute", top: 0, bottom: 0, justifyContent: "center" },
  titleText: { lineHeight: 21 },
  fade: { position: "absolute", left: 0, right: 0 },
}));

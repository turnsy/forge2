import { ChevronLeft } from "lucide-react-native";
import { useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { makeStyles, useTheme } from "@/theme/theme";
import { CONTENT_WIDTH, space } from "@/theme/tokens";
import { IconButton } from "./icon-button";
import { Text } from "./text";

export type ScreenProps = {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  /** Buttons beside the title, or in the top bar on pages with a back button. */
  actions?: ReactNode;
  /** Pinned below the content, above the keyboard. */
  footer?: ReactNode;
  onRefresh?: () => Promise<unknown>;
  children: ReactNode;
};

/** The frame every page uses: a large title that folds into the bar as you scroll. */
export function Screen({ title, subtitle, onBack, actions, footer, onRefresh, children }: ScreenProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [scrolled, setScrolled] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const hasBar = onBack !== undefined;

  async function refresh() {
    setRefreshing(true);
    try {
      await onRefresh?.();
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={[styles.screen, { paddingTop: insets.top }]}
    >
      {hasBar || scrolled ? (
        <View style={[styles.bar, scrolled && styles.barScrolled, !hasBar && styles.barFloating, !hasBar && { top: insets.top }]}>
          {onBack ? <IconButton icon={ChevronLeft} label="Back" onPress={onBack} /> : <View style={styles.barInset} />}
          <View style={styles.barTitle}>
            {scrolled ? (
              <Text variant="label" numberOfLines={1} aria-hidden>
                {title}
              </Text>
            ) : null}
          </View>
          {actions}
        </View>
      ) : null}
      <ScrollView
        style={styles.fill}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={32}
        onScroll={(event) => setScrolled(event.nativeEvent.contentOffset.y > 36)}
        refreshControl={
          onRefresh ? (
            <RefreshControl refreshing={refreshing} tintColor={colors.muted} onRefresh={() => void refresh()} />
          ) : undefined
        }
      >
        <View style={[styles.heading, !hasBar && styles.headingTop]}>
          <View style={styles.headingRow}>
            <Text variant="display" style={styles.headingTitle}>
              {title}
            </Text>
            {hasBar ? null : actions}
          </View>
          {subtitle ? <Text tone="muted">{subtitle}</Text> : null}
        </View>
        {children}
      </ScrollView>
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  fill: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.background },
  bar: {
    flexDirection: "row",
    alignItems: "center",
    height: 52,
    paddingHorizontal: space.sm,
    borderBottomWidth: 1,
    borderBottomColor: "transparent",
    backgroundColor: colors.background,
  },
  barFloating: { position: "absolute", left: 0, right: 0, zIndex: 1 },
  barScrolled: { borderBottomColor: colors.line },
  barInset: { width: space.md },
  barTitle: { flex: 1, minWidth: 0, paddingHorizontal: space.xs },
  heading: { gap: space.xs, paddingTop: space.xs },
  headingRow: { flexDirection: "row", alignItems: "center" },
  headingTitle: { flex: 1 },
  headingTop: { paddingTop: space.xl },
  content: {
    flexGrow: 1,
    gap: space.xl,
    width: "100%",
    maxWidth: CONTENT_WIDTH,
    alignSelf: "center",
    paddingHorizontal: space.xl - 4,
    paddingBottom: space.xxxl,
  },
  footer: {
    gap: space.sm,
    width: "100%",
    maxWidth: CONTENT_WIDTH,
    alignSelf: "center",
    paddingHorizontal: space.xl - 4,
    paddingVertical: space.md,
  },
}));

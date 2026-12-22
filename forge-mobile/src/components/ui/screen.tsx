import { ChevronLeft } from "lucide-react-native";
import { useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { makeStyles, useTheme } from "@/theme/theme";
import { CONTENT_WIDTH, space, TOP_BAR_HEIGHT } from "@/theme/tokens";
import { IconButton } from "./icon-button";
import { ForgeLogo } from "./logo";
import { Text } from "./text";
import { EdgeFade, TopBar, usePageFrame } from "./top-bar";

export type ScreenProps = {
  title: string;
  subtitle?: string;
  /** Leads with the Forge logo, for pages that introduce the app. */
  branded?: boolean;
  onBack?: () => void;
  /** Buttons at the top right. */
  actions?: ReactNode;
  /** Floats above the end of the content and the keyboard. */
  footer?: ReactNode;
  onRefresh?: () => Promise<unknown>;
  children: ReactNode;
};

/** The frame every page uses: a large title that moves into the top bar as you scroll. */
export function Screen({ title, subtitle, branded, onBack, actions, footer, onRefresh, children }: ScreenProps) {
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const frame = usePageFrame();
  const [scrolled, setScrolled] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [footerHeight, setFooterHeight] = useState(0);
  const leading = onBack ? <IconButton icon={ChevronLeft} label="Back" onPress={onBack} /> : frame.leading;
  const top = insets.top + (leading || actions ? TOP_BAR_HEIGHT : 0);
  const bottom = frame.bottom || insets.bottom;

  async function refresh() {
    setRefreshing(true);
    try {
      await onRefresh?.();
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.screen}>
      <View style={styles.fill}>
        <ScrollView
          style={styles.fill}
          contentContainerStyle={[
            styles.content,
            { paddingTop: top + space.sm, paddingBottom: (footer ? footerHeight : bottom) + space.xl },
          ]}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={32}
          onScroll={(event) => setScrolled(event.nativeEvent.contentOffset.y > 44)}
          refreshControl={
            onRefresh ? (
              <RefreshControl
                refreshing={refreshing}
                tintColor={colors.muted}
                progressViewOffset={top}
                onRefresh={() => void refresh()}
              />
            ) : undefined
          }
        >
          <View style={styles.heading}>
            {branded ? (
              <View style={styles.logo}>
                <ForgeLogo height={30} />
              </View>
            ) : null}
            <Text variant="display">{title}</Text>
            {subtitle ? <Text tone="muted">{subtitle}</Text> : null}
          </View>
          {children}
        </ScrollView>
        <TopBar leading={leading} title={scrolled ? title : null} actions={actions} />
        {footer ? (
          <View
            pointerEvents="box-none"
            onLayout={(event) => setFooterHeight(event.nativeEvent.layout.height)}
            style={styles.footer}
          >
            <EdgeFade edge="bottom" height={footerHeight} />
            <View pointerEvents="box-none" style={[styles.footerContent, { paddingBottom: Math.max(bottom, space.lg) }]}>
              {footer}
            </View>
          </View>
        ) : null}
      </View>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  fill: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.background },
  heading: { gap: space.xs },
  logo: { paddingTop: space.lg, paddingBottom: space.xxl },
  content: {
    flexGrow: 1,
    gap: space.xl,
    width: "100%",
    maxWidth: CONTENT_WIDTH,
    alignSelf: "center",
    paddingHorizontal: space.xl - 4,
  },
  footer: { position: "absolute", left: 0, right: 0, bottom: 0 },
  footerContent: {
    gap: space.sm,
    width: "100%",
    maxWidth: CONTENT_WIDTH,
    alignSelf: "center",
    paddingHorizontal: space.xl - 4,
    paddingTop: space.xxl,
  },
}));

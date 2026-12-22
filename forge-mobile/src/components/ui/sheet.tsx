import { X } from "lucide-react-native";
import { useEffect, useState, type ReactNode } from "react";
import {
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { makeStyles } from "@/theme/theme";
import { CONTENT_WIDTH, radius, space } from "@/theme/tokens";
import { IconButton } from "./icon-button";
import { Text } from "./text";

const useNativeDriver = Platform.OS !== "web";

/** Bottom sheet for focused edits and choices. Tapping outside closes it. */
export function Sheet({
  open,
  title,
  onClose,
  onClosed,
  footer,
  children,
  tall = false,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  /** Runs once the sheet is gone, when another one can safely open. */
  onClosed?: () => void;
  footer?: ReactNode;
  children: ReactNode;
  /** Fills most of the screen, for longer forms and search. */
  tall?: boolean;
}) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(open);
  const [progress] = useState(() => new Animated.Value(0));
  // Callers often clear their content on close, so keep the last one to animate out.
  const [shown, setShown] = useState({ title, footer, children });
  if (open && !mounted) setMounted(true);
  if (open && (shown.children !== children || shown.footer !== footer || shown.title !== title)) {
    setShown({ title, footer, children });
  }

  useEffect(() => {
    if (!mounted) return;
    const animation = Animated.timing(progress, {
      toValue: open ? 1 : 0,
      duration: open ? 240 : 160,
      easing: Easing.out(Easing.cubic),
      useNativeDriver,
    });
    animation.start(({ finished }) => {
      if (finished && !open) {
        setMounted(false);
        // iOS refuses to present a new modal while the last one is dismissing.
        if (onClosed) setTimeout(onClosed, 50);
      }
    });
    return () => animation.stop();
    // onClosed is only read as the sheet leaves; restarting on it would replay the exit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mounted, open, progress]);

  if (!mounted) return null;
  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [360, 0] });
  return (
    <Modal transparent statusBarTranslucent animationType="none" visible onRequestClose={onClose}>
      <Animated.View style={[styles.scrim, { opacity: progress }]}>
        <Pressable style={styles.fill} accessibilityLabel="Close" tabIndex={-1} onPress={onClose} />
      </Animated.View>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        pointerEvents="box-none"
        style={styles.anchor}
      >
        <Animated.View
          role="dialog"
          accessibilityLabel={shown.title}
          accessibilityViewIsModal
          style={[
            styles.sheet,
            tall && styles.tall,
            { paddingBottom: Math.max(insets.bottom, space.lg), transform: [{ translateY }] },
          ]}
        >
          <View style={styles.header}>
            <View style={styles.title}>
              <Text variant="heading">{shown.title}</Text>
            </View>
            <IconButton icon={X} label="Close" tone="muted" onPress={onClose} />
          </View>
          <ScrollView
            style={tall ? styles.fill : styles.shrink}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            {shown.children}
          </ScrollView>
          {shown.footer ? <View style={styles.footer}>{shown.footer}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = makeStyles((colors) => ({
  fill: { flex: 1 },
  shrink: { flexGrow: 0, flexShrink: 1 },
  scrim: { position: "absolute", top: 0, right: 0, bottom: 0, left: 0, backgroundColor: colors.scrim },
  anchor: { flex: 1, justifyContent: "flex-end", alignItems: "center" },
  sheet: {
    width: "100%",
    maxWidth: CONTENT_WIDTH,
    maxHeight: "90%",
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: colors.line,
    backgroundColor: colors.background,
  },
  tall: { height: "90%" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: space.xl,
    paddingRight: space.sm,
    paddingVertical: space.sm,
  },
  title: { flex: 1, minWidth: 0 },
  content: { gap: space.lg, paddingHorizontal: space.xl, paddingBottom: space.lg },
  footer: { gap: space.sm, paddingHorizontal: space.xl, paddingTop: space.sm },
}));

import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { makeStyles, useTheme } from "@/theme/theme";
import { CONTENT_WIDTH, space } from "@/theme/tokens";
import { ForgeMark } from "./logo";
import { Text } from "./text";

/** The Forge mark over a greeting, for places where something begins. */
export function Welcome({ title, subtitle }: { title: string; subtitle?: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.welcome}>
      <View style={styles.mark}>
        <ForgeMark size={44} color={colors.accent} />
      </View>
      <Text variant="display" align="center">
        {title}
      </Text>
      {subtitle ? (
        <Text tone="muted" align="center">
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

/** A page without navigation: the welcome and what follows it, centred together. */
export function WelcomeScreen({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + space.xl, paddingBottom: insets.bottom + space.xl },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <Welcome title={title} subtitle={subtitle} />
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  welcome: { gap: space.xs },
  mark: { alignItems: "center", paddingBottom: space.lg },
  screen: { flex: 1, backgroundColor: colors.background },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    gap: space.xl,
    width: "100%",
    maxWidth: CONTENT_WIDTH,
    alignSelf: "center",
    paddingHorizontal: space.xl - 4,
  },
}));

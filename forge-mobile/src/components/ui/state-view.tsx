import type { LucideIcon } from "lucide-react-native";
import type { ReactNode } from "react";
import { ActivityIndicator, View } from "react-native";
import { makeStyles, useTheme } from "@/theme/theme";
import { space } from "@/theme/tokens";
import { Button } from "./button";
import { Text } from "./text";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      {Icon ? <Icon size={28} strokeWidth={1.5} color={colors.faint} /> : null}
      <View style={styles.copy}>
        <Text variant="heading" align="center">
          {title}
        </Text>
        {description ? (
          <Text variant="label" tone="muted" align="center">
            {description}
          </Text>
        ) : null}
      </View>
      {action}
    </View>
  );
}

export function LoadingState({ label = "Loading" }: { label?: string }) {
  const styles = useStyles();
  const { colors } = useTheme();
  return (
    <View style={styles.wrap} role="progressbar" accessibilityLabel={label}>
      <ActivityIndicator color={colors.muted} />
    </View>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <EmptyState
      title="Couldn’t load this"
      description={message}
      action={onRetry ? <Button label="Try again" variant="secondary" size="sm" onPress={onRetry} /> : null}
    />
  );
}

const useStyles = makeStyles(() => ({
  wrap: {
    alignItems: "center",
    justifyContent: "center",
    gap: space.lg,
    paddingHorizontal: space.xl,
    paddingVertical: space.xxxl,
  },
  copy: { alignItems: "center", gap: space.xs + 2, maxWidth: 320 },
}));

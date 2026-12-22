import { View } from "react-native";
import { makeStyles } from "@/theme/theme";
import { radius, space } from "@/theme/tokens";
import { Text } from "./text";

/** Inline feedback next to the thing it is about. Renders nothing when empty. */
export function Message({
  children,
  tone = "danger",
}: {
  children: string | null | undefined;
  tone?: "danger" | "warning" | "success" | "neutral";
}) {
  const styles = useStyles();
  if (!children) return null;
  return (
    <View role={tone === "danger" ? "alert" : "status"} style={[styles.box, styles[tone]]}>
      <Text variant="label" tone={tone === "neutral" ? "muted" : tone}>
        {children}
      </Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  box: { paddingHorizontal: space.lg, paddingVertical: space.md, borderRadius: radius.md },
  danger: { backgroundColor: colors.dangerSoft },
  warning: { backgroundColor: colors.warningSoft },
  success: { backgroundColor: colors.successSoft },
  neutral: { backgroundColor: colors.raised },
}));

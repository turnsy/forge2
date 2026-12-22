import { View } from "react-native";
import { makeStyles } from "@/theme/theme";
import { radius, space } from "@/theme/tokens";
import { Text } from "./text";

export type BadgeTone = "neutral" | "accent" | "success" | "warning";

export function Badge({ label, tone = "neutral" }: { label: string; tone?: BadgeTone }) {
  const styles = useStyles();
  return (
    <View style={[styles.base, styles[tone]]}>
      <Text variant="caption" tone={tone === "neutral" ? "muted" : tone} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  base: {
    alignSelf: "flex-start",
    paddingHorizontal: space.sm + 2,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  neutral: { backgroundColor: colors.raised },
  accent: { backgroundColor: colors.accentSoft },
  success: { backgroundColor: colors.successSoft },
  warning: { backgroundColor: colors.warningSoft },
}));

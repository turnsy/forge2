import { View } from "react-native";
import { makeStyles } from "@/theme/theme";
import { radius } from "@/theme/tokens";

export function ProgressBar({ percent, label }: { percent: number; label: string }) {
  const styles = useStyles();
  const value = Math.round(Math.min(100, Math.max(0, percent)));
  return (
    <View
      role="progressbar"
      accessibilityLabel={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      style={styles.track}
    >
      <View style={[styles.fill, { width: `${value}%` }]} />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  track: {
    height: 4,
    overflow: "hidden",
    borderRadius: radius.full,
    backgroundColor: colors.raised,
  },
  fill: { height: "100%", borderRadius: radius.full, backgroundColor: colors.accent },
}));

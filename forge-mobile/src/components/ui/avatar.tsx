import { View } from "react-native";
import { makeStyles } from "@/theme/theme";
import { radius } from "@/theme/tokens";
import { Text } from "./text";

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((word) => word[0].toUpperCase()).join("") || "?";
}

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const styles = useStyles();
  return (
    <View style={[styles.circle, { width: size, height: size }]} aria-hidden>
      <Text variant="caption" tone="muted" style={{ fontSize: size * 0.34 }}>
        {initials(name)}
      </Text>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  circle: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.full,
    backgroundColor: colors.raised,
  },
}));

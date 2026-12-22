import { StyleSheet, View } from "react-native";
import { useTheme } from "@/theme/theme";
import { PERSON_TINTS, radius, fonts } from "@/theme/tokens";
import { Text } from "./text";

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((word) => word[0].toUpperCase()).join("") || "?";
}

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const { scheme } = useTheme();
  const tints = PERSON_TINTS[scheme];
  const tint = tints[[...name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % tints.length];
  return (
    <View style={[styles.circle, { width: size, height: size, backgroundColor: tint.background }]} aria-hidden>
      <Text variant="caption" style={{ color: tint.text, fontFamily: fonts.medium, fontSize: size * 0.36 }}>
        {initials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.full,
  },
});

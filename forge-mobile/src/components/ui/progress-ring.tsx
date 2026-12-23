import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { useTheme } from "@/theme/theme";
import { Text } from "./text";

const SIZE = 40;
const STROKE = 3;
const RADIUS = (SIZE - STROKE) / 2;
const LENGTH = 2 * Math.PI * RADIUS;

/** Progress at the end of a list row. */
export function ProgressRing({ percent }: { percent: number }) {
  const { colors } = useTheme();
  const value = Math.round(Math.min(100, Math.max(0, percent)));
  const circle = { cx: SIZE / 2, cy: SIZE / 2, r: RADIUS, strokeWidth: STROKE, fill: "none" };
  return (
    <View
      role="progressbar"
      accessibilityLabel={`${value}% complete`}
      aria-valuenow={value}
      style={{ width: SIZE, height: SIZE, alignItems: "center", justifyContent: "center" }}
    >
      <Svg width={SIZE} height={SIZE} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}>
        <Circle {...circle} stroke={colors.raised} />
        <Circle
          {...circle}
          stroke={value > 0 ? colors.accent : "none"}
          strokeLinecap="round"
          strokeDasharray={[(LENGTH * value) / 100, LENGTH]}
        />
      </Svg>
      <Text variant="caption" numeric maxFontSizeMultiplier={1} style={{ fontSize: 12 }}>
        {value}
      </Text>
    </View>
  );
}

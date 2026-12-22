import Svg, { Path } from "react-native-svg";
import { useTheme } from "@/theme/theme";

export function ForgeLogo({ size = 32 }: { size?: number }) {
  const { colors } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80" accessibilityLabel="Forge" role="img">
      <Path d="M0 0H80L66 18H0ZM0 30H61L47 48H20V80H0Z" fill={colors.text} />
    </Svg>
  );
}

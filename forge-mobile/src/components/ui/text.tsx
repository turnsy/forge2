import { Text as NativeText, type TextProps as NativeTextProps } from "react-native";
import { useTheme } from "@/theme/theme";
import { typeScale, type Colors } from "@/theme/tokens";

export type TextTone = "text" | "muted" | "faint" | "accent" | "onAccent" | "background" | "success" | "warning" | "danger";

export type TextProps = NativeTextProps & {
  variant?: keyof typeof typeScale;
  tone?: TextTone & keyof Colors;
  align?: "left" | "center" | "right";
  /** Fixed-width digits, so columns of numbers line up. */
  numeric?: boolean;
};

export function Text({
  variant = "body",
  tone = "text",
  align,
  numeric,
  style,
  ...props
}: TextProps) {
  const { colors } = useTheme();
  const isHeading = variant === "display" || variant === "title" || variant === "heading";
  return (
    <NativeText
      accessibilityRole={isHeading ? "header" : undefined}
      maxFontSizeMultiplier={1.6}
      {...props}
      style={[
        typeScale[variant],
        { color: colors[tone] },
        align ? { textAlign: align } : null,
        numeric ? { fontVariant: ["tabular-nums"] } : null,
        style,
      ]}
    />
  );
}

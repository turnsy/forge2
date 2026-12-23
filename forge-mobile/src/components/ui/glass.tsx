import { BlurView } from "expo-blur";
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import type { ReactNode } from "react";
import { Platform, StyleSheet, View, type ViewProps, type ViewStyle } from "react-native";
import { makeStyles, useTheme } from "@/theme/theme";

const hasLiquidGlass = Platform.OS === "ios" && isLiquidGlassAvailable() && isGlassEffectAPIAvailable();
const webBlur = { backdropFilter: "blur(18px) saturate(180%)" } as ViewStyle;

/**
 * The material for controls that float over content: Liquid Glass on iOS 26,
 * blur on older iPhones and the web, and a tinted surface on Android. Keep it
 * to controls, never stack it, and never fade it, which turns the effect off.
 */
export function Glass({
  children,
  interactive = false,
  style,
  ...props
}: ViewProps & {
  children?: ReactNode;
  /** Responds to touch, for glass that is itself a button. */
  interactive?: boolean;
}) {
  const styles = useStyles();
  const { scheme } = useTheme();
  if (hasLiquidGlass) {
    return (
      <GlassView {...props} colorScheme={scheme} isInteractive={interactive} style={style}>
        {children}
      </GlassView>
    );
  }
  return (
    <View {...props} style={[styles.shadow, style]}>
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.surface,
          // Match the caller's corners, since blur has to be clipped to them.
          { borderRadius: StyleSheet.flatten(style)?.borderRadius },
          Platform.OS === "web" && webBlur,
          Platform.OS === "android" && styles.solid,
        ]}
      >
        {Platform.OS === "ios" ? (
          <BlurView intensity={40} tint={scheme} style={StyleSheet.absoluteFill} />
        ) : null}
      </View>
      {children}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  shadow: { zIndex: 0, boxShadow: "0 8px 28px rgba(0, 0, 0, 0.14)", borderCurve: "continuous" },
  surface: {
    zIndex: -1,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.glassEdge,
    backgroundColor: colors.glass,
    boxShadow: `inset 0 1px 0 ${colors.glassEdge}`,
  },
  solid: { backgroundColor: colors.raised },
}));

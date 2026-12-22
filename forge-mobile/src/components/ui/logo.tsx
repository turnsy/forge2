import { useEffect, useState } from "react";
import { Animated, Easing, Platform, StyleSheet, View } from "react-native";
import Svg, { G, Path } from "react-native-svg";
import { useTheme } from "@/theme/theme";

/** The mark is two struck bars, drawn apart so they can move apart. */
const BARS = ["M0 0H80L66 18H0Z", "M0 30H61L47 48H20V80H0Z"] as const;

/** Letter outlines from the web app's forge-logo.svg. */
const WORDMARK = [
  { x: 0, d: "M58 0H191V433H266V544H191C192 595 209 611 262 611H274V737C258 739 251 739 241 739C183 739 136 718 102 677C75 645 65 613 58 544H10V433H58Z" },
  { x: 18.6667, d: "M323 567C162 567 30 436 30 277C30 117 162 -13 324 -13C485 -13 619 117 619 273C619 438 490 567 323 567ZM324 445C413 445 485 370 485 277C485 184 413 109 325 109C235 109 164 184 164 279C164 370 236 445 324 445Z" },
  { x: 61.3333, d: "M54 0H187V308C184 390 226 436 306 439V567H296C239 567 211 551 176 500V554H54Z" },
  { x: 82.6667, d: "M484 554V484C442 540 383 567 303 567C146 567 30 445 30 281C30 110 144 -13 302 -13C380 -13 432 12 484 73C479 -46 428 -104 329 -104C267 -104 229 -88 190 -45H39C84 -156 188 -221 324 -221C424 -221 503 -186 555 -120C594 -69 611 -1 611 105V554ZM318 445C413 445 478 377 478 275C478 175 416 109 320 109C225 109 164 174 164 275C164 377 225 445 318 445Z" },
  { x: 126.667, d: "M603 218C607 238 608 250 608 270C608 441 487 567 322 567C159 567 30 438 30 275C30 113 161 -13 330 -13C421 -13 492 20 550 87C571 113 585 136 594 164H449C415 124 382 109 327 109C248 109 190 151 174 218ZM170 335C191 407 245 445 324 445C406 445 460 406 477 335Z" },
] as const;

/** The mark on its own. Also works as an icon beside Lucide's. */
export function ForgeMark({ size = 32, color }: { size?: number | string; color?: string }) {
  const { colors } = useTheme();
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80" aria-hidden>
      <Path d={BARS.join("")} fill={color ?? colors.text} />
    </Svg>
  );
}

/** The mark and name together, for places that introduce the app. */
export function ForgeLogo({ height = 32 }: { height?: number }) {
  const { colors } = useTheme();
  return (
    <Svg width={(height * 277.333) / 80} height={height} viewBox="0 0 277.333 80" accessibilityLabel="Forge" role="img">
      <Path d={BARS.join("")} fill={colors.text} />
      <G transform="translate(108 1.2)">
        {WORDMARK.map(({ x, d }) => (
          <Path key={x} transform={`translate(${x} 57.2667) scale(0.06666667 -0.06666667)`} d={d} fill={colors.text} />
        ))}
      </G>
    </Svg>
  );
}

/** The mark being struck, while the assistant works. */
export function ForgeWorking({ size = 20 }: { size?: number }) {
  const { colors } = useTheme();
  const [beat] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(beat, {
        toValue: 1,
        duration: 1100,
        easing: Easing.linear,
        useNativeDriver: Platform.OS !== "web",
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [beat]);

  // The top bar lifts and lands, and the lower one lights up as it is hit.
  const lift = beat.interpolate({ inputRange: [0, 0.35, 0.5, 1], outputRange: [0, -size * 0.2, 0, 0] });
  const glow = beat.interpolate({ inputRange: [0, 0.45, 0.55, 1], outputRange: [0.45, 0.45, 1, 0.45] });
  const moving = [{ transform: [{ translateY: lift }] }, { opacity: glow }];
  return (
    <View aria-hidden style={{ width: size, height: size }}>
      {BARS.map((bar, index) => (
        <Animated.View key={bar} style={[StyleSheet.absoluteFill, moving[index]]}>
          <Svg width={size} height={size} viewBox="0 0 80 80">
            <Path d={bar} fill={colors.accent} />
          </Svg>
        </Animated.View>
      ))}
    </View>
  );
}

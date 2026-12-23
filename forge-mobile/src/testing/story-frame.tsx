import { useState, type ReactNode } from "react";
import { ScrollView, View } from "react-native";
import { SegmentedControl, ToastProvider } from "@/components/ui";
import { createDemoServices } from "@/lib/demo/services";
import { DEMO_ATHLETE_ID, DEMO_COACH_ID } from "@/lib/demo/seed";
import { ServicesProvider } from "@/lib/services/context";
import { SessionProvider, useSession } from "@/lib/services/session";
import { makeStyles, ThemeProvider, type ThemeRole } from "@/theme/theme";
import { space, type ColorScheme } from "@/theme/tokens";

const SCHEMES = [
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
] as const;
const ROLES = [
  { value: "coach", label: "Coach" },
  { value: "athlete", label: "Athlete" },
] as const;

type Look = { scheme: ColorScheme; role: Exclude<ThemeRole, "neutral"> };

// Each story mounts its own frame, so the last choice is kept outside it.
let lastLook: Look = { scheme: "dark", role: "coach" };

/** Every story sits on the real background, with sample data and theme switches. */
export function StoryFrame({ children }: { children: ReactNode }) {
  const [{ scheme, role }, setLook] = useState(lastLook);
  const change = (next: Partial<Look>) => {
    lastLook = { ...lastLook, ...next };
    setLook(lastLook);
  };
  return (
    <ThemeProvider scheme={scheme} role={role}>
      <ToastProvider>
        <Frame>
          <View style={{ flexDirection: "row", gap: space.sm }}>
            <View style={{ flex: 1 }}>
              <SegmentedControl label="Theme" options={SCHEMES} value={scheme} onChange={(next) => change({ scheme: next })} />
            </View>
            <View style={{ flex: 1 }}>
              <SegmentedControl label="Role" options={ROLES} value={role} onChange={(next) => change({ role: next })} />
            </View>
          </View>
          <SampleData key={role} userId={role === "coach" ? DEMO_COACH_ID : DEMO_ATHLETE_ID}>
            {children}
          </SampleData>
        </Frame>
      </ToastProvider>
    </ThemeProvider>
  );
}

function Frame({ children }: { children: ReactNode }) {
  const styles = useStyles();
  return (
    <ScrollView style={styles.frame} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

function SampleData({ userId, children }: { userId: string; children: ReactNode }) {
  const [services] = useState(() => createDemoServices({ userId }));
  return (
    <ServicesProvider services={services}>
      <SessionProvider>
        <WhenSignedIn>{children}</WhenSignedIn>
      </SessionProvider>
    </ServicesProvider>
  );
}

function WhenSignedIn({ children }: { children: ReactNode }) {
  return useSession().status === "signedIn" ? children : null;
}

const useStyles = makeStyles((colors) => ({
  frame: { flex: 1, backgroundColor: colors.background },
  content: { gap: space.xl, padding: space.lg, paddingBottom: space.xxxl },
}));

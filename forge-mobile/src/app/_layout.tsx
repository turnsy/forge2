import "@/lib/polyfills";
import { errorMessage } from "@forge/core/api/errors";
import { Geist_400Regular, Geist_500Medium, Geist_600SemiBold, useFonts } from "@expo-google-fonts/geist";
import { Sora_600SemiBold, Sora_700Bold } from "@expo-google-fonts/sora";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect, useState } from "react";
import { Button, ErrorState, Screen, ToastProvider } from "@/components/ui";
import { ServicesProvider, useServices } from "@/lib/services/context";
import { createServices } from "@/lib/services/create";
import { SessionProvider, useSession } from "@/lib/services/session";
import { ThemeProvider, useTheme } from "@/theme/theme";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [services] = useState(createServices);
  const [fontsLoaded, fontError] = useFonts({ Geist_400Regular, Geist_500Medium, Geist_600SemiBold, Sora_600SemiBold, Sora_700Bold });
  // System fonts are a fine fallback, so a font problem never blocks the app.
  if (!fontsLoaded && !fontError) return null;
  return (
    <ServicesProvider services={services}>
      <SessionProvider>
        <App />
      </SessionProvider>
    </ServicesProvider>
  );
}

function App() {
  const session = useSession();
  const role = session.status === "signedIn" ? session.me.role : null;
  const isLoading = session.status === "loading";

  useEffect(() => {
    if (!isLoading) void SplashScreen.hideAsync();
  }, [isLoading]);

  return (
    <ThemeProvider role={role ?? "neutral"}>
      <ToastProvider>
        <StatusBar style="auto" />
        {isLoading ? null : session.status === "error" ? (
          <SessionError error={session.error} onRetry={session.retry} />
        ) : (
          <Routes signedIn={session.status === "signedIn"} role={role} />
        )}
      </ToastProvider>
    </ThemeProvider>
  );
}

function Routes({ signedIn, role }: { signedIn: boolean; role: "coach" | "athlete" | null }) {
  const { colors } = useTheme();
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(colors.background);
  }, [colors.background]);
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && role === null}>
        <Stack.Screen name="choose-role" />
      </Stack.Protected>
      <Stack.Protected guard={role === "athlete"}>
        <Stack.Screen name="athlete" />
      </Stack.Protected>
      <Stack.Protected guard={role === "coach"}>
        <Stack.Screen name="coach" />
      </Stack.Protected>
      <Stack.Screen name="storybook" />
    </Stack>
  );
}

function SessionError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { auth } = useServices();
  return (
    <Screen title="Forge">
      <ErrorState message={errorMessage(error)} onRetry={onRetry} />
      <Button label="Sign out" variant="ghost" onPress={() => void auth.signOut()} />
    </Screen>
  );
}

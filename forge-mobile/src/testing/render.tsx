import { render } from "@testing-library/react-native";
import type { QueryClient } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ToastProvider } from "@/components/ui";
import { createDemoData } from "@/lib/demo/seed";
import { createDemoServices } from "@/lib/demo/services";
import { createQueryClient, ServicesProvider } from "@/lib/services/context";
import { SessionProvider, useSession } from "@/lib/services/session";
import { ThemeProvider } from "@/theme/theme";

const METRICS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function WhenReady({ children }: { children: ReactElement }) {
  return useSession().status === "loading" ? null : <View testID="ready">{children}</View>;
}

const clients: QueryClient[] = [];

// Cached queries hold timers that would keep Jest running.
afterEach(() => clients.splice(0).forEach((client) => client.clear()));

/** Renders a screen against the in-memory backend, which tests can then inspect. */
export async function renderApp(ui: ReactElement, userId: string | null) {
  const data = createDemoData();
  const services = createDemoServices({ data, userId, delayMs: 0 });
  const queryClient = createQueryClient();
  clients.push(queryClient);
  const view = await render(
    <SafeAreaProvider initialMetrics={METRICS}>
      <ServicesProvider services={services} queryClient={queryClient}>
        <SessionProvider>
          <ThemeProvider role="neutral" scheme="dark">
            <ToastProvider>
              <WhenReady>{ui}</WhenReady>
            </ToastProvider>
          </ThemeProvider>
        </SessionProvider>
      </ServicesProvider>
    </SafeAreaProvider>,
  );
  await view.findByTestId("ready");
  return { ...view, data, services };
}

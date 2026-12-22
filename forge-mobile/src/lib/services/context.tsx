import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ForgeApiError } from "@forge/core/api/errors";
import { createContext, useContext, useState, type ReactNode } from "react";
import type { Services } from "./types";

const ServicesContext = createContext<Services | null>(null);

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // A rejected request won't succeed by asking again; a dropped one might.
        retry: (count, error) =>
          count < 2 && !(error instanceof ForgeApiError && error.status >= 400 && error.status < 500),
      },
    },
  });
}

export function ServicesProvider({
  services,
  queryClient,
  children,
}: {
  services: Services;
  queryClient?: QueryClient;
  children: ReactNode;
}) {
  const [client] = useState(() => queryClient ?? createQueryClient());
  return (
    <ServicesContext.Provider value={services}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </ServicesContext.Provider>
  );
}

export function useServices(): Services {
  const services = useContext(ServicesContext);
  if (!services) throw new Error("useServices needs a ServicesProvider");
  return services;
}

export function useApi() {
  return useServices().api;
}

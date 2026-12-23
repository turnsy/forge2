import { errorMessage } from "@forge/core/api/errors";
import type { ReactNode } from "react";
import { ErrorState, LoadingState } from "./state-view";

type Query<T> = {
  data: T | undefined;
  error: unknown;
  refetch: () => unknown;
};

/** Loading, error and empty states for anything that comes from the server. */
export function QueryView<T>({
  query,
  isEmpty,
  empty,
  children,
}: {
  query: Query<T>;
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
  children: (data: T) => ReactNode;
}) {
  // Data already on screen stays there if a background refresh fails.
  if (query.data === undefined) {
    return query.error ? (
      <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
    ) : (
      <LoadingState />
    );
  }
  if (isEmpty?.(query.data)) return empty;
  return children(query.data);
}

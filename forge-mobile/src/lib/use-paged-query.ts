import type { PaginatedResult } from "@forge/core/lists/types";
import { useInfiniteQuery } from "@tanstack/react-query";

/** A list that loads a page at a time and reads as one array. */
export function usePagedQuery<T>(
  queryKey: readonly unknown[],
  load: (page: number) => Promise<Pick<PaginatedResult<T>, "items" | "hasMore">>,
) {
  return useInfiniteQuery({
    queryKey: [...queryKey, "pages"],
    queryFn: ({ pageParam }) => load(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => (last.hasMore ? pages.length + 1 : undefined),
    select: (data) => data.pages.flatMap((page) => page.items),
    // Keeps the old results in place while a new search loads.
    placeholderData: (previous) => previous,
  });
}

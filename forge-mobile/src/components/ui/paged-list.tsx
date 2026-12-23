import type { ReactNode } from "react";
import { Button } from "./button";
import { ListGroup } from "./list";
import { QueryView } from "./query-view";
import { SearchField } from "./search-field";
import { EmptyState } from "./state-view";

type PagedQuery<T> = {
  data: T[] | undefined;
  error: unknown;
  refetch: () => unknown;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => unknown;
};

/** Search, results, "Show more", and what to say when there are none. */
export function PagedList<T>({
  query,
  search,
  onSearch,
  placeholder,
  empty,
  filters,
  filtered = false,
  children,
}: {
  query: PagedQuery<T>;
  search: string;
  onSearch: (search: string) => void;
  placeholder: string;
  /** Shown when there is nothing at all, rather than nothing matching. */
  empty: ReactNode;
  /** Controls between the search and the results. */
  filters?: ReactNode;
  /** Whether those controls are narrowing the results. */
  filtered?: boolean;
  children: (item: T) => ReactNode;
}) {
  const nothingYet = query.data?.length === 0 && search.trim() === "" && !filtered;
  return (
    <>
      {nothingYet ? null : <SearchField value={search} onChange={onSearch} placeholder={placeholder} />}
      {nothingYet ? null : filters}
      <QueryView
        query={query}
        isEmpty={(items) => items.length === 0}
        empty={nothingYet ? empty : <EmptyState title="No matches" description={filtered ? "Try fewer filters." : "Try a different search."} />}
      >
        {(items) => (
          <>
            <ListGroup>{items.map(children)}</ListGroup>
            {query.hasNextPage ? (
              <Button
                label="Show more"
                variant="secondary"
                loading={query.isFetchingNextPage}
                onPress={() => void query.fetchNextPage()}
              />
            ) : null}
          </>
        )}
      </QueryView>
    </>
  );
}

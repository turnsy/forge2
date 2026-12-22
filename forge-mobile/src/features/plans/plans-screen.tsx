import { formatDate } from "@forge/core/format/date";
import { ClipboardList, Plus } from "lucide-react-native";
import { useState } from "react";
import { Button, EmptyState, IconButton, ListRow, PagedList, Screen } from "@/components/ui";
import { queryKeys } from "@/lib/query-keys";
import { useApi } from "@/lib/services/context";
import { useDebounced } from "@/lib/use-debounced";
import { usePagedQuery } from "@/lib/use-paged-query";
import { weeksLabel } from "./labels";

export function PlansScreen({ onOpen, onCreate }: { onOpen: (planId: string) => void; onCreate: () => void }) {
  const api = useApi();
  const [search, setSearch] = useState("");
  const q = useDebounced(search.trim());
  const plans = usePagedQuery(queryKeys.plans(q), (page) => api.coach.plans({ q, page }));
  return (
    <Screen
      title="Plans"
      onRefresh={() => plans.refetch()}
      actions={<IconButton icon={Plus} label="New plan" onPress={onCreate} />}
    >
      <PagedList
        query={plans}
        search={search}
        onSearch={setSearch}
        placeholder="Search plans"
        empty={
          <EmptyState
            icon={ClipboardList}
            title="No plans yet"
            description="Write one yourself, or ask the assistant for a first draft."
            action={<Button label="New plan" size="sm" onPress={onCreate} />}
          />
        }
      >
        {(plan) => (
          <ListRow
            key={plan.id}
            title={plan.title}
            subtitle={`${weeksLabel(plan.weekCount)} · ${formatDate(plan.createdAt)}`}
            onPress={() => onOpen(plan.id)}
          />
        )}
      </PagedList>
    </Screen>
  );
}

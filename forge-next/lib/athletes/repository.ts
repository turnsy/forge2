import {
  escapeIlikePattern,
  getListOffset,
  normalizeListQuery,
  toPaginatedResult,
} from "@forge/core/lists/query";
import type { ListQuery, PaginatedResult } from "@forge/core/lists/types";
import { createClient } from "@/utils/supabase/data-client";
import type { CoachAthleteListItem, CoachAthleteRow } from "@forge/core/athletes/types";

type CoachAthleteRowWithCount = CoachAthleteRow & {
  total_count: number;
};

export function mapCoachAthleteRow(row: CoachAthleteRow): CoachAthleteListItem {
  return {
    id: row.athlete_id,
    name: row.full_name?.trim() || "Unnamed athlete",
    email: row.email?.trim() || "",
    currentPlanId: row.current_plan_id ?? null,
    currentPlanName: row.current_plan_name?.trim() || null,
    completionPercent:
      row.completion_percent === null || row.completion_percent === undefined
        ? null
        : Number(row.completion_percent),
    joinedAt: row.linked_at,
  };
}

function getTotalCount(rows: CoachAthleteRowWithCount[]): number {
  return rows.length > 0 ? Number(rows[0].total_count) : 0;
}

export async function listCoachAthletes(
  query: ListQuery = normalizeListQuery({}),
): Promise<PaginatedResult<CoachAthleteListItem>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_coach_athletes", {
    p_search: query.q ? escapeIlikePattern(query.q) : null,
    p_limit: query.limit,
    p_offset: getListOffset(query),
  });

  if (error) {
    throw new Error(error.message);
  }

  const rows = (data as CoachAthleteRowWithCount[] | null) ?? [];
  const items = rows.map(mapCoachAthleteRow);

  return toPaginatedResult(items, getTotalCount(rows), query);
}

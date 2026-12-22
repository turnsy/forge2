import type { ListParams, ForgeApi } from "./contract";
import { ForgeApiError, NETWORK_ERROR_MESSAGE } from "./errors";

export type ForgeApiOptions = {
  /** Server origin. Leave empty for same-origin requests in the browser. */
  baseUrl?: string;
  /** Bearer token for clients without cookies. */
  getAccessToken?: () => Promise<string | null>;
  fetch?: typeof fetch;
};

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

async function readError(response: Response): Promise<string> {
  const body = (await response.json().catch(() => null)) as {
    error?: unknown;
    errors?: { path?: string; message?: string }[];
  } | null;
  if (typeof body?.error === "string") return body.error;
  const first = body?.errors?.[0];
  if (first?.message) {
    return [first.path, first.message].filter(Boolean).join(": ");
  }
  return "Something went wrong. Try again.";
}

function query(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

const list = (params: ListParams = {}) => query(params);
const id = encodeURIComponent;

export function createForgeApi(options: ForgeApiOptions = {}): ForgeApi {
  const baseUrl = (options.baseUrl ?? "").replace(/\/+$/, "");

  async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
    const token = await options.getAccessToken?.();
    const send = options.fetch ?? globalThis.fetch;
    const headers: Record<string, string> = { accept: "application/json" };
    if (body !== undefined) headers["content-type"] = "application/json";
    if (token) headers.authorization = `Bearer ${token}`;

    let response: Response;
    try {
      response = await send(`${baseUrl}/api${path}`, {
        method,
        headers,
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    } catch {
      throw new ForgeApiError(NETWORK_ERROR_MESSAGE, 0);
    }
    if (!response.ok) {
      throw new ForgeApiError(await readError(response), response.status);
    }
    return (await response.json()) as T;
  }

  async function field<K extends string, T>(
    key: K,
    pending: Promise<Record<K, T>>,
  ): Promise<T> {
    return (await pending)[key];
  }

  const done = async (pending: Promise<unknown>): Promise<void> => {
    await pending;
  };

  return {
    me: () => request("GET", "/me"),
    updateFullName: (fullName) => done(request("PATCH", "/me", { fullName })),
    selectRole: (role) => done(request("POST", "/me/role", { role })),
    updateLink: (relationshipId, action) =>
      done(request("POST", `/links/${id(relationshipId)}`, { action })),
    exerciseVideos: (ids) =>
      field("videos", request("POST", "/exercises/videos", { ids })),
    profile: (athleteId) => request("GET", `/metadata${query({ athleteId })}`),
    saveProfile: (athleteId, answers) =>
      request("POST", "/metadata", { op: "values", athleteId, answers }),
    profileHistory: (athleteId, before) =>
      request("GET", `/metadata${query({ athleteId, history: "true", before })}`),

    athlete: {
      home: () => request("GET", "/athlete/home"),
      history: () => field("plans", request("GET", "/athlete/history")),
      inviteFields: (code) => field("fields", request("POST", "/metadata/invite", { code })),
      requestLink: (code, answers) =>
        done(request("POST", "/metadata/invite", { code, answers })),
      saveSet: (assignmentId, input) =>
        done(request("PUT", `/athlete/assignments/${id(assignmentId)}/sets`, input)),
      completeDay: (assignmentId, day) =>
        request("POST", `/athlete/assignments/${id(assignmentId)}/complete-day`, day),
      maxes: () => field("maxes", request("GET", "/athlete/maxes")),
      saveMax: (input) => done(request("POST", "/athlete/maxes", input)),
      searchExercises: (text) =>
        field("exercises", request("POST", "/athlete/exercises/search", { query: text })),
      confirmExercise: (input) =>
        field("exercise", request("POST", "/athlete/exercises/confirm", input)),
    },

    coach: {
      athletes: (params) => request("GET", `/coach/athletes${list(params)}`),
      roster: ({ filters = [], ...params } = {}) =>
        request("POST", "/metadata", { op: "search", filters, ...params }),
      athlete: (athleteId) => request("GET", `/coach/athletes/${id(athleteId)}`),
      invites: () => field("invites", request("GET", "/coach/invites")),
      profileFields: () => field("fields", request("GET", "/metadata")),
      saveProfileField: (input) => request("POST", "/metadata", { op: "field", ...input }),
      athleteMaxes: (athleteId) =>
        field("maxes", request("GET", `/coach/athletes/${id(athleteId)}/maxes`)),
      saveAthleteMax: (athleteId, input) =>
        done(request("POST", `/coach/athletes/${id(athleteId)}/maxes`, input)),
      saveAssignment: (assignmentId, plan) =>
        done(request("PUT", `/coach/assignments/${id(assignmentId)}`, { plan })),

      plans: (params) => request("GET", `/coach/plans${list(params)}`),
      plan: (planId) => request("GET", `/coach/plans/${id(planId)}`),
      planVersions: (planId) =>
        field("versions", request("GET", `/coach/plans/${id(planId)}/versions`)),
      createPlan: (input) => request("POST", "/coach/plans", input),
      savePlan: (planId, input) =>
        done(request("POST", `/coach/plans/${id(planId)}/versions`, input)),
      assignPlan: (planId, athleteIds) =>
        done(request("POST", `/coach/plans/${id(planId)}/assignments`, { athleteIds })),
      planDeleteInfo: (planId) =>
        request("GET", `/coach/plans/${id(planId)}/delete-info`),
      deletePlan: (planId) => done(request("DELETE", `/coach/plans/${id(planId)}`)),

      exercises: (params = {}) => request("GET", `/coach/exercises${query(params)}`),
      exerciseUsage: (exerciseId) =>
        request("GET", `/coach/exercises/${id(exerciseId)}`),
      manageExercise: (exerciseId, input) =>
        done(request("POST", `/coach/exercises/${id(exerciseId)}`, input)),
      setExerciseVideo: (exerciseId, videoUrl) =>
        field(
          "videoUrl",
          request("POST", `/coach/exercises/${id(exerciseId)}/video`, { videoUrl }),
        ),
      searchExercises: (text) =>
        field("exercises", request("POST", "/coach/exercises/search", { query: text })),
      confirmExercise: (input) =>
        field("exercise", request("POST", "/coach/exercises/confirm", input)),
    },
  };
}

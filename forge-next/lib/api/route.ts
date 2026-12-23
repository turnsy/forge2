import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth/api";
import type { AuthUser, UserRole } from "@forge/core/auth/types";
import { toHttpStatus, type ServiceResult } from "@forge/core/errors/service-error";

/** Throw inside a route handler to answer with a status and a message. */
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

type RouteContext<P> = { params: Promise<P> };

type Handler<P> = (input: {
  request: Request;
  user: AuthUser;
  params: P;
}) => Promise<unknown>;

/**
 * Wraps an API route with the role check, JSON encoding and error mapping.
 * Handlers return plain data, or a Response when they need another status.
 */
export function withRole<P = Record<string, never>>(
  role: UserRole | "any",
  handler: Handler<P>,
) {
  return async (request: Request, context?: RouteContext<P>): Promise<Response> => {
    const auth = await requireApiRole(role);
    if (!auth.ok) return auth.response;

    try {
      const params = (await context?.params) ?? ({} as P);
      const result = await handler({ request, user: auth.user, params });
      return result instanceof Response ? result : NextResponse.json(result);
    } catch (error) {
      if (error instanceof HttpError) {
        return NextResponse.json({ error: error.message }, { status: error.status });
      }
      console.error("API route failed", error);
      return NextResponse.json(
        { error: "Something went wrong. Try again." },
        { status: 500 },
      );
    }
  };
}

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new HttpError(400, "Invalid JSON body");
  }
  return body as Record<string, unknown>;
}

/** Returns a successful service result, or throws the matching HttpError. */
export function unwrap<T>(result: ServiceResult<T>): { ok: true } & T {
  if (!result.ok) throw new HttpError(toHttpStatus(result.code), result.message);
  return result;
}

/** Same, for the actions that report failures as `{ ok: false, error }`. */
export function unwrapAction(result: { ok: true } | { ok: false; error: string }) {
  if (!result.ok) throw new HttpError(422, result.error);
  return { ok: true as const };
}

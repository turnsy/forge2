import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export function readBearerToken(authorization: string | null): string | null {
  const match = authorization?.match(/^Bearer\s+(\S+)$/i);
  return match ? match[1] : null;
}

/**
 * A request-scoped client acting as the token's user. Row-level security sees
 * the same user as it would for a cookie session. `getClaims` verifies the
 * token itself, since there is no stored session to read it from.
 */
export function createSupabaseFromAccessToken(accessToken: string): SupabaseClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    throw new Error("Supabase environment variables are not configured.");
  }

  const client = createClient(supabaseUrl, supabaseKey, {
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  const getClaims = client.auth.getClaims.bind(client.auth);
  client.auth.getClaims = (jwt = accessToken, options) => getClaims(jwt, options);

  return client;
}

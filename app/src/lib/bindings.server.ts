// Server-only settings, read from environment variables.
//
// On Vercel these are set in the project's Environment Variables. On the
// Cloudflare build they come from Worker vars/secrets, which the runtime also
// exposes on process.env (nodejs_compat, compatibility_date >= 2025-04-01).
//
// Always read inside a handler, never at module top level: some runtimes only
// populate process.env per request.

type AppEnv = {
  /** Supabase project URL, e.g. https://abcd.supabase.co */
  SUPABASE_URL?: string;
  /** Supabase secret (service role) key. Server-only; never sent to a browser. */
  SUPABASE_SECRET_KEY?: string;
  /** Enables booking notification emails via Resend. */
  RESEND_API_KEY?: string;
  /** Turns the /demo/agent page from a scripted demo into a live one. Server
   *  only: it is read in /api/agent and never reaches a browser. Without it
   *  the demo runs its scripted cases, exactly as before. */
  ANTHROPIC_API_KEY?: string;
};

export function bindings(): AppEnv {
  const e = (typeof process !== "undefined" ? process.env : {}) as Record<
    string,
    string | undefined
  >;
  return {
    SUPABASE_URL: e.SUPABASE_URL,
    // The Vercel Supabase integration may set either name.
    SUPABASE_SECRET_KEY: e.SUPABASE_SECRET_KEY || e.SUPABASE_SERVICE_ROLE_KEY,
    RESEND_API_KEY: e.RESEND_API_KEY,
    ANTHROPIC_API_KEY: e.ANTHROPIC_API_KEY,
  };
}

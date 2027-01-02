/**
 * invite-admin edge function.
 *
 * Called by the Manage Team UI. Validates the caller is an admin,
 * inserts a row into admin_invites, then triggers a Supabase magic
 * link to the invitee. When they click the link and sign in, the
 * `handle_new_user` DB trigger sees the matching invite row and
 * promotes them to admin automatically.
 */
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { siteHost } from "../_shared/adminGuard.ts";
import { isApprovedRecipient } from "./recipients.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Allowlist for the Origin header used to build the magic-link redirect.
// SITE_URL is the canonical site domain; ALLOWED_ORIGINS can hold extra
// comma-separated origins (e.g. staging/preview deployments).
const SITE_URL = Deno.env.get("SITE_URL") ?? "";
const ALLOWED_ORIGINS = new Set(
  [SITE_URL, ...(Deno.env.get("ALLOWED_ORIGINS")?.split(",") ?? [])]
    .map((o) => o.trim())
    .filter(Boolean),
);

// Never trust the Origin header blindly for building a redirect URL — an
// attacker-controlled Origin could otherwise send the magic link to a
// look-alike domain. Only use it if it's on our allowlist; fall back to
// the canonical site URL otherwise.
function resolveRedirectOrigin(req: Request): string {
  const origin = req.headers.get("origin");
  if (origin && ALLOWED_ORIGINS.has(origin)) return origin;
  return SITE_URL;
}

const MAX_INVITES_PER_HOUR = 5;

// One plain address: no spaces, quotes, commas or angle brackets (which
// could smuggle a second recipient or a display name), sane lengths.
function isEmailAddress(value: string): boolean {
  if (!value || value.length > 254) return false;
  if (!/^[a-z0-9._%+-]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(value)) return false;
  return !value.includes("..");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing auth" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Verify caller is admin using their JWT.
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userErr } = await userClient.auth.getUser();
    if (userErr || !user) {
      return new Response(JSON.stringify({ error: "Invalid session" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: adminRow } = await userClient
      .from("admin_users").select("id").eq("user_id", user.id).maybeSingle();
    if (!adminRow) {
      return new Response(JSON.stringify({ error: "Not an admin" }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { email } = await req.json().catch(() => ({ email: null }));
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    if (!isEmailAddress(cleanEmail)) {
      return new Response(JSON.stringify({ error: "Invalid email" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Both emails below (invitation and sign-in fallback) go only here.
    if (!isApprovedRecipient(cleanEmail, siteHost(), Deno.env.get("INVITE_ALLOWED_EMAILS") ?? "")) {
      return new Response(JSON.stringify({ error: "That address is not on the approved list for invitations." }), {
        status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const adminClient = createClient(supabaseUrl, serviceKey);

    // Cap how many invitation emails one admin can send, so a signed-in
    // admin session cannot be used to mail a long list of addresses.
    const hourAgo = new Date(Date.now() - 3_600_000).toISOString();
    const { count: recentInvites, error: countErr } = await adminClient
      .from("admin_invites")
      .select("id", { count: "exact", head: true })
      .eq("invited_by", user.id)
      .gte("created_at", hourAgo);
    if (countErr) throw countErr;
    if ((recentInvites ?? 0) >= MAX_INVITES_PER_HOUR) {
      return new Response(JSON.stringify({ error: "Too many invitations in the last hour. Try again later." }), {
        status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const redirectTo = `${resolveRedirectOrigin(req)}/admin`;

    // Upsert invite row.
    const { error: insertErr } = await adminClient
      .from("admin_invites")
      // created_at is restamped so a repeated invite counts toward the hourly cap.
      .upsert({ email: cleanEmail, invited_by: user.id, accepted_at: null, created_at: new Date().toISOString() }, { onConflict: "email" });
    if (insertErr) throw insertErr;

    // Send magic link via Supabase Admin API.
    const { error: linkErr } = await adminClient.auth.admin.inviteUserByEmail(cleanEmail, {
      redirectTo,
    });

    if (linkErr) {
      // If user already exists, send a magic-link sign-in instead.
      const { error: otpErr } = await adminClient.auth.signInWithOtp({
        email: cleanEmail,
        options: { emailRedirectTo: redirectTo },
      });
      if (otpErr) throw otpErr;
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    // Log the real error server-side only; never leak internals to the client.
    console.error("invite-admin error:", e);
    return new Response(JSON.stringify({ error: "Something went wrong. Please try again." }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

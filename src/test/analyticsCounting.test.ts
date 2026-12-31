// @vitest-environment node
/**
 * The owner's counting rules (30 Dec 2026), run against the real database
 * function from the migration, in an in-memory Postgres.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

const root = path.resolve(__dirname, "../..");
const migrationSql = (): string => {
  const dir = path.join(root, "drizzle/migrations");
  const file = readdirSync(dir).find((f) => f.endsWith("_analytics_visits.sql"));
  return readFileSync(file ? path.join(dir, file) : path.join(root, "analytics-visits.sql"), "utf8");
};

// Just enough of the live schema for the migration to apply.
const SCHEMA = `
  CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
  CREATE SCHEMA auth;
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS 'SELECT NULL::uuid';
  CREATE FUNCTION public.is_admin(uuid) RETURNS boolean LANGUAGE sql AS 'SELECT true';
  CREATE FUNCTION public.analytics_is_fleet(text, text, text) RETURNS boolean LANGUAGE sql AS 'SELECT false';
  CREATE TABLE public.unified_analytics_logs (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(), is_bot boolean NOT NULL DEFAULT false,
    entity_name text NOT NULL, path text NOT NULL, category text NOT NULL DEFAULT 'other',
    referrer text, search_engine text, browser text, device text, country text,
    duration_seconds integer, scroll_depth integer, visitor_id text, stitched_email text,
    user_agent text NOT NULL, ip_hash text, source text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
    attribution jsonb, view_id text, engaged boolean NOT NULL DEFAULT false, timezone text, country_source text
  );
  CREATE TABLE public.unified_analytics_logs_archive_20260909 (LIKE public.unified_analytics_logs);
`;

let db: PGlite;
beforeAll(async () => {
  db = new PGlite();
  await db.exec(SCHEMA);
  // view_id is uuid in the live table.
  await db.exec("ALTER TABLE public.unified_analytics_logs ALTER COLUMN view_id TYPE uuid USING view_id::uuid");
  await db.exec(migrationSql());
});
beforeEach(async () => {
  await db.exec("DELETE FROM public.unified_analytics_logs; DELETE FROM public.analytics_daily_salts;");
});

const START = Date.parse("2026-12-30T10:00:00Z");
const HOUR = 3_600_000;

const visit = async (atHours: number, extra: Record<string, unknown> = {}) => {
  const body = { ip: "203.0.113.7", user_agent: "Mozilla/5.0 Safari", path: "/", consent: "none", ...extra };
  const res = await db.query<{ view_id: string; recorded: boolean }>(
    "SELECT * FROM public.analytics_record_view($1::jsonb, $2::timestamptz)",
    [JSON.stringify(body), new Date(START + atHours * HOUR).toISOString()],
  );
  return res.rows[0];
};

type Row = { path: string; visit_id: string; visitor_id: string | null; is_returning: boolean; referrer: string | null; attribution: Record<string, string> | null; consent: string };
const rows = async (): Promise<Row[]> =>
  (await db.query<Row>("SELECT * FROM public.unified_analytics_logs ORDER BY created_at, path")).rows;
const visits = async () => new Set((await rows()).map((r) => r.visit_id)).size;

describe("one visit per person per 24 hours", () => {
  it("counts several pages in 24 hours as one visit, each page read once", async () => {
    const first = await visit(0, { path: "/" });
    await visit(1, { path: "/blog/a/" });
    const again = await visit(2, { path: "/" });
    expect(await visits()).toBe(1);
    expect((await rows()).map((r) => r.path)).toEqual(["/", "/blog/a/"]);
    expect(again.view_id).toBe(first.view_id);
  });

  it("starts a new visit more than 24 hours after the first page", async () => {
    await visit(0);
    await visit(23.9, { path: "/b/" });
    expect(await visits()).toBe(1);
    await visit(24.1);
    expect(await visits()).toBe(2);
  });

  it("keeps the visit together across midnight, when the daily key changes", async () => {
    await visit(13); // 23:00
    await visit(15, { path: "/b/" }); // 01:00 next day
    expect(await visits()).toBe(1);
  });
});

describe("nothing identifying before Accept all", () => {
  it("stores no visitor id, address or browser string without acceptance", async () => {
    await visit(0, { visitor_id: "cookie-1", consent: "necessary" });
    await visit(1, { visitor_id: "cookie-1", consent: "none", path: "/b/" });
    const all = await db.query("SELECT * FROM public.unified_analytics_logs");
    for (const r of all.rows as Array<Record<string, unknown>>) {
      expect(r.visitor_id).toBeNull();
      expect(r.ip_hash).toBeNull();
      expect(r.user_agent).toBe("");
      expect(JSON.stringify(r)).not.toContain("203.0.113.7");
    }
  });

  it("keeps one visit when someone accepts halfway through", async () => {
    await visit(0);
    await visit(0.1, { consent: "accepted", visitor_id: "cookie-1" });
    await visit(0.2, { consent: "accepted", visitor_id: "cookie-1", path: "/b/" });
    expect(await visits()).toBe(1);
    expect((await rows()).map((r) => [r.visitor_id, r.consent])).toEqual([["cookie-1", "accepted"], ["cookie-1", "accepted"]]);
  });
});

describe("returning people", () => {
  const accepted = { consent: "accepted", visitor_id: "cookie-1" };

  it("is an accepted person back more than 24 hours later, even from another network", async () => {
    await visit(0, accepted);
    await visit(2, { ...accepted, path: "/b/" });
    expect((await rows()).some((r) => r.is_returning)).toBe(false);
    await visit(48, { ...accepted, ip: "198.51.100.9" });
    expect((await rows()).filter((r) => r.is_returning)).toHaveLength(1);
  });

  it("is never claimed for someone who did not accept", async () => {
    await visit(0);
    await visit(48);
    expect((await rows()).some((r) => r.is_returning)).toBe(false);
  });
});

describe("where the visit came from", () => {
  it("keeps one source for the whole visit", async () => {
    await visit(0, { referrer: "https://www.linkedin.com/", attribution: { utm_source: "linkedin" } });
    await visit(1, { path: "/b/", referrer: "https://www.google.com/" });
    expect((await rows()).map((r) => r.referrer)).toEqual(["https://www.linkedin.com/", "https://www.linkedin.com/"]);
    expect((await rows())[1].attribution).toEqual({ utm_source: "linkedin" });
  });
});

describe("kept for 14 months at most", () => {
  it("deletes older records and yesterday's keys", async () => {
    await visit(0);
    const later = new Date(START + 24 * 440 * HOUR).toISOString(); // about 14.5 months
    await db.query("SELECT public.analytics_housekeeping($1::timestamptz)", [later]);
    expect(await rows()).toEqual([]);
    expect((await db.query("SELECT * FROM public.analytics_daily_salts")).rows).toEqual([]);
  });
});

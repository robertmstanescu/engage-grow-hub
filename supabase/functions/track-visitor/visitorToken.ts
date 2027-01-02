/**
 * Visitor ids are issued and signed here, never chosen by the caller. The
 * id selects which visit gets updated, so accepting any string would let
 * one caller rewrite another visitor's records.
 */
const encoder = new TextEncoder();
const TOKEN = /^([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\.([0-9a-f]{64})$/;

const keyFor = (secret: string) => crypto.subtle.importKey(
  "raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"],
);
const signingData = (id: string) => encoder.encode(`analytics-visitor:v1:${id}`);

export async function issueVisitorToken(secret: string, id: string = crypto.randomUUID()): Promise<{ id: string; token: string }> {
  const signature = await crypto.subtle.sign("HMAC", await keyFor(secret), signingData(id));
  const hex = Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
  return { id, token: `${id}.${hex}` };
}

/** The visitor id inside a token this server signed, otherwise null. */
export async function readVisitorToken(token: unknown, secret: string): Promise<string | null> {
  const match = typeof token === "string" ? TOKEN.exec(token) : null;
  if (!match) return null;
  const bytes = Uint8Array.from(match[2].match(/.{2}/g) ?? [], (byte) => parseInt(byte, 16));
  const valid = await crypto.subtle.verify("HMAC", await keyFor(secret), bytes, signingData(match[1]));
  return valid ? match[1] : null;
}

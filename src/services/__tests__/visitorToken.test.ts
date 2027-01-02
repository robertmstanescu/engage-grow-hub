/** A caller cannot choose which visitor's records are updated. */
import { describe, expect, it } from "vitest";
import { issueVisitorToken, readVisitorToken } from "../../../supabase/functions/track-visitor/visitorToken";

describe("visitor ids", () => {
  it("accepts only an id this server signed", async () => {
    const { id, token } = await issueVisitorToken("secret");
    expect(await readVisitorToken(token, "secret")).toBe(id);
    const [, signature] = token.split(".");
    expect(await readVisitorToken(id, "secret")).toBeNull();
    expect(await readVisitorToken(`${crypto.randomUUID()}.${signature}`, "secret")).toBeNull();
    expect(await readVisitorToken(token, "another-secret")).toBeNull();
  });
});

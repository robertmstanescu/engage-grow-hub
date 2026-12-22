import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { supabaseForUser } from "../supabase";
import { safeDbError } from "../dbError";

export default defineTool({
  name: "list_blog_posts",
  title: "List blog posts",
  description: "List blog posts with their slug, title, status and publish date. Optionally filter by status.",
  inputSchema: {
    status: z.enum(["draft", "published", "scheduled"]).optional().describe("Filter by post status."),
    limit: z.number().int().min(1).max(100).default(25).describe("Maximum number of posts to return."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ status, limit }, ctx) => {
    if (!ctx.isAuthenticated()) {
      return { content: [{ type: "text", text: "Not authenticated" }], isError: true };
    }
    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("blog_posts")
      .select("id, slug, title, status, category, tags, excerpt, published_at, updated_at")
      .order("updated_at", { ascending: false })
      .limit(limit ?? 25);
    if (status) query = query.eq("status", status);
    const { data, error } = await query;
    if (error) return { content: [{ type: "text", text: safeDbError(error, "list the posts") }], isError: true };
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? [], null, 2) }],
      structuredContent: { posts: data ?? [] },
    };
  },
});

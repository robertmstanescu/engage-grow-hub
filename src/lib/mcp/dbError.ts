/**
 * A database error in words that are safe to hand back to a caller:
 * never the raw message, which names tables, constraints and policies.
 */
export const safeDbError = (error: { code?: string } | null | undefined, action: string): string => {
  const code = error?.code ?? "";
  if (code === "23505") return "That address (slug) is already in use. Choose another one.";
  if (code === "42501" || code === "PGRST301") return "You do not have permission to do that.";
  if (code === "23502" || code === "23514" || code === "22P02") return "Some of the values given are not valid.";
  return `Could not ${action}. Please try again.`;
};

/**
 * Who may be emailed an admin invitation: addresses on the site's own
 * domain, plus the addresses or "@domain" entries in the server setting
 * INVITE_ALLOWED_EMAILS (comma-separated). An admin session cannot widen it.
 */
export function isApprovedRecipient(email: string, siteDomain: string, extra: string): boolean {
  const domain = email.slice(email.lastIndexOf("@") + 1);
  if (domain === siteDomain) return true;
  return extra
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)
    .some((entry) => (entry.startsWith("@") ? entry.slice(1) === domain : entry === email));
}

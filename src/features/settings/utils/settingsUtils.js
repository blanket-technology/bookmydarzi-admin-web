export function formatAuditAction(action) {
  return (action || "")
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function formatAuditDate(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  return (
    d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) +
    " " +
    d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
  );
}

export function filterVisibleGroups(groups, permissions) {
  return groups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => item.module === null || permissions[item.module]),
    }))
    .filter((group) => group.items.length > 0);
}

export function formatAuditRelated(log) {
  return [
    log.order_id && `Order #${log.order_id}`,
    log.tailor_id && `Tailor #${log.tailor_id}`,
    log.user_id && `User #${log.user_id}`,
    log.application_id && `App #${log.application_id}`,
  ]
    .filter(Boolean)
    .join(", ");
}

// AuditLog.Details is a free-form JSON object whose keys vary per action
// (e.g. BROADCAST_INITIATED carries leg/round/radius_km/candidates_in_round/
// notified_tailor_id - see broadcast_service.py's several _audit() call
// sites). Previously the admin UI fetched this field but never rendered
// it anywhere, so every entry of a given action looked identical with no
// way to tell e.g. one broadcast round from another. Renders as a plain
// "key: value, key: value" summary rather than hardcoding per-action field
// names, since the key set differs by action and new actions/fields
// shouldn't need a frontend change to show up.
export function formatAuditDetails(details) {
  if (!details || typeof details !== "object") return "";
  return Object.entries(details)
    .map(([key, value]) => `${key.replace(/_/g, " ")}: ${value}`)
    .join(" · ");
}

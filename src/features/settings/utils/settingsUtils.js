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

// Human-readable labels for the raw backend keys/values that show up in
// AuditLog.Details - previously shown verbatim ("leg: pickup", "reason:
// no_eligible_employee_after_all_rounds"), which is backend jargon an
// admin has no reason to know. "leg" specifically means which delivery/
// pickup/return trip an order's broadcast was for - "Trip" reads as
// plain English instead. Mirrors bmdadmin's identical audit-log fix
// (same backend source, same raw strings).
const DETAIL_KEY_LABELS = {
  leg: "Trip",
  reason: "Reason",
  employee_id: "Delivery staff",
  tailor_id: "Tailor",
  customer_id: "Customer",
  is_reassign: "Reassignment",
  cancelled_from_stage: "Order stage when cancelled",
};

const DETAIL_VALUE_LABELS = {
  // leg values
  pickup: "Pickup from customer",
  delivery: "Delivery to customer",
  return: "Return to customer",
  repair_pickup: "Repair pickup",
  repair_delivery: "Repair delivery",
  tailor: "Tailor assignment",
  // reason values
  no_eligible_employee_after_all_rounds: "No delivery staff accepted",
  no_eligible_tailor_after_all_rounds: "No tailor accepted",
  cancelled_with_custody: "Cancelled while item was with us",
  deadline_reminder: "Delivery deadline reminder",
  order_overdue_escalation: "Order overdue",
  issue_reported: "Issue reported",
};

function formatDetailValue(value) {
  if (typeof value === "string" && value in DETAIL_VALUE_LABELS) return DETAIL_VALUE_LABELS[value];
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (typeof value === "object" && value !== null) return JSON.stringify(value);
  return String(value);
}

// AuditLog.Details is a free-form JSON object whose keys vary per action
// (e.g. BROADCAST_INITIATED carries leg/round/radius_km/candidates_in_round/
// notified_tailor_id - see broadcast_service.py's several _audit() call
// sites). Previously the admin UI fetched this field but never rendered
// it anywhere, so every entry of a given action looked identical with no
// way to tell e.g. one broadcast round from another. Renders as a plain
// "key: value, key: value" summary rather than hardcoding per-action field
// names, since the key set differs by action and new actions/fields
// shouldn't need a frontend change to show up - an unrecognized key/value
// falls back to its raw string instead of being hidden.
export function formatAuditDetails(details) {
  if (!details || typeof details !== "object") return "";
  return Object.entries(details)
    .map(([key, value]) => `${DETAIL_KEY_LABELS[key] ?? key.replace(/_/g, " ")}: ${formatDetailValue(value)}`)
    .join(" · ");
}

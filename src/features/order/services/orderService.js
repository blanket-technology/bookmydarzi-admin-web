import api from "../../../services/api.js";
import { getStoredUser } from "../../../store/authStore.jsx";
import { ROLES } from "../../../constants/permissions.js";
import { ORDERS_CACHE_KEY } from "../constants/orderConstants.js";
import { triggerCsvDownload } from "../../../utils/csvDownload.js";

export async function getOrdersList({ endpoint, params }) {
  const response = await api.get(endpoint, { params });
  return response.data || {};
}

export async function cancelOrder(orderId, reason, waivePenalty = false) {
  const response = await api.patch(`/admin/orders/${orderId}/cancel`, { reason, waive_penalty: waivePenalty });
  return response.data;
}

// Same penalty-aware preview the customer apps show before confirming,
// bypassing the contact-support stage gate (admin may cancel any
// non-terminal order) - see cancellation_service.get_cancellation_preview's
// is_admin/waive_penalty params.
export async function getAdminCancellationPreview(orderId, waivePenalty = false) {
  const response = await api.get(`/admin/orders/${orderId}/cancellation-preview`, {
    params: { waive_penalty: waivePenalty },
  });
  return response.data;
}

export async function getOrderById(orderId) {
  const response = await api.get(`/orders/${orderId}`);
  return response.data;
}

// Existing cancellation record for this order (customer-initiated request
// still pending/approved/rejected/refunded), or null if none - lets the
// order-detail page warn before an admin uses the separate unified Cancel
// Order action, which would otherwise create a second, conflicting
// cancellation with no visibility into one already in the review queue.
export async function getOrderCancellationRecord(orderId) {
  const response = await api.get(`/admin/orders/${orderId}/cancellation`);
  return response.data;
}

// Per-item cancel (cancel one line item within a multi-item order,
// without cancelling the whole order) - mirrors the whole-order functions
// above, scoped to an OrderItem instead. See
// app/services/cancellation/item_cancellation_service.py.
export async function getAdminItemCancellationPreview(orderId, itemId) {
  const response = await api.get(`/admin/orders/${orderId}/items/${itemId}/cancellation-preview`);
  return response.data;
}

export async function cancelOrderItem(orderId, itemId, reason) {
  const response = await api.post(`/admin/orders/${orderId}/items/${itemId}/cancel`, { reason });
  return response.data;
}

export async function getTailorsForFilter(role) {
  const endpoint = role === ROLES.EMPLOYEE ? "/employee/tailors" : "/admin/tailors";
  const response = await api.get(endpoint);
  return response.data || [];
}

export async function assignTailor(orderId, tailorId) {
  const response = await api.patch(`/admin/orders/${orderId}/assign-tailor`, {
    tailor_id: Number(tailorId),
  });
  return response.data;
}

export async function updateOrderNotes(orderId, payload) {
  const response = await api.patch(`/admin/orders/${orderId}/notes`, payload);
  return response.data;
}

export async function getOrderPhotos(orderId) {
  const response = await api.get(`/orders/${orderId}/photos`);
  return response.data || [];
}

export async function uploadOrderPhoto(orderId, formData) {
  const response = await api.post(`/orders/${orderId}/photos`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return response.data;
}

export async function getOrderTracking(orderId) {
  const response = await api.get(`/orders/${orderId}/tracking`);
  return response.data;
}

export async function getBroadcastStatus(orderId) {
  const response = await api.get(`/tailor/orders/${orderId}/broadcast/status`);
  return response.data;
}

export async function downloadOrderInvoice(orderId) {
  const response = await api.get(`/orders/${orderId}/invoice`, { responseType: "blob" });
  return response.data;
}

/** Row-level CSV export (GET /admin/orders/export) - reuses whatever
 * filters the caller currently has active (status/payment_status/
 * tailor_id/date range), same filter contract as the paginated list. */
export async function exportOrdersCsv(params) {
  const response = await api.get("/admin/orders/export", {
    params,
    responseType: "blob",
  });
  triggerCsvDownload(response, `bmd_orders_${new Date().toISOString().slice(0, 10)}.csv`);
}

export async function refreshOrderFromList(order) {
  const response = await api.get("/admin/orders", {
    params: { search: order.OrderCode || order.Id },
  });
  const list = response.data.orders || [];
  return list.find((o) => o.Id === order.Id) || null;
}

export function resolveOrdersEndpoint() {
  const role = (getStoredUser()?.Role || "").toLowerCase();
  if (role === ROLES.TAILOR) return "/orders/my-orders";
  // Bug fix: employee ("Bridge") accounts were always sent to /admin/orders,
  // which returns every order platform-wide with no caller-side scoping -
  // /admin/orders' employee_id filter is optional and this page never
  // passed it, so a Bridge/employee login saw every customer's order
  // (and, via the same unscoped pattern on the Payments page, every
  // customer's payment detail) rather than just their own assigned queue.
  // GET /employee/orders already has the correct scoping built in
  // server-side (employee_order_service.list_employee_orders ->
  // employee_visible_orders_query) - same pattern as the tailor branch
  // above, just for the employee role.
  if (role === ROLES.EMPLOYEE) return "/employee/orders";
  return "/admin/orders";
}

export function isTailorRole() {
  return (getStoredUser()?.Role || "").toLowerCase() === ROLES.TAILOR;
}

// Bridge/delivery staff - full order-management capability except
// cancellation, which is Admin/Superadmin only (see orderActions.js's
// cancel_order action and the backend's dedicated
// _require_admin_cancel_order dependency).
export function isEmployeeRole() {
  return (getStoredUser()?.Role || "").toLowerCase() === ROLES.EMPLOYEE;
}

export function cacheOrders(data) {
  try {
    sessionStorage.setItem(ORDERS_CACHE_KEY, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

export function readCachedOrders() {
  try {
    const cached = sessionStorage.getItem(ORDERS_CACHE_KEY);
    return cached ? JSON.parse(cached) : null;
  } catch {
    return null;
  }
}

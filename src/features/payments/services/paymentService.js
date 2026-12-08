import api from "../../../services/api.js";
import { triggerCsvDownload } from "../../../utils/csvDownload.js";
import { getStoredUser } from "../../../store/authStore.jsx";
import { ROLES } from "../../../constants/permissions.js";

export async function getOrders(params) {
  // Bug fix: this always called /admin/orders, which returns every order
  // platform-wide with no caller-side scoping - its employee_id filter is
  // optional and was never passed here, so an employee ("Bridge") account
  // saw every customer's payment detail instead of just their own assigned
  // orders, despite PAYMENT_SCOPE.employee being documented as "assigned"
  // in constants/permissions.js. /employee/orders already has correct
  // scoping built in server-side; its response has no total_amount/
  // payment_status_counts (those are /admin/orders-only fleet-wide
  // aggregates with no meaning for one employee's own small order set),
  // so the caller must not assume they're present.
  const role = (getStoredUser()?.Role || "").toLowerCase();
  const endpoint = role === ROLES.EMPLOYEE ? "/employee/orders" : "/admin/orders";
  const response = await api.get(endpoint, { params });
  return response.data;
}

export async function getPaymentByOrderId(orderId) {
  const response = await api.get(`/payments/order/${orderId}`);
  return response.data;
}

export async function getRefunds(paymentId) {
  const response = await api.get(`/payments/${paymentId}/refund`);
  return Array.isArray(response.data) ? response.data : [];
}

export async function issueRefund(paymentId, payload) {
  const response = await api.post(`/payments/${paymentId}/refund`, payload);
  return response.data;
}

/** Fallback for a refund the Razorpay gateway could not process - does NOT
 * send money anywhere. The admin has already paid the customer manually
 * (UPI/bank transfer via their own banking, outside this app - no
 * payout-provider integration is configured here) and this just records
 * the reference they paid against. Only valid on a refund currently
 * "failed" (backend-enforced; see refund_service.mark_refund_manual). */
export async function markRefundManual(paymentId, refundId, payload) {
  const response = await api.post(`/payments/${paymentId}/refund/${refundId}/manual`, payload);
  return response.data;
}

export async function overridePaymentStatus(paymentId, payload) {
  const response = await api.patch(`/payments/${paymentId}/status`, payload);
  return response.data;
}

export async function syncPayment(paymentId) {
  const response = await api.post("/payments/sync", { payment_id: paymentId });
  return response.data;
}

/** Row-level CSV export of raw Payment rows (GET /admin/payments/export) -
 * distinct from this page's own order-derived payment_status filter
 * (advance_pending/fully_paid/...), since the export is against
 * Payment.Status (the gateway transaction status: initiated/success/
 * failed/refunded), a different value domain - kept unfiltered by design
 * rather than mistranslating one into the other. */
export async function exportPaymentsCsv() {
  const response = await api.get("/admin/payments/export", { responseType: "blob" });
  triggerCsvDownload(response, `bmd_payments_${new Date().toISOString().slice(0, 10)}.csv`);
}

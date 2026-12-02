import api from "../../../services/api.js";
import {
  DASHBOARD_ENDPOINTS,
  EMPLOYEE_ORDERS_LIMIT,
  RECENT_ORDERS_LIMIT,
  TAILOR_ORDERS_LIMIT,
} from "../constants/dashboardConstants.js";

export async function fetchDashboardData() {
  const response = await api.get(DASHBOARD_ENDPOINTS.DASHBOARD);
  return response.data;
}

export async function fetchRecentOrders(limit = RECENT_ORDERS_LIMIT) {
  // Bug fix: without sort=created_at this defaulted to the backend's
  // most-recently-CHANGED ordering (right for the main Orders page's ops
  // worklist, wrong here) - an old order touched by an unrelated status
  // change/cancellation floated above a genuinely newer one, which showed
  // up as orders rendering out of date sequence on this "Recent Orders"
  // widget (e.g. September/November interleaved instead of strictly
  // newest-placed-first).
  const response = await api.get(DASHBOARD_ENDPOINTS.ADMIN_ORDERS, {
    params: { page: 1, limit, sort: "created_at" },
  });
  return response.data?.orders ?? [];
}

export async function fetchEmployeeOrders(limit = EMPLOYEE_ORDERS_LIMIT) {
  const response = await api.get(DASHBOARD_ENDPOINTS.ADMIN_ORDERS, {
    params: { page: 1, limit },
  });
  return response.data?.orders ?? [];
}

export async function fetchTailorOrders(limit = TAILOR_ORDERS_LIMIT) {
  const response = await api.get(DASHBOARD_ENDPOINTS.TAILOR_ORDERS, {
    params: { page: 1, limit },
  });
  return response.data?.orders ?? [];
}

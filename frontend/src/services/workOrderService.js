const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000"
).replace(/\/+$/, "");

async function request(endpoint, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = { ...options.headers };

  if (options.body && !isFormData) {
    headers["Content-Type"] = "application/json";
  }

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      credentials: "include",
      headers,
    });
  } catch {
    throw new Error(
      "Unable to connect to Flask server. Please start the backend."
    );
  }

  let result;

  try {
    result = await response.json();
  } catch {
    result = {};
  }

  if (!response.ok || result.success === false) {
    throw new Error(
      result.message || result.error || `Request failed (${response.status})`
    );
  }

  return result;
}

export const getWorkOrders = () =>
  request("/api/work-orders");

export const getWorkOrderProducts = () =>
  request("/api/work-orders/products");

export const getWorkOrderDetails = (workOrder) =>
  request(`/api/work-orders/${encodeURIComponent(workOrder)}`);

export const createWorkOrder = (formData) =>
  request("/api/work-orders", {
    method: "POST",
    body: formData,
  });

export const updateWorkOrder = (workOrder, formData) =>
  request(`/api/work-orders/${encodeURIComponent(workOrder)}`, {
    method: "PUT",
    body: formData,
  });

export const deleteWorkOrder = (workOrder) =>
  request(`/api/work-orders/${encodeURIComponent(workOrder)}`, {
    method: "DELETE",
  });

export const getWorkOrderSpecifications = (workOrder) =>
  request(
    `/api/work-orders/${encodeURIComponent(workOrder)}/specifications`
  );
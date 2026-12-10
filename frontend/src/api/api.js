
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000"
).replace(/\/+$/, "");

export async function apiRequest(endpoint, options = {}) {
  let response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        ...(options.body instanceof FormData
          ? {}
          : options.body
            ? { "Content-Type": "application/json" }
            : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error("Unable to connect to Flask backend.");
  }

  if (response.status === 204) return null;

  let result;
  try {
    result = await response.json();
  } catch {
    result = {};
  }

  if (!response.ok || result.success === false) {
    throw new Error(
      result.message || result.error || `API Error: ${response.status}`
    );
  }

  return result.data ?? result;
}

export const api = {
  health: () => apiRequest("/api/health"),

  // Machine Management
  machines: () => apiRequest("/api/machines"),

  addMachine: (data) =>
    apiRequest("/api/machines", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateMachine: (id, data) =>
    apiRequest(`/api/machines/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deleteMachine: (id) =>
    apiRequest(`/api/machines/${id}`, {
      method: "DELETE",
    }),

  // Shift Management
  shifts: () => apiRequest("/api/shifts"),

  addShift: (data) =>
    apiRequest("/api/shifts", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateShift: (id, data) =>
    apiRequest(`/api/shifts/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deleteShift: (id) =>
    apiRequest(`/api/shifts/${id}`, {
      method: "DELETE",
    }),

  // Employees
  employees: (role) =>
    apiRequest(`/api/employees?role=${encodeURIComponent(role)}`),

  // Shift Assignments
  assignments: (role) =>
    apiRequest(`/api/shift-assignments?role=${encodeURIComponent(role)}`),

  addAssignment: (data) =>
    apiRequest("/api/shift-assignments", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  deleteAssignment: (id) =>
    apiRequest(`/api/shift-assignments/${id}`, {
      method: "DELETE",
    }),
};

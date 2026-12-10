
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000"
).replace(/\/+$/, "");

async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}/api/scheduling${endpoint}`;

  const headers = {
    Accept: "application/json",
    ...options.headers,
  };

  if (options.body) {
    headers["Content-Type"] = "application/json";
  }

  let response;

  try {
    response = await fetch(url, {
      ...options,
      headers,
    });
  } catch (error) {
    throw new Error(
      `Cannot connect to Flask backend: ${url}. Check backend server and CORS configuration.`
    );
  }

  let result;

  try {
    result = await response.json();
  } catch {
    throw new Error(
      `Invalid response from server. HTTP ${response.status}`
    );
  }

  if (!response.ok || result.success === false) {
    throw new Error(
      result.message ||
      result.error ||
      `Request failed: HTTP ${response.status}`
    );
  }

  return result.data ?? result;
}

function getArray(result) {
  if (Array.isArray(result)) return result;
  return [];
}

export const schedulingService = {
  // GET AVAILABLE WORK ORDERS
  getWorkOrders: async () => {
    const result = await request("/work-orders");
    return getArray(result);
  },

  // GET WORK ORDER DETAILS
  getWorkOrderDetails: async (workOrder) => {
    return request(
      `/work-orders/${encodeURIComponent(workOrder)}`
    );
  },

  // GET SHIFTS
  getShifts: async () => {
    const result = await request("/shifts");
    return getArray(result);
  },

  // GET NEXT UNSCHEDULED BATCH
  getNextBatch: async (workOrder) => {
    return request(
      `/work-orders/${encodeURIComponent(workOrder)}/next-batch`
    );
  },

  // GET PREVIOUS END TIME
  getPreviousEndTime: async () => {
    const result = await request("/previous-end-time");

    if (!result) return "";

    if (typeof result === "string") {
      return result;
    }

    return (
      result.previous_end_time ||
      result.end_time ||
      result.previous_end ||
      ""
    );
  },

  // GET MACHINES AND OPERATORS
  getMachines: async (batchId, shiftName, startTime) => {
    const params = new URLSearchParams({
      shift_name: shiftName,
      start_time: startTime,
    });

    const result = await request(
      `/batches/${encodeURIComponent(batchId)}/machines?${params.toString()}`
    );

    return getArray(result);
  },

  // CREATE SCHEDULE
  createSchedule: async (data) => {
    return request("/schedule", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  // DISPLAY SCHEDULED WORK ORDERS
  getScheduledWorkOrders: async (workOrder = "") => {
    const params = new URLSearchParams();

    if (workOrder) {
      params.append("work_order", workOrder);
    }

    return request(`/scheduled?${params.toString()}`);
  },

  // GET SCHEDULED WORK ORDER IDS
  getScheduledWorkOrderIds: async () => {
    const result = await request("/scheduled/work-orders");
    return getArray(result);
  },

  // GET SCHEDULED SPECIFICATION
  getScheduledSpecification: async (batchId, machineName) => {
    return request(
      `/scheduled/${encodeURIComponent(batchId)}/${encodeURIComponent(
        machineName
      )}`
    );
  },
};

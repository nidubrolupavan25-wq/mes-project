const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";

function buildHeaders(extra = {}) {
  return {
    "Content-Type": "application/json",
    ...extra,
  };
}

async function parseResponse(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      data.detail || data.message || `Request failed (${res.status})`
    );
  }
  return data;
}

export async function fetchWorkOrders() {
  const res = await fetch(`${API_BASE}/api/execution/work-orders`);
  return parseResponse(res);
}

export async function fetchAutoPreview(workOrder) {
  const params = new URLSearchParams({ work_order: workOrder });
  const res = await fetch(
    `${API_BASE}/api/execution/auto/preview?${params.toString()}`
  );
  return parseResponse(res);
}

export async function triggerAutoExecute(workOrder) {
  const res = await fetch(`${API_BASE}/api/execution/auto/execute`, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify({ work_order: workOrder }),
  });
  return parseResponse(res);
}

export async function fetchManualBatches(workOrder) {
  const params = new URLSearchParams({ work_order: workOrder });
  const res = await fetch(
    `${API_BASE}/api/execution/manual/batches?${params.toString()}`
  );
  return parseResponse(res);
}

export async function fetchManualNextMachine(workOrder, batchId) {
  const params = new URLSearchParams({
    work_order: workOrder,
    batch_id: batchId,
  });
  const res = await fetch(
    `${API_BASE}/api/execution/manual/next-machine?${params.toString()}`
  );
  return parseResponse(res);
}

export const fetchNextMachine = fetchManualNextMachine;

export async function startManualMachine(payload) {
  const res = await fetch(`${API_BASE}/api/execution/manual/start`, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}

export async function stopManualMachine(payload) {
  const res = await fetch(`${API_BASE}/api/execution/manual/stop`, {
    method: "POST",
    headers: buildHeaders(),
    body: JSON.stringify(payload),
  });
  return parseResponse(res);
}
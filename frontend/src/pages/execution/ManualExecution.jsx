import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";
import {
  fetchManualBatches,
  fetchNextMachine,
  startManualMachine,
  stopManualMachine,
} from "../../services/executionApi";

export default function ManualExecution({
  workOrder: propWorkOrder,
  onBackToWorkOrders,
}) {
  const navigate = useNavigate();
  const queryWorkOrder =
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("work_order")
      : "";
  const workOrder = (propWorkOrder || queryWorkOrder || "").trim();

  const [batches, setBatches] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState("");
  const [machineInfo, setMachineInfo] = useState(null);
  const [loadingBatches, setLoadingBatches] = useState(true);
  const [loadingMachine, setLoadingMachine] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [statusBanner, setStatusBanner] = useState("");

  const loadBatches = useCallback(async () => {
    if (!workOrder) {
      setLoadingBatches(false);
      return;
    }
    try {
      setLoadingBatches(true);
      setError("");
      const data = await fetchManualBatches(workOrder);
      const list = data.batches || [];
      setBatches(list);
      if (selectedBatch && !list.includes(selectedBatch)) {
        setSelectedBatch("");
        setMachineInfo(null);
      }
    } catch (err) {
      setError(err.message || "Failed to load batches");
    } finally {
      setLoadingBatches(false);
    }
  }, [workOrder, selectedBatch]);

  const loadMachine = useCallback(
    async (batchId) => {
      if (!workOrder || !batchId) {
        setMachineInfo(null);
        return;
      }
      try {
        setLoadingMachine(true);
        setError("");
        const data = await fetchNextMachine(workOrder, batchId);
        setMachineInfo(data);
      } catch (err) {
        setError(err.message || "Failed to load machine info");
      } finally {
        setLoadingMachine(false);
      }
    },
    [workOrder]
  );

  useEffect(() => {
    loadBatches();
  }, [loadBatches]);

  useEffect(() => {
    if (selectedBatch) {
      loadMachine(selectedBatch);
    }
  }, [selectedBatch, loadMachine]);

  async function handleStart(e) {
    e.preventDefault();
    if (!machineInfo?.machine_name) return;
    try {
      setSubmitting(true);
      setError("");
      setStatusBanner("");
      const res = await startManualMachine({
        work_order: workOrder,
        batch_id: selectedBatch,
        machine_name: machineInfo.machine_name,
        operator: machineInfo.operator,
        timer: machineInfo.timer,
      });
      setStatusBanner(res.message || "Machine started");
      await loadMachine(selectedBatch);
    } catch (err) {
      setError(err.message || "Failed to start machine");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStop(e) {
    e.preventDefault();
    if (!machineInfo?.machine_name) return;
    try {
      setSubmitting(true);
      setError("");
      setStatusBanner("");
      const res = await stopManualMachine({
        work_order: workOrder,
        batch_id: selectedBatch,
        machine_name: machineInfo.machine_name,
        operator: machineInfo.operator,
        timer: machineInfo.timer,
      });
      setStatusBanner(res.message || "Machine stopped");
      if (res.batch_completed) {
        setSelectedBatch("");
        setMachineInfo(null);
        await loadBatches();
      } else {
        await loadMachine(selectedBatch);
      }
    } catch (err) {
      setError(err.message || "Failed to stop machine");
    } finally {
      setSubmitting(false);
    }
  }

  const handleBackClick = () => {
    if (typeof onBackToWorkOrders === "function") {
      onBackToWorkOrders();
    } else {
      navigate("/execution");
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100%",
        backgroundColor: "#e9ecef",
        boxSizing: "border-box",
        paddingBottom: 32,
      }}
    >
      <Navbar />
      <div
        style={{
          maxWidth: 800,
          margin: "24px auto",
          padding: 20,
          background: "#fff",
          border: "1px solid #ccc",
          borderRadius: 6,
          boxSizing: "border-box",
        }}
      >
        <h2 style={{ color: "#3498db", textAlign: "center", marginTop: 0 }}>
          Manual Execution
        </h2>

        {error && <p style={{ color: "#c0392b" }}>{error}</p>}
        {statusBanner && (
          <div
            style={{
              padding: 10,
              background: "#eafaf1",
              border: "1px solid #2ecc71",
              borderRadius: 5,
              marginBottom: 14,
            }}
          >
            {statusBanner}
          </div>
        )}

        {!workOrder ? (
          <div
            style={{
              padding: 12,
              background: "#fcf3cf",
              border: "1px solid #f1c40f",
              borderRadius: 5,
              marginBottom: 14,
            }}
          >
            No Work Order selected. Please select a Work Order first.
          </div>
        ) : !selectedBatch ? (
          <>
            <h3 style={{ marginTop: 0 }}>
              Select Batch for Manual Execution ({workOrder})
            </h3>
            {loadingBatches ? (
              <p>Loading batches...</p>
            ) : batches.length > 0 ? (
              <div style={{ marginBottom: 16 }}>
                <label
                  htmlFor="manual_batch_select"
                  style={{
                    display: "block",
                    fontWeight: "bold",
                    marginBottom: 8,
                  }}
                >
                  Select Batch:
                </label>
                <select
                  id="manual_batch_select"
                  value={selectedBatch}
                  onChange={(e) => setSelectedBatch(e.target.value)}
                  style={{
                    width: "100%",
                    padding: 10,
                    fontSize: 16,
                    borderRadius: 5,
                    border: "1px solid #ccc",
                  }}
                >
                  <option value="">-- Select Batch --</option>
                  {batches.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div
                style={{
                  padding: 12,
                  background: "#fcf3cf",
                  border: "1px solid #f1c40f",
                  borderRadius: 5,
                }}
              >
                No available batches for manual execution.
              </div>
            )}
          </>
        ) : (
          <>
            {loadingMachine ? (
              <p>Loading machine details...</p>
            ) : machineInfo?.can_execute ? (
              <form>
                <div style={{ marginBottom: 12 }}>
                  <label style={{ display: "block", fontWeight: "bold" }}>
                    Work Order:
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={workOrder}
                    style={{
                      width: "100%",
                      padding: 8,
                      background: "#f8f9fa",
                      border: "1px solid #ccc",
                      borderRadius: 4,
                    }}
                  />
                </div>

                <div style={{ marginBottom: 12 }}>
                  <label style={{ display: "block", fontWeight: "bold" }}>
                    Batch ID:
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={selectedBatch}
                    style={{
                      width: "100%",
                      padding: 8,
                      background: "#f8f9fa",
                      border: "1px solid #ccc",
                      borderRadius: 4,
                    }}
                  />
                </div>

                <div style={{ marginBottom: 12 }}>
                  <label style={{ display: "block", fontWeight: "bold" }}>
                    Machine Name:
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={machineInfo.machine_name || ""}
                    style={{
                      width: "100%",
                      padding: 8,
                      background: "#f8f9fa",
                      border: "1px solid #ccc",
                      borderRadius: 4,
                    }}
                  />
                </div>

                <div style={{ marginBottom: 12 }}>
                  <label style={{ display: "block", fontWeight: "bold" }}>
                    Scheduled / Actual Start Time:
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={machineInfo.start_time || ""}
                    style={{
                      width: "100%",
                      padding: 8,
                      background: "#f8f9fa",
                      border: "1px solid #ccc",
                      borderRadius: 4,
                    }}
                  />
                </div>

                <div style={{ marginBottom: 12 }}>
                  <label style={{ display: "block", fontWeight: "bold" }}>
                    Scheduled End Time:
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={machineInfo.end_time || ""}
                    style={{
                      width: "100%",
                      padding: 8,
                      background: "#f8f9fa",
                      border: "1px solid #ccc",
                      borderRadius: 4,
                    }}
                  />
                </div>

                <div style={{ marginBottom: 12 }}>
                  <label style={{ display: "block", fontWeight: "bold" }}>
                    Operator:
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={machineInfo.operator || ""}
                    style={{
                      width: "100%",
                      padding: 8,
                      background: "#f8f9fa",
                      border: "1px solid #ccc",
                      borderRadius: 4,
                    }}
                  />
                </div>

                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: "block", fontWeight: "bold" }}>
                    Timer:
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={machineInfo.timer ?? ""}
                    style={{
                      width: "100%",
                      padding: 8,
                      background: "#f8f9fa",
                      border: "1px solid #ccc",
                      borderRadius: 4,
                    }}
                  />
                </div>

                {!machineInfo.is_running ? (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleStart}
                    style={{
                      width: "100%",
                      padding: 10,
                      fontSize: 16,
                      background: "#28a745",
                      color: "#fff",
                      border: "none",
                      borderRadius: 5,
                      cursor: "pointer",
                    }}
                  >
                    {submitting ? "Starting..." : "Start"}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleStop}
                    style={{
                      width: "100%",
                      padding: 10,
                      fontSize: 16,
                      background: "#dc3545",
                      color: "#fff",
                      border: "none",
                      borderRadius: 5,
                      cursor: "pointer",
                    }}
                  >
                    {submitting ? "Stopping..." : "Stop"}
                  </button>
                )}
              </form>
            ) : (
              <div
                style={{
                  padding: 12,
                  background: "#fcf3cf",
                  border: "1px solid #f1c40f",
                  borderRadius: 5,
                }}
              >
                No machines left for execution in this batch, or the batch is
                fully executed.
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setSelectedBatch("");
                setMachineInfo(null);
              }}
              style={{
                width: "100%",
                padding: 10,
                fontSize: 15,
                background: "#6c757d",
                color: "#fff",
                border: "none",
                borderRadius: 5,
                cursor: "pointer",
                marginTop: 12,
              }}
            >
              Back to Batch Selection
            </button>
          </>
        )}

        <button
          type="button"
          onClick={handleBackClick}
          style={{
            width: "100%",
            padding: 10,
            fontSize: 15,
            background: "#34495e",
            color: "#fff",
            border: "none",
            borderRadius: 5,
            cursor: "pointer",
            marginTop: 12,
          }}
        >
          Back to Work Orders
        </button>
      </div>
    </div>
  );
}
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";
import {
  fetchAutoPreview,
  triggerAutoExecute,
} from "../../services/executionApi";

export default function AutomaticExecution({ workOrder: propWorkOrder, onBack }) {
  const navigate = useNavigate();
  const queryWorkOrder =
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search).get("work_order")
      : "";
  const workOrder = (propWorkOrder || queryWorkOrder || "").trim();

  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [executing, setExecuting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const loadPreview = useCallback(async () => {
    if (!workOrder) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      setError("");
      const data = await fetchAutoPreview(workOrder);
      setPreview(data);
    } catch (err) {
      setError(err?.message || "Failed to fetch");
    } finally {
      setLoading(false);
    }
  }, [workOrder]);

  useEffect(() => {
    loadPreview();
  }, [loadPreview]);

  async function handleExecute(e) {
    e.preventDefault();
    try {
      setExecuting(true);
      setError("");
      setSuccessMsg("");
      const res = await triggerAutoExecute(workOrder);
      setSuccessMsg(
        `${res.message} (Generated Serials: ${res.generated_serials})`
      );
      await loadPreview();
    } catch (err) {
      setError(err?.message || "Failed to fetch");
    } finally {
      setExecuting(false);
    }
  }

  const handleBackClick = () => {
    if (typeof onBack === "function") {
      onBack();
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
          maxWidth: 600,
          margin: "24px auto",
          padding: 20,
          background: "#fff",
          border: "1px solid #ccc",
          borderRadius: 6,
          boxSizing: "border-box",
        }}
      >
        <h2 style={{ color: "#3498db", textAlign: "center", marginTop: 0 }}>
          Automatic Execution
        </h2>

        <p>
          <strong>Work Order:</strong> {workOrder || "-"}
        </p>

        {loading && <p>Loading execution details...</p>}
        {error && <p style={{ color: "#c0392b" }}>{error}</p>}
        {successMsg && (
          <div
            style={{
              padding: 10,
              background: "#eafaf1",
              border: "1px solid #2ecc71",
              borderRadius: 5,
              marginBottom: 14,
            }}
          >
            {successMsg}
          </div>
        )}

        {!loading && !workOrder && (
          <p style={{ color: "#c0392b" }}>
            No Work Order selected. Please select a Work Order first.
          </p>
        )}

        {!loading && workOrder && preview && (
          <>
            {preview.manual_in_progress ? (
              <div
                style={{
                  padding: 12,
                  background: "#fcf3cf",
                  border: "1px solid #f1c40f",
                  borderRadius: 5,
                }}
              >
                {preview.reason}
              </div>
            ) : preview.has_batches && preview.can_execute ? (
              <>
                <div style={{ marginBottom: 16 }}>
                  <strong>Batches:</strong>
                  {preview.batches.map((b, idx) => (
                    <div
                      key={`${b.batch_id}-${b.machine_name}-${idx}`}
                      style={{
                        background: "#e9ecef",
                        padding: 10,
                        borderRadius: 5,
                        marginTop: 8,
                        borderLeft: "4px solid #3498db",
                      }}
                    >
                      <div>
                        <strong>Batch ID:</strong> {b.batch_id}
                      </div>
                      <div>
                        <strong>Machine Name:</strong> {b.machine_name}
                      </div>
                      <div>
                        <strong>Start Time:</strong> {b.start_time || "-"}
                      </div>
                      <div>
                        <strong>End Time:</strong> {b.end_time || "-"}
                      </div>
                      <div>
                        <strong>Operator:</strong> {b.operator || "-"}
                      </div>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleExecute}>
                  <button
                    type="submit"
                    disabled={executing}
                    style={{
                      width: "100%",
                      padding: 10,
                      fontSize: 16,
                      background: "#3498db",
                      color: "#fff",
                      border: "none",
                      borderRadius: 5,
                      cursor: "pointer",
                    }}
                  >
                    {executing ? "Executing..." : "Automatic Execute"}
                  </button>
                </form>
              </>
            ) : (
              <p>
                {preview.reason ||
                  "No valid batches found or start time is in the past."}
              </p>
            )}
          </>
        )}

        <button
          type="button"
          onClick={handleBackClick}
          style={{
            width: "100%",
            padding: 10,
            fontSize: 15,
            background: "#6c757d",
            color: "#fff",
            border: "none",
            borderRadius: 5,
            cursor: "pointer",
            marginTop: 14,
          }}
        >
          Back to Work Orders
        </button>
      </div>
    </div>
  );
}
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";

const API_BASE = "http://localhost:8000/api/tracking";

export default function ExecutedWorkOrderPage({ onNavigate }) {
  const navigate = useNavigate();
  const [workOrders, setWorkOrders] = useState([]);
  const [items, setItems] = useState([]);
  const [selectedWorkOrder, setSelectedWorkOrder] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let active = true;

    async function loadExecuted() {
      setLoading(true);
      setErrorMsg("");
      try {
        const res = await fetch(`${API_BASE}/executed-work-orders`);
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setErrorMsg(data.detail || "Unable to load executed work orders.");
          return;
        }
        setWorkOrders(Array.isArray(data.work_orders) ? data.work_orders : []);
        setItems(Array.isArray(data.items) ? data.items : []);
      } catch (_) {
        if (!active) return;
        setErrorMsg("Unable to fetch executed work orders right now.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadExecuted();
    return () => {
      active = false;
    };
  }, []);

  const filteredItems = useMemo(() => {
    if (!selectedWorkOrder) return items;
    return items.filter((row) => row.work_order === selectedWorkOrder);
  }, [items, selectedWorkOrder]);

  function handleBackClick() {
    if (typeof onNavigate === "function") {
      onNavigate("tracker_home");
    } else {
      navigate("/tracking");
    }
  }

  return (
    <>
      <Navbar />
      <div style={{ backgroundColor: "#e9ecef", color: "#212529", minHeight: "100vh" }}>
        <div
          className="container"
          style={{
            maxWidth: "1140px",
            margin: "0 auto",
            paddingTop: "185px",
            paddingBottom: "40px",
            paddingLeft: "24px",
            paddingRight: "24px",
          }}
        >
          <h3 style={{ marginBottom: "18px", fontWeight: "700" }}>
            Executed Work Orders
          </h3>

          <div style={{ marginBottom: "18px" }}>
            <label
              htmlFor="executedWorkOrder"
              style={{
                display: "block",
                fontWeight: "700",
                fontSize: "16px",
                marginBottom: "8px",
                color: "#212529",
              }}
            >
              Filter by Work Order:
            </label>
            <select
              className="form-control"
              id="executedWorkOrder"
              name="executedWorkOrder"
              style={{
                width: "100%",
                height: "38px",
                padding: "6px 12px",
                fontSize: "15px",
                backgroundColor: "#ffffff",
                color: "#212529",
                border: "1px solid #ced4da",
                borderRadius: "4px",
              }}
              value={selectedWorkOrder}
              onChange={(e) => setSelectedWorkOrder(e.target.value)}
            >
              <option value="">All Executed Work Orders</option>
              {workOrders.map((wo) => (
                <option key={wo} value={wo}>
                  {wo}
                </option>
              ))}
            </select>
          </div>

          {loading && <p>Loading executed work orders...</p>}
          {!loading && errorMsg && <p>{errorMsg}</p>}

          {!loading && !errorMsg && filteredItems.length === 0 && (
            <p>No executed work orders found.</p>
          )}

          {!loading && !errorMsg && filteredItems.length > 0 && (
            <div
              style={{
                overflowX: "auto",
                backgroundColor: "#ffffff",
                marginTop: "16px",
              }}
            >
              <table
                className="table"
                style={{ width: "100%", borderCollapse: "collapse", marginBottom: 0 }}
              >
                <thead>
                  <tr style={{ backgroundColor: "#0d6efd", color: "#ffffff" }}>
                    <th style={{ padding: "10px", textAlign: "left" }}>Work Order</th>
                    <th style={{ padding: "10px", textAlign: "left" }}>Batch ID</th>
                    <th style={{ padding: "10px", textAlign: "left" }}>Mode</th>
                    <th style={{ padding: "10px", textAlign: "left" }}>Batch Qty</th>
                    <th style={{ padding: "10px", textAlign: "left" }}>Machine</th>
                    <th style={{ padding: "10px", textAlign: "left" }}>Start Time</th>
                    <th style={{ padding: "10px", textAlign: "left" }}>End Time</th>
                    <th style={{ padding: "10px", textAlign: "left" }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((row, idx) => (
                    <tr
                      key={`${row.execution_mode}-${row.work_order}-${row.batch_id}-${idx}`}
                      style={{ borderBottom: "1px solid #dee2e6" }}
                    >
                      <td style={{ padding: "10px" }}>{row.work_order}</td>
                      <td style={{ padding: "10px" }}>{row.batch_id}</td>
                      <td style={{ padding: "10px" }}>{row.execution_mode}</td>
                      <td style={{ padding: "10px" }}>{row.batch_quantity}</td>
                      <td style={{ padding: "10px" }}>{row.machine_name}</td>
                      <td style={{ padding: "10px" }}>{row.start_time}</td>
                      <td style={{ padding: "10px" }}>{row.end_time}</td>
                      <td style={{ padding: "10px" }}>{row.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div style={{ marginTop: "20px" }}>
            <button
              type="button"
              className="btn btn-secondary"
              id="backToTrackerBtn"
              style={{
                backgroundColor: "#6c757d",
                color: "#ffffff",
                border: "1px solid #6c757d",
                borderRadius: "4px",
                padding: "6px 14px",
                fontSize: "15px",
                cursor: "pointer",
              }}
              onClick={handleBackClick}
            >
              Back to Tracker
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
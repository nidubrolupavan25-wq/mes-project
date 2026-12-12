import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";

const API_BASE = "http://localhost:8000/api/tracking";

export default function CreatedWorkOrderPage({ onNavigate }) {
  const navigate = useNavigate();
  const [workOrders, setWorkOrders] = useState([]);
  const [selectedWorkOrder, setSelectedWorkOrder] = useState("");
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let active = true;

    async function loadCreatedWorkOrders() {
      try {
        const res = await fetch(`${API_BASE}/created-work-orders`);
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;
        setWorkOrders(Array.isArray(data.work_orders) ? data.work_orders : []);
      } catch (_) {
        // Keep empty list when backend is not reachable
      }
    }

    loadCreatedWorkOrders();
    return () => {
      active = false;
    };
  }, []);

  function handleWorkOrderChange(e) {
    const value = e.target.value;
    setSelectedWorkOrder(value);
    setDetails(null);
    setErrorMsg("");
  }

  async function handleStatusClick() {
    if (!selectedWorkOrder) return;
    setLoading(true);
    setErrorMsg("");
    setDetails(null);

    try {
      const res = await fetch(`${API_BASE}/created-work-orders/details`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ work_order: selectedWorkOrder }),
      });

      const data = await res.json();
      if (!res.ok || data.found === false) {
        setErrorMsg(
          data.message || data.detail || "No details found for this work order."
        );
      } else {
        setDetails(data);
      }
    } catch (_) {
      setErrorMsg("Unable to fetch work order details right now.");
    } finally {
      setLoading(false);
    }
  }

  function handleHomeClick() {
    if (typeof onNavigate === "function") {
      onNavigate("tracker_home");
    } else {
      navigate("/tracking");
    }
  }

  const sectionBtnStyle = {
    backgroundColor: "#0d6efd",
    color: "#ffffff",
    border: "1px solid #0d6efd",
    borderRadius: "4px",
    padding: "6px 12px",
    fontSize: "15px",
    fontWeight: "500",
    cursor: "default",
    marginTop: "14px",
    marginBottom: "8px",
  };

  return (
    <div
      style={{
        width: "100%",
        minHeight: "100vh",
        backgroundColor: "#e9ecef",
        color: "#212529",
        boxSizing: "border-box",
      }}
    >
      <Navbar />
      <div
        style={{
          width: "100%",
          maxWidth: "1200px",
          margin: "0 auto",
          padding: "190px 32px 48px",
          boxSizing: "border-box",
          textAlign: "left",
        }}
      >
        <form id="workOrderForm" onSubmit={(e) => e.preventDefault()}>
          <div style={{ marginBottom: "16px", width: "100%" }}>
            <label
              htmlFor="workOrder"
              style={{
                display: "block",
                fontWeight: "700",
                fontSize: "16px",
                marginBottom: "8px",
                color: "#212529",
              }}
            >
              Select Work Order:
            </label>
            <select
              id="workOrder"
              name="workOrder"
              style={{
                display: "block",
                width: "100%",
                height: "40px",
                padding: "6px 12px",
                fontSize: "15px",
                backgroundColor: "#ffffff",
                color: "#212529",
                border: "1px solid #ced4da",
                borderRadius: "4px",
                boxSizing: "border-box",
              }}
              value={selectedWorkOrder}
              onChange={handleWorkOrderChange}
            >
              <option value="">Select Work Order</option>
              {workOrders.map((wo) => (
                <option key={wo} value={wo}>
                  {wo}
                </option>
              ))}
            </select>
          </div>

          {selectedWorkOrder && (
            <button
              type="button"
              id="statusButton"
              style={{
                display: "inline-block",
                backgroundColor: "#0d6efd",
                color: "#ffffff",
                border: "1px solid #0d6efd",
                borderRadius: "4px",
                padding: "7px 14px",
                fontSize: "15px",
                cursor: "pointer",
                marginBottom: "10px",
              }}
              onClick={handleStatusClick}
              disabled={loading}
            >
              {loading ? "Loading..." : "Work Order Status"}
            </button>
          )}
        </form>

        <div id="workOrderDetails" style={{ marginTop: "20px", width: "100%" }}>
          {errorMsg && <p>{errorMsg}</p>}

          {details && (
            <div style={{ width: "100%" }}>
              <h4 style={{ margin: "0 0 14px", fontSize: "20px", fontWeight: "700" }}>
                Work Order: {details.work_order}
              </h4>
              <p style={{ margin: "6px 0" }}>
                <strong>Company Name:</strong> {details.company_name}
              </p>
              <p style={{ margin: "6px 0" }}>
                <strong>Customer Name:</strong> {details.customer_name}
              </p>
              <p style={{ margin: "6px 0" }}>
                <strong>Product:</strong> {details.product}
              </p>
              <p style={{ margin: "6px 0" }}>
                <strong>Order Received Date:</strong> {details.order_received_date}
              </p>
              <p style={{ margin: "6px 0" }}>
                <strong>Expected Delivery Date:</strong>{" "}
                {details.expected_delivery_date}
              </p>
              <p style={{ margin: "6px 0" }}>
                <strong>Status:</strong> {details.status}
              </p>

              <h5 style={{ margin: "12px 0 4px" }}>
                <button type="button" style={sectionBtnStyle}>
                  Batches:
                </button>
              </h5>
              <p style={{ margin: "4px 0 12px" }}>
                <strong>Batch IDs:</strong> {(details.batch_ids || []).join(", ")}
              </p>

              <h5 style={{ margin: "12px 0 4px" }}>
                <button type="button" style={sectionBtnStyle}>
                  Common Machines:
                </button>
              </h5>
              <p style={{ margin: "4px 0 12px" }}>
                {(details.machines || []).join(", ")}
              </p>

              <h5 style={{ margin: "12px 0 4px" }}>
                <button type="button" style={sectionBtnStyle}>
                  Common Instructions:
                </button>
              </h5>
              <p style={{ margin: "4px 0 16px" }}>
                {(details.instructions || []).join(" | ")}
              </p>
            </div>
          )}
        </div>

        <div style={{ marginTop: "10px" }}>
          <button
            type="button"
            id="homeButton"
            style={{
              display: "inline-block",
              backgroundColor: "#6c757d",
              color: "#ffffff",
              border: "1px solid #6c757d",
              borderRadius: "4px",
              padding: "7px 14px",
              fontSize: "15px",
              cursor: "pointer",
            }}
            onClick={handleHomeClick}
          >
            Home
          </button>
        </div>
      </div>
    </div>
  );
}
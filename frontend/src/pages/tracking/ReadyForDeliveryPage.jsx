import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";

const API_BASE = "http://localhost:8000/api/tracking";

export default function ReadyForDeliveryPage({ onNavigate }) {
  const navigate = useNavigate();
  const [orderIds, setOrderIds] = useState([]);
  const [items, setItems] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let active = true;

    async function loadReadyForDelivery() {
      setLoading(true);
      setErrorMsg("");
      try {
        const res = await fetch(`${API_BASE}/ready-for-delivery`);
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setErrorMsg(data.detail || "Unable to load ready for delivery orders.");
          return;
        }
        setOrderIds(Array.isArray(data.order_ids) ? data.order_ids : []);
        setItems(Array.isArray(data.items) ? data.items : []);
      } catch (_) {
        if (!active) return;
        setErrorMsg("Unable to fetch ready for delivery orders right now.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadReadyForDelivery();
    return () => {
      active = false;
    };
  }, []);

  const filteredItems = useMemo(() => {
    if (!selectedOrderId) return items;
    return items.filter((row) => row.order_id === selectedOrderId);
  }, [items, selectedOrderId]);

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
            Ready for Delivery
          </h3>

          <div style={{ marginBottom: "18px" }}>
            <label
              htmlFor="readyForDeliveryOrder"
              style={{
                display: "block",
                fontWeight: "700",
                fontSize: "16px",
                marginBottom: "8px",
                color: "#212529",
              }}
            >
              Filter by Order ID:
            </label>
            <select
              className="form-control"
              id="readyForDeliveryOrder"
              name="readyForDeliveryOrder"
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
              value={selectedOrderId}
              onChange={(e) => setSelectedOrderId(e.target.value)}
            >
              <option value="">All Ready for Delivery Orders</option>
              {orderIds.map((oid) => (
                <option key={oid} value={oid}>
                  {oid}
                </option>
              ))}
            </select>
          </div>

          {loading && <p>Loading ready for delivery orders...</p>}
          {!loading && errorMsg && <p>{errorMsg}</p>}

          {!loading && !errorMsg && filteredItems.length === 0 && (
            <p>No orders ready for delivery found.</p>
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
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  marginBottom: 0,
                  fontSize: "14px",
                }}
              >
                <thead>
                  <tr style={{ backgroundColor: "#0d6efd", color: "#ffffff" }}>
                    <th style={{ padding: "10px 8px", textAlign: "left" }}>Order ID</th>
                    <th style={{ padding: "10px 8px", textAlign: "left" }}>Customer</th>
                    <th style={{ padding: "10px 8px", textAlign: "left" }}>Product</th>
                    <th style={{ padding: "10px 8px", textAlign: "left" }}>Total Qty</th>
                    <th style={{ padding: "10px 8px", textAlign: "left" }}>
                      Completed Qty
                    </th>
                    <th style={{ padding: "10px 8px", textAlign: "left" }}>
                      Remaining Qty
                    </th>
                    <th style={{ padding: "10px 8px", textAlign: "left" }}>
                      Completed At
                    </th>
                    <th style={{ padding: "10px 8px", textAlign: "left" }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((row, idx) => (
                    <tr
                      key={`${row.order_id}-${idx}`}
                      style={{ borderBottom: "1px solid #dee2e6" }}
                    >
                      <td style={{ padding: "10px 8px" }}>{row.order_id}</td>
                      <td style={{ padding: "10px 8px" }}>{row.customer_name}</td>
                      <td style={{ padding: "10px 8px" }}>{row.product_name}</td>
                      <td style={{ padding: "10px 8px" }}>{row.total_quantity}</td>
                      <td style={{ padding: "10px 8px" }}>{row.quantity_completed}</td>
                      <td style={{ padding: "10px 8px" }}>{row.quantity_remaining}</td>
                      <td style={{ padding: "10px 8px" }}>{row.actual_end}</td>
                      <td style={{ padding: "10px 8px" }}>{row.status}</td>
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
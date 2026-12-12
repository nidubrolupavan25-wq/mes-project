import React, { useEffect, useState } from "react";
import Navbar from "../../components/Navbar";
import "../../styles/auth/inventory.css";

const API_BASE = "http://127.0.0.1:8000/api/inventory";

export default function Delivery() {
  const [workOrderList, setWorkOrderList] = useState([]);
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [details, setDetails] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const loadWorkOrders = async () => {
      try {
        const res = await fetch(`${API_BASE}/delivery-work-orders`);
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.detail || "Failed to fetch work orders.");
          return;
        }
        setWorkOrderList(Array.isArray(data) ? data : []);
      } catch (err) {
        setErrorMsg("Cannot reach backend server (http://127.0.0.1:8000).");
      }
    };
    loadWorkOrders();
  }, []);

  const fetchDeliveryDetails = async (orderId) => {
    if (!orderId) return;
    setErrorMsg("");
    try {
      const res = await fetch(
        `${API_BASE}/delivery?order_id=${encodeURIComponent(orderId)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setDetails(null);
        setErrorMsg(data.detail || `No order found for Work Order ${orderId}`);
        return;
      }
      setDetails(data);
    } catch (err) {
      setErrorMsg("Cannot reach backend server (http://127.0.0.1:8000).");
    }
  };

  useEffect(() => {
    if (!selectedOrderId) return;
    const interval = setInterval(() => {
      fetchDeliveryDetails(selectedOrderId);
    }, 60000);
    return () => clearInterval(interval);
  }, [selectedOrderId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await fetchDeliveryDetails(selectedOrderId);
  };

  const labelStyle = {
    display: "block",
    width: "100%",
    textAlign: "left",
    fontWeight: 700,
    fontSize: "14px",
    marginBottom: "6px",
    color: "#222222",
  };

  const controlStyle = {
    width: "100%",
    maxWidth: "640px",
    height: "36px",
    padding: "6px 10px",
    fontSize: "14px",
    border: "1.5px solid #222222",
    borderRadius: "4px",
    backgroundColor: "#ffffff",
    color: "#000000",
    boxSizing: "border-box",
    textAlign: "left",
  };

  const fieldGroupStyle = {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    textAlign: "left",
    marginBottom: "12px",
    width: "100%",
  };

  return (
    <div
      className="inv-page-shell"
      style={{
        width: "100%",
        minHeight: "100vh",
        backgroundColor: "#ffffff",
        boxSizing: "border-box",
      }}
    >
      <Navbar />
      <div
        className="delivery-page"
        style={{
          width: "100%",
          minHeight: "calc(100vh - 76px)",
          backgroundColor: "#ffffff",
          padding: "28px 24px 40px",
          textAlign: "left",
          boxSizing: "border-box",
        }}
      >
        <div
          className="delivery-container"
          style={{
            maxWidth: "760px",
            margin: "0 auto",
            textAlign: "left",
            boxSizing: "border-box",
          }}
        >
          <h1
            style={{
              color: "#3498db",
              textAlign: "center",
              marginTop: 0,
              marginBottom: "22px",
            }}
          >
            Delivery Order Details
          </h1>

          <form onSubmit={handleSubmit} style={{ width: "100%", textAlign: "left" }}>
            <div style={fieldGroupStyle}>
              <label htmlFor="orderId" style={labelStyle}>
                Select Work Order
              </label>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  width: "100%",
                  maxWidth: "640px",
                }}
              >
                <select
                  id="orderId"
                  style={{ ...controlStyle, flex: 1, minWidth: 0, maxWidth: "none" }}
                  value={selectedOrderId}
                  onChange={(e) => setSelectedOrderId(e.target.value)}
                  required
                >
                  <option value="">Select Work Order</option>
                  {workOrderList.map((wo, idx) => (
                    <option key={idx} value={wo}>
                      {wo}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  style={{
                    flexShrink: 0,
                    height: "36px",
                    padding: "0 18px",
                    backgroundColor: "#3498db",
                    color: "#ffffff",
                    border: "1.5px solid #222222",
                    borderRadius: "4px",
                    cursor: "pointer",
                    fontSize: "14px",
                    fontWeight: 600,
                    whiteSpace: "nowrap",
                  }}
                >
                  Submit
                </button>
              </div>
            </div>
          </form>

          {errorMsg && (
            <p
              style={{
                color: "#b02a37",
                fontWeight: 500,
                textAlign: "left",
              }}
            >
              {errorMsg}
            </p>
          )}

          {details && (
            <div style={{ width: "100%", textAlign: "left", marginTop: "12px" }}>
              <div style={fieldGroupStyle}>
                <label htmlFor="selectedWorkOrder" style={labelStyle}>
                  Work Order Id
                </label>
                <input
                  type="text"
                  id="selectedWorkOrder"
                  style={controlStyle}
                  value={details.work_order_id ?? ""}
                  readOnly
                />
              </div>

              <div style={fieldGroupStyle}>
                <label htmlFor="customerName" style={labelStyle}>
                  Customer Name
                </label>
                <input
                  type="text"
                  id="customerName"
                  style={controlStyle}
                  value={details.customer_name ?? ""}
                  readOnly
                />
              </div>

              <div style={fieldGroupStyle}>
                <label htmlFor="productName" style={labelStyle}>
                  Product Name
                </label>
                <input
                  type="text"
                  id="productName"
                  style={controlStyle}
                  value={details.product_name ?? ""}
                  readOnly
                />
              </div>

              <div style={fieldGroupStyle}>
                <label htmlFor="quantity" style={labelStyle}>
                  Quantity
                </label>
                <input
                  type="text"
                  id="quantity"
                  style={controlStyle}
                  value={details.quantity ?? ""}
                  readOnly
                />
              </div>

              <div style={fieldGroupStyle}>
                <label htmlFor="deliveryStatus" style={labelStyle}>
                  Delivery Status
                </label>
                <input
                  type="text"
                  id="deliveryStatus"
                  style={controlStyle}
                  value={details.delivery_status ?? ""}
                  readOnly
                />
              </div>

              <div style={fieldGroupStyle}>
                <label htmlFor="deliveryDate" style={labelStyle}>
                  Delivery Date
                </label>
                <input
                  type="text"
                  id="deliveryDate"
                  style={controlStyle}
                  value={details.delivery_date ?? ""}
                  readOnly
                />
              </div>

              <div style={fieldGroupStyle}>
                <label htmlFor="orderReceivedDate" style={labelStyle}>
                  Order Received Date
                </label>
                <input
                  type="text"
                  id="orderReceivedDate"
                  style={controlStyle}
                  value={details.order_received_date ?? ""}
                  readOnly
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
import React, { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import Navbar from "../../components/Navbar";
import "../../styles/auth/inventory.css";

const API_BASE = "http://127.0.0.1:8000/api/inventory";

export default function FinishedProducts() {
  const [products, setProducts] = useState([]);
  const [workOrders, setWorkOrders] = useState([]);
  const [batches, setBatches] = useState([]);
  const [serialIds, setSerialIds] = useState([]);

  const [productName, setProductName] = useState("");
  const [workOrder, setWorkOrder] = useState("");
  const [batchId, setBatchId] = useState("");
  const [prodSerialId, setProdSerialId] = useState("");
  const [records, setRecords] = useState([]);
  const [showProduction, setShowProduction] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const loadProducts = async () => {
      try {
        const res = await fetch(`${API_BASE}/products`);
        const data = await res.json();
        if (!res.ok) {
          setErrorMsg(data.detail || "Failed to fetch products.");
          return;
        }
        setProducts(Array.isArray(data) ? data : []);
      } catch (err) {
        setErrorMsg("Cannot reach backend server (http://127.0.0.1:8000).");
      }
    };
    loadProducts();
  }, []);

  const handleProductChange = async (value) => {
    setProductName(value);
    setWorkOrder("");
    setBatchId("");
    setWorkOrders([]);
    setBatches([]);
    setShowProduction(false);
    setRecords([]);
    setErrorMsg("");

    if (!value) return;
    try {
      const res = await fetch(
        `${API_BASE}/work-orders?product_name=${encodeURIComponent(value)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.detail || "Failed to fetch work orders.");
        return;
      }
      setWorkOrders(Array.isArray(data) ? data : []);
    } catch (err) {
      setErrorMsg("Cannot reach backend server (http://127.0.0.1:8000).");
    }
  };

  const handleWorkOrderChange = async (value) => {
    setWorkOrder(value);
    setBatchId("");
    setBatches([]);
    setShowProduction(false);
    setRecords([]);
    setErrorMsg("");

    if (!value) return;
    try {
      const res = await fetch(
        `${API_BASE}/batches?work_order=${encodeURIComponent(value)}`
      );
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.detail || "Failed to fetch batches.");
        return;
      }
      setBatches(Array.isArray(data) ? data : []);
    } catch (err) {
      setErrorMsg("Cannot reach backend server (http://127.0.0.1:8000).");
    }
  };

  const loadProductionDetails = async (selectedBatch, selectedSerial = "") => {
    try {
      const params = new URLSearchParams();
      if (selectedBatch) params.append("batch_id", selectedBatch);
      if (workOrder) params.append("work_order", workOrder);
      if (selectedSerial) params.append("prod_serial_id", selectedSerial);

      const res = await fetch(`${API_BASE}/production?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.detail || "Failed to load production records.");
        return;
      }
      setRecords(Array.isArray(data.records) ? data.records : []);
      setSerialIds(Array.isArray(data.serial_ids) ? data.serial_ids : []);
    } catch (err) {
      setErrorMsg("Cannot reach backend server (http://127.0.0.1:8000).");
    }
  };

  const handleProceedToProduction = async (e) => {
    e.preventDefault();
    if (!batchId) return;
    setProdSerialId("");
    setShowProduction(true);
    await loadProductionDetails(batchId, "");
  };

  const handleSerialChange = async (value) => {
    setProdSerialId(value);
    await loadProductionDetails(batchId, value);
  };

  const handleBackToBatchSelection = () => {
    setShowProduction(false);
    setProdSerialId("");
    setErrorMsg("");
  };

  if (showProduction) {
    return (
      <div className="inv-page-shell">
        <Navbar />
        <div className="fin-prod-page">
          <div className="fin-prod-container">
            <h2>Production Module</h2>

            {errorMsg && <p className="fin-prod-error">{errorMsg}</p>}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadProductionDetails(batchId, prodSerialId);
              }}
              className="fin-prod-form"
            >
              <label htmlFor="prod_serial_id">
                Search by Product Serial ID:
              </label>
              <select
                id="prod_serial_id"
                value={prodSerialId}
                onChange={(e) => handleSerialChange(e.target.value)}
              >
                <option value="">Select Product Serial ID</option>
                {serialIds.map((sid, idx) => (
                  <option key={idx} value={sid}>
                    {sid}
                  </option>
                ))}
              </select>

              <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
                <button type="submit" className="fin-prod-btn">
                  Search
                </button>
                <button
                  type="button"
                  className="fin-prod-btn"
                  onClick={handleBackToBatchSelection}
                >
                  Back to Batch Selection
                </button>
              </div>
            </form>

            {records.length === 0 ? (
              <p style={{ textAlign: "center" }}>No records found</p>
            ) : (
              records.map((row, idx) => (
                <table key={idx} className="fin-prod-details-table">
                  <tbody>
                    <tr>
                      <td className="label">Product Serial ID:</td>
                      <td>{row.prod_serial_id}</td>
                    </tr>
                    <tr>
                      <td className="label">Product Name:</td>
                      <td>{row.product_name}</td>
                    </tr>
                    <tr>
                      <td className="label">Work Order:</td>
                      <td>{row.work_order}</td>
                    </tr>
                    <tr>
                      <td className="label">Batch ID:</td>
                      <td>{row.batch_id}</td>
                    </tr>
                    <tr>
                      <td className="label">Batch Size:</td>
                      <td>{row.batch_size}</td>
                    </tr>
                    <tr>
                      <td className="label">Batch Quantity:</td>
                      <td>{row.batch_quantity}</td>
                    </tr>
                    <tr>
                      <td className="label">Start Time:</td>
                      <td>{row.start_time}</td>
                    </tr>
                    <tr>
                      <td className="label">End Time:</td>
                      <td>{row.end_time}</td>
                    </tr>
                    <tr>
                      <td className="label">Shift:</td>
                      <td>{row.shift}</td>
                    </tr>
                    <tr>
                      <td className="label">Length:</td>
                      <td>{row.length}</td>
                    </tr>
                    <tr>
                      <td className="label">Weight:</td>
                      <td>{row.weight}</td>
                    </tr>
                    <tr>
                      <td className="label">Diameter:</td>
                      <td>{row.diameter}</td>
                    </tr>
                    <tr>
                      <td className="label">Surface:</td>
                      <td>{row.surface}</td>
                    </tr>
                    <tr>
                      <td className="label">Status:</td>
                      <td>{row.status}</td>
                    </tr>
                    <tr>
                      <td className="label">QR Code:</td>
                      <td>
                        <QRCodeSVG value={JSON.stringify(row)} size={180} />
                      </td>
                    </tr>
                  </tbody>
                </table>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="inv-page-shell">
      <Navbar />
      <div className="fin-prod-page">
        <div className="fin-prod-container">
          <h1>Batch Selection</h1>

          {errorMsg && <p className="fin-prod-error">{errorMsg}</p>}

          <div className="fin-prod-form">
            <label htmlFor="product_name">Select Product:</label>
            <select
              id="product_name"
              value={productName}
              onChange={(e) => handleProductChange(e.target.value)}
              required
            >
              <option value="">Select Product</option>
              {products.map((p, idx) => (
                <option key={idx} value={p.product_name}>
                  {p.product_name}
                </option>
              ))}
            </select>
          </div>

          {productName && (
            <div className="fin-prod-form">
              <label htmlFor="work_order">Select Work Order:</label>
              <select
                id="work_order"
                value={workOrder}
                onChange={(e) => handleWorkOrderChange(e.target.value)}
                required
              >
                <option value="">Select Work Order</option>
                {workOrders.map((wo, idx) => (
                  <option key={idx} value={wo.work_order}>
                    {wo.work_order}
                  </option>
                ))}
              </select>
            </div>
          )}

          {workOrder && (
            <form onSubmit={handleProceedToProduction} className="fin-prod-form">
              <label htmlFor="batch_id">Select Batch ID:</label>
              <select
                id="batch_id"
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                required
              >
                <option value="">Select Batch ID</option>
                {batches.map((b, idx) => (
                  <option key={idx} value={b.batch_id}>
                    {b.batch_id}
                  </option>
                ))}
              </select>

              <button type="submit" className="fin-prod-btn">
                Proceed to Production
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
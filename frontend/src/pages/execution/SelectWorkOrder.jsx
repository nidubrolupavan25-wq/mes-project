import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";
import { fetchWorkOrders } from "../../services/executionApi";

export default function SelectWorkOrder({
  onSelectAutomatic,
  onSelectManual,
  initialWorkOrder = "",
}) {
  const navigate = useNavigate();
  const [workOrders, setWorkOrders] = useState([]);
  const [selectedWo, setSelectedWo] = useState(initialWorkOrder);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        setError("");
        const data = await fetchWorkOrders();
        if (active) {
          setWorkOrders(data.work_orders || []);
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleAutomaticClick = () => {
    if (!selectedWo) return;
    if (typeof onSelectAutomatic === "function") {
      onSelectAutomatic(selectedWo);
    } else {
      navigate(
        `/execution/automatic?work_order=${encodeURIComponent(selectedWo)}`
      );
    }
  };

  const handleManualClick = () => {
    if (!selectedWo) return;
    if (typeof onSelectManual === "function") {
      onSelectManual(selectedWo);
    } else {
      navigate(
        `/execution/manual?work_order=${encodeURIComponent(selectedWo)}`
      );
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
          Select Work Order
        </h2>

        {loading && <p>Loading work orders...</p>}
        {error && <p style={{ color: "#c0392b" }}>{error}</p>}

        {!loading && (
          <div style={{ marginBottom: 20 }}>
            <label
              htmlFor="work_order_select"
              style={{ display: "block", fontWeight: "bold", marginBottom: 8 }}
            >
              Select Work Order:
            </label>
            <select
              id="work_order_select"
              value={selectedWo}
              onChange={(e) => setSelectedWo(e.target.value)}
              style={{
                width: "100%",
                padding: 10,
                fontSize: 16,
                borderRadius: 5,
                border: "1px solid #ccc",
              }}
            >
              <option value="">-- Select Work Order --</option>
              {workOrders.map((wo) => (
                <option key={wo} value={wo}>
                  {wo}
                </option>
              ))}
            </select>
          </div>
        )}

        {selectedWo && (
          <div
            style={{
              display: "flex",
              gap: 16,
              justifyContent: "space-between",
              marginTop: 20,
            }}
          >
            <button
              type="button"
              onClick={handleAutomaticClick}
              style={{
                flex: 1,
                padding: 10,
                fontSize: 16,
                background: "#3498db",
                color: "#fff",
                border: "none",
                borderRadius: 5,
                cursor: "pointer",
              }}
            >
              Automatic Execution
            </button>
            <button
              type="button"
              onClick={handleManualClick}
              style={{
                flex: 1,
                padding: 10,
                fontSize: 16,
                background: "#2980b9",
                color: "#fff",
                border: "none",
                borderRadius: 5,
                cursor: "pointer",
              }}
            >
              Manual Execution
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
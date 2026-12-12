import React, { useEffect, useRef, useState } from "react";
import Navbar from "../../components/Navbar";
import "../../styles/auth/inventory.css";

const API_BASE = "http://127.0.0.1:8000/api/inventory";

export default function WarehouseManagement() {
  const [warehouseName, setWarehouseName] = useState("");
  const [limitValue, setLimitValue] = useState("");
  const [warehouses, setWarehouses] = useState([]);
  const [message, setMessage] = useState("");
  const listSectionRef = useRef(null);

  const loadWarehouses = async () => {
    try {
      const res = await fetch(`${API_BASE}/warehouses`);
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.detail || "Failed to load warehouses.");
        return;
      }
      setWarehouses(Array.isArray(data) ? data : []);
    } catch (err) {
      setMessage("Cannot reach backend server (http://127.0.0.1:8000).");
    }
  };

  useEffect(() => {
    loadWarehouses();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setMessage("");

    try {
      const res = await fetch(`${API_BASE}/warehouses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          warehouse_name: warehouseName,
          limit_value: Number(limitValue),
        }),
      });
      const result = await res.json();
      if (!res.ok) {
        setMessage(result.detail || "Failed to create warehouse.");
        return;
      }
      setMessage("New warehouse created successfully!");
      setWarehouseName("");
      setLimitValue("");
      await loadWarehouses();
    } catch (err) {
      setMessage("Cannot reach backend server (http://127.0.0.1:8000).");
    }
  };

  const scrollToWarehouses = () => {
    listSectionRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="inv-page-shell">
      <Navbar />
      <div className="wh-page">
        <div className="wh-container">
          <h2>Create Warehouse</h2>

          {message && <div className="wh-status">{message}</div>}

          <form onSubmit={handleCreate} className="wh-form">
            <h4>Warehouse Name:</h4>
            <input
              type="text"
              name="warehouse_name"
              value={warehouseName}
              onChange={(e) => setWarehouseName(e.target.value)}
              required
            />

            <h4>Capacity:</h4>
            <input
              type="number"
              name="limit_value"
              value={limitValue}
              onChange={(e) => setLimitValue(e.target.value)}
              required
            />

            <div className="wh-actions">
              <button type="submit" className="wh-submit-btn">
                Create Warehouse
              </button>
              <button
                type="button"
                onClick={scrollToWarehouses}
                className="wh-list-btn"
              >
                Back to Warehouses
              </button>
            </div>
          </form>

          <div ref={listSectionRef} className="wh-table-card">
            <h2>Warehouses</h2>
            {warehouses.length === 0 ? (
              <p>No warehouses found.</p>
            ) : (
              <table className="wh-table">
                <thead>
                  <tr>
                    <th>Warehouse Name</th>
                    <th>Capacity</th>
                  </tr>
                </thead>
                <tbody>
                  {warehouses.map((wh, idx) => (
                    <tr key={idx}>
                      <td>{wh.warehouse_name}</td>
                      <td>{wh.limit_value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
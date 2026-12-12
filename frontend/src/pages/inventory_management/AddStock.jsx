import React, { useEffect, useState } from "react";
import Navbar from "../../components/Navbar";
import "../../styles/auth/inventory.css";

const API_BASE = "http://127.0.0.1:8000/api/inventory";

export default function AddStock() {
  const [items, setItems] = useState([]);
  const [selectedItem, setSelectedItem] = useState("");
  const [quantity, setQuantity] = useState("");
  const [statusMsg, setStatusMsg] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadItems = async () => {
    try {
      const res = await fetch(`${API_BASE}/raw-materials`);
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({
          type: "error",
          text: data.detail || "Failed to load items.",
        });
        return;
      }
      setItems(Array.isArray(data) ? data : []);
    } catch (err) {
      setStatusMsg({
        type: "error",
        text: "Cannot reach backend server (http://127.0.0.1:8000).",
      });
    }
  };

  useEffect(() => {
    loadItems();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMsg(null);

    if (!selectedItem || !quantity || Number(quantity) <= 0) {
      setStatusMsg({
        type: "error",
        text: "Please select an item and enter a valid quantity.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/add-stock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          material_name: selectedItem,
          quantity: Number(quantity),
        }),
      });
      const result = await res.json();
      if (!res.ok) {
        setStatusMsg({
          type: "error",
          text: result.detail || "Error updating quantity.",
        });
      } else {
        setStatusMsg({
          type: "success",
          text: result.message || "Quantity updated successfully!",
        });
        setQuantity("");
        await loadItems();
      }
    } catch (err) {
      setStatusMsg({
        type: "error",
        text: "Cannot reach backend server (http://127.0.0.1:8000).",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="inv-page-shell">
      <Navbar />
      <div className="add-stock-page">
        <h3 className="add-stock-heading">Enter Purchase Details</h3>

        <form onSubmit={handleSubmit} className="add-stock-form">
          <div className="add-stock-group">
            <label htmlFor="item">Item:</label>
            <select
              id="item"
              className="add-stock-control"
              value={selectedItem}
              onChange={(e) => setSelectedItem(e.target.value)}
              required
            >
              <option value="" disabled>
                Select an item
              </option>
              {items.map((row, index) => (
                <option key={index} value={row.material_name}>
                  {String(row.material_name).charAt(0).toUpperCase() +
                    String(row.material_name).slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div className="add-stock-group">
            <label htmlFor="quantity">Quantity:</label>
            <input
              type="number"
              id="quantity"
              className="add-stock-control"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="add-stock-submit"
            disabled={submitting}
          >
            {submitting ? "Submitting..." : "Submit"}
          </button>
        </form>

        {statusMsg && (
          <div className={`add-stock-msg ${statusMsg.type}`}>
            {statusMsg.text}
          </div>
        )}
      </div>
    </div>
  );
}
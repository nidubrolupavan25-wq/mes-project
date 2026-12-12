import React, { useEffect, useState } from "react";
import Navbar from "../../components/Navbar";
import SupplierMaterial from "./SupplierMaterial";

const API_BASE = "http://127.0.0.1:8000/api/inventory";

export default function RawMaterials() {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [showSupplierPage, setShowSupplierPage] = useState(false);

  const fetchMaterials = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch(`${API_BASE}/raw-materials`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Failed to fetch raw materials.");
      }
      setMaterials(Array.isArray(data) ? data : []);
    } catch (err) {
      setErrorMsg(err.message || "Error loading raw materials.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMaterials();
  }, []);

  if (showSupplierPage) {
    return (
      <div className="inv-page-shell">
        <Navbar />
        <SupplierMaterial
          onBackToStockControl={() => {
            setShowSupplierPage(false);
            fetchMaterials();
          }}
        />
      </div>
    );
  }

  return (
    <div className="inv-page-shell">
      <Navbar />
      <div style={styles.pageWrapper}>
        <div style={styles.card}>
          <h2 style={styles.heading}>Raw Materials Stock Control</h2>

          {errorMsg && <div style={styles.errorBox}>{errorMsg}</div>}

          <div style={styles.tableWrap}>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Item</th>
                  <th style={styles.th}>Quantity</th>
                  <th style={styles.th}>Reorder Level</th>
                  <th style={styles.th}>Supplier Name</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={4} style={styles.emptyTd}>
                      Loading...
                    </td>
                  </tr>
                ) : materials.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={styles.emptyTd}>
                      No raw materials found.
                    </td>
                  </tr>
                ) : (
                  materials.map((item, idx) => {
                    const isLow =
                      Number(item.current_stock ?? 0) <=
                      Number(item.reorder_level ?? 0);
                    return (
                      <tr
                        key={`${item.material_name}-${idx}`}
                        style={{
                          backgroundColor: idx % 2 === 0 ? "#e9e9e9" : "#f7f7f7",
                        }}
                      >
                        <td style={styles.td}>{item.material_name}</td>
                        <td
                          style={{
                            ...styles.td,
                            fontWeight: 600,
                            color: isLow ? "#d32f2f" : "#222222",
                          }}
                        >
                          {item.current_stock ?? 0}
                        </td>
                        <td style={styles.td}>{item.reorder_level ?? 0}</td>
                        <td style={styles.td}>{item.supplier_name || "-"}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div style={styles.footerBtns}>
            <button
              type="button"
              onClick={() => setShowSupplierPage(true)}
              style={styles.primaryBtn}
            >
              Add New Material
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const styles = {
  pageWrapper: {
    width: "100%",
    minHeight: "calc(100vh - 76px)",
    backgroundColor: "#f4f6f9",
    padding: "20px 32px 36px",
    boxSizing: "border-box",
  },
  card: {
    width: "100%",
    maxWidth: "100%",
    margin: "0 auto",
    backgroundColor: "#ffffff",
    borderRadius: "4px",
    border: "1px solid #d5dce5",
    padding: "20px 24px 24px",
    boxSizing: "border-box",
  },
  heading: {
    textAlign: "center",
    color: "#2b95d6",
    fontSize: "24px",
    fontWeight: 500,
    marginTop: 0,
    marginBottom: "18px",
  },
  errorBox: {
    backgroundColor: "#fdecea",
    border: "1px solid #f5c2c7",
    color: "#842029",
    padding: "10px 14px",
    borderRadius: "4px",
    marginBottom: "16px",
    fontSize: "14px",
  },
  tableWrap: {
    width: "100%",
    overflowX: "auto",
    border: "1px solid #8c8c8c",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: "14px",
    textAlign: "left",
  },
  th: {
    backgroundColor: "#2b95d6",
    color: "#ffffff",
    textAlign: "left",
    padding: "10px 14px",
    border: "1px solid #7aa8c7",
    fontWeight: 600,
  },
  td: {
    padding: "10px 14px",
    border: "1px solid #9e9e9e",
    color: "#222222",
  },
  emptyTd: {
    padding: "20px",
    textAlign: "center",
    color: "#666666",
  },
  footerBtns: {
    marginTop: "20px",
    display: "flex",
    justifyContent: "center",
  },
  primaryBtn: {
    backgroundColor: "#2b95d6",
    color: "#ffffff",
    border: "none",
    borderRadius: "4px",
    padding: "9px 18px",
    fontSize: "14px",
    fontWeight: 500,
    cursor: "pointer",
  },
};
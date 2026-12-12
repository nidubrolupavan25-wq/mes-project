import React, { useEffect, useState } from "react";

const API_BASE = "http://127.0.0.1:8000/api/inventory";
const UNIT_OPTIONS = ["kg", "g", "L", "ml", "pcs", "box", "bag"];

export default function SupplierMaterial({ onBackToStockControl }) {
  const [rows, setRows] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Default to "list" so Supplier and Material Information page opens first
  // "list" | "create" | "edit"
  const [viewMode, setViewMode] = useState("list");

  const [formData, setFormData] = useState({
    supplier_name: "",
    material_name: "",
    units: "",
    cost_per_unit: "",
    reorder_level: "",
    material_code: "",
    storage_unit: "",
  });

  const [editingOriginal, setEditingOriginal] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const goToRawMaterialsRoute = () => {
    if (typeof onBackToStockControl === "function") {
      onBackToStockControl();
    }
    if (window.location.pathname !== "/inventory/raw-materials") {
      window.history.pushState({}, "", "/inventory/raw-materials");
      window.dispatchEvent(new PopStateEvent("popstate"));
    }
  };

  const fetchSupplierMaterials = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch(`${API_BASE}/supplier-materials`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Failed to load supplier and material records.");
      }
      setRows(Array.isArray(data) ? data : []);
    } catch (err) {
      setErrorMsg(err.message || "Error loading records.");
    } finally {
      setLoading(false);
    }
  };

  const fetchWarehouses = async () => {
    try {
      const res = await fetch(`${API_BASE}/warehouses`);
      const data = await res.json();
      if (res.ok && Array.isArray(data)) {
        setWarehouses(data);
      }
    } catch {
      // Keep dropdown usable even if warehouses endpoint has no rows
    }
  };

  useEffect(() => {
    fetchSupplierMaterials();
    fetchWarehouses();
  }, []);

  const openListView = () => {
    setErrorMsg("");
    setSuccessMsg("");
    setEditingOriginal(null);
    setViewMode("list");
    fetchSupplierMaterials();
  };

  const openCreateForm = () => {
    setErrorMsg("");
    setSuccessMsg("");
    setEditingOriginal(null);
    setFormData({
      supplier_name: "",
      material_name: "",
      units: "",
      cost_per_unit: "",
      reorder_level: "",
      material_code: "",
      storage_unit: "",
    });
    setViewMode("create");
  };

  const openEditForm = (row) => {
    setErrorMsg("");
    setSuccessMsg("");
    setEditingOriginal({
      supplier_name: row.supplier_name || "",
      material_name: row.material_name || "",
    });
    setFormData({
      supplier_name: row.supplier_name || "",
      material_name: row.material_name || "",
      units: row.units || "",
      cost_per_unit: row.cost_per_unit ?? "",
      reorder_level: row.reorder_level ?? "",
      material_code: row.material_code || "",
      storage_unit: row.storage_unit || "",
    });
    setViewMode("edit");
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/supplier-materials`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supplier_name: formData.supplier_name.trim(),
          material_name: formData.material_name.trim(),
          units: formData.units.trim(),
          cost_per_unit: formData.cost_per_unit === "" ? 0 : Number(formData.cost_per_unit),
          reorder_level: formData.reorder_level === "" ? 0 : Number(formData.reorder_level),
          material_code: formData.material_code.trim(),
          storage_unit: formData.storage_unit.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Failed to add supplier and material.");
      }
      await fetchSupplierMaterials();
      setSuccessMsg(data.message || "New supplier and material added successfully!");
      setViewMode("list");
    } catch (err) {
      setErrorMsg(err.message || "Error adding supplier and material.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingOriginal) return;
    setErrorMsg("");
    setSuccessMsg("");
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/supplier-materials`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          old_supplier_name: editingOriginal.supplier_name,
          old_material_name: editingOriginal.material_name,
          supplier_name: formData.supplier_name.trim(),
          material_name: formData.material_name.trim(),
          units: formData.units.trim(),
          cost_per_unit: formData.cost_per_unit === "" ? 0 : Number(formData.cost_per_unit),
          reorder_level: formData.reorder_level === "" ? 0 : Number(formData.reorder_level),
          material_code: formData.material_code.trim(),
          storage_unit: formData.storage_unit.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Failed to update record.");
      }
      await fetchSupplierMaterials();
      setSuccessMsg(data.message || "Supplier and material updated successfully!");
      setViewMode("list");
    } catch (err) {
      setErrorMsg(err.message || "Error updating record.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (row) => {
    const confirmed = window.confirm(
      `Delete "${row.material_name}" from supplier "${row.supplier_name}"?`
    );
    if (!confirmed) return;

    setErrorMsg("");
    setSuccessMsg("");
    try {
      const res = await fetch(`${API_BASE}/supplier-materials`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supplier_name: row.supplier_name || "",
          material_name: row.material_name || "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Failed to delete record.");
      }
      setSuccessMsg(data.message || "Material deleted successfully!");
      await fetchSupplierMaterials();
    } catch (err) {
      setErrorMsg(err.message || "Error deleting record.");
    }
  };

  if (viewMode === "create" || viewMode === "edit") {
    const isEdit = viewMode === "edit";
    return (
      <div style={styles.formPageWrapper}>
        <div style={styles.formContainer}>
          <h2 style={styles.formHeading}>
            {isEdit ? "Edit Supplier" : "Add New Supplier"}
          </h2>

          {successMsg && <div style={styles.successBox}>{successMsg}</div>}
          {errorMsg && <div style={styles.errorBox}>{errorMsg}</div>}

          <form onSubmit={isEdit ? handleEditSubmit : handleCreateSubmit} style={styles.form}>
            <div style={styles.fieldGroup}>
              <label style={styles.label}>Supplier Name:</label>
              <input
                type="text"
                required
                value={formData.supplier_name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, supplier_name: e.target.value }))
                }
                style={styles.input}
              />
            </div>

            <div style={styles.fieldGroup}>
              <label style={styles.label}>Material Name:</label>
              <input
                type="text"
                required
                value={formData.material_name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, material_name: e.target.value }))
                }
                style={styles.input}
              />
            </div>

            <div style={styles.fieldGroup}>
              <label style={styles.label}>Units:</label>
              <select
                value={formData.units}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, units: e.target.value }))
                }
                style={styles.select}
              >
                <option value="">Select Unit</option>
                {UNIT_OPTIONS.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
                {formData.units && !UNIT_OPTIONS.includes(formData.units) && (
                  <option value={formData.units}>{formData.units}</option>
                )}
              </select>
            </div>

            <div style={styles.fieldGroup}>
              <label style={styles.label}>Cost per Unit:</label>
              <input
                type="number"
                step="any"
                min="0"
                value={formData.cost_per_unit}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, cost_per_unit: e.target.value }))
                }
                style={styles.input}
              />
            </div>

            <div style={styles.fieldGroup}>
              <label style={styles.label}>Reorder Level:</label>
              <input
                type="number"
                step="any"
                min="0"
                value={formData.reorder_level}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, reorder_level: e.target.value }))
                }
                style={styles.input}
              />
            </div>

            <div style={styles.fieldGroup}>
              <label style={styles.label}>Material Code:</label>
              <input
                type="text"
                value={formData.material_code}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, material_code: e.target.value }))
                }
                style={styles.input}
              />
            </div>

            <div style={styles.fieldGroup}>
              <label style={styles.label}>Storage Unit:</label>
              <select
                value={formData.storage_unit}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, storage_unit: e.target.value }))
                }
                style={styles.select}
              >
                <option value="">Select Warehouse</option>
                {warehouses.map((wh, i) => {
                  const wName = wh.warehouse_name || "";
                  if (!wName) return null;
                  return (
                    <option key={`${wName}-${i}`} value={wName}>
                      {wName}
                    </option>
                  );
                })}
                {formData.storage_unit &&
                  !warehouses.some((w) => w.warehouse_name === formData.storage_unit) && (
                    <option value={formData.storage_unit}>{formData.storage_unit}</option>
                  )}
              </select>
            </div>

            <div style={styles.formBtns}>
              <button
                type="submit"
                disabled={submitting}
                style={styles.blueBtn}
              >
                {submitting ? "Submitting..." : isEdit ? "Update" : "Submit"}
              </button>
              <button
                type="button"
                onClick={openListView}
                style={styles.blueBtn}
              >
                Raw Materials
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div style={styles.listPageWrapper}>
      <div style={styles.listContainer}>
        <h2 style={styles.listHeading}>Supplier and Material Information</h2>

        {successMsg && <div style={styles.successBox}>{successMsg}</div>}
        {errorMsg && <div style={styles.errorBox}>{errorMsg}</div>}

        <div style={styles.tableWrap}>
          <table style={styles.table}>
            <thead>
              <tr>
                <th style={{ ...styles.th, width: "42%" }}>Supplier Name</th>
                <th style={{ ...styles.th, width: "42%" }}>Material Name</th>
                <th style={{ ...styles.th, width: "16%", textAlign: "center" }}>
                  Action
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={3} style={styles.emptyTd}>
                    Loading...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={3} style={styles.emptyTd}>
                    No supplier and material records found.
                  </td>
                </tr>
              ) : (
                rows.map((row, idx) => (
                  <tr
                    key={`${row.supplier_name}-${row.material_name}-${idx}`}
                    style={{
                      backgroundColor: idx % 2 === 0 ? "#e9e9e9" : "#f7f7f7",
                    }}
                  >
                    <td style={styles.td}>{row.supplier_name || "-"}</td>
                    <td style={styles.td}>{row.material_name || "-"}</td>
                    <td style={{ ...styles.td, textAlign: "center" }}>
                      <div style={styles.actionBtns}>
                        <button
                          type="button"
                          onClick={() => openEditForm(row)}
                          title="Edit"
                          style={styles.editIconBtn}
                        >
                          ✎
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(row)}
                          title="Delete"
                          style={styles.deleteIconBtn}
                        >
                          🗑
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div style={styles.bottomBtns}>
          <button type="button" onClick={openCreateForm} style={styles.blueBtn}>
            Add New Material
          </button>
          <button type="button" onClick={goToRawMaterialsRoute} style={styles.blueBtn}>
            Stock Control
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  formPageWrapper: {
    width: "100%",
    minHeight: "calc(100vh - 110px)",
    backgroundColor: "#f2f2f2",
    padding: "24px 16px",
    boxSizing: "border-box",
    textAlign: "left",
  },
  formContainer: {
    maxWidth: "760px",
    margin: "0 auto",
    backgroundColor: "#ffffff",
    borderRadius: "8px",
    padding: "22px 26px",
    boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
    boxSizing: "border-box",
    textAlign: "left",
  },
  formHeading: {
    color: "#2b95d6",
    fontSize: "24px",
    fontWeight: 500,
    marginTop: 0,
    marginBottom: "18px",
    textAlign: "center",
  },
  form: {
    width: "100%",
    textAlign: "left",
  },
  fieldGroup: {
    display: "flex",
    flexDirection: "column",
    alignItems: "flex-start",
    width: "100%",
    marginBottom: "11px",
    textAlign: "left",
  },
  label: {
    display: "block",
    width: "100%",
    fontSize: "13px",
    fontWeight: 600,
    color: "#222222",
    marginBottom: "4px",
    textAlign: "left",
  },
  input: {
    width: "100%",
    height: "32px",
    boxSizing: "border-box",
    padding: "4px 8px",
    fontSize: "13px",
    borderRadius: "4px",
    border: "1px solid #d0d5dd",
    backgroundColor: "#ffffff",
    color: "#222222",
    textAlign: "left",
  },
  select: {
    width: "100%",
    height: "32px",
    boxSizing: "border-box",
    padding: "4px 8px",
    fontSize: "13px",
    borderRadius: "4px",
    border: "1px solid #d0d5dd",
    backgroundColor: "#ffffff",
    color: "#222222",
    textAlign: "left",
  },
  formBtns: {
    marginTop: "16px",
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
  blueBtn: {
    backgroundColor: "#1e90ff",
    color: "#ffffff",
    border: "none",
    borderRadius: "4px",
    padding: "7px 14px",
    fontSize: "14px",
    cursor: "pointer",
  },
  successBox: {
    backgroundColor: "#d1e7dd",
    border: "1px solid #badbcc",
    color: "#0f5132",
    padding: "10px 14px",
    borderRadius: "4px",
    marginBottom: "14px",
    fontSize: "14px",
  },
  errorBox: {
    backgroundColor: "#fdecea",
    border: "1px solid #f5c2c7",
    color: "#842029",
    padding: "10px 14px",
    borderRadius: "4px",
    marginBottom: "14px",
    fontSize: "14px",
  },
  listPageWrapper: {
    width: "100%",
    minHeight: "calc(100vh - 110px)",
    backgroundColor: "#eef2f6",
    padding: "28px 16px",
    boxSizing: "border-box",
    textAlign: "left",
  },
  listContainer: {
    maxWidth: "880px",
    margin: "0 auto",
    textAlign: "left",
  },
  listHeading: {
    color: "#2b95d6",
    fontSize: "24px",
    fontWeight: 500,
    marginTop: 0,
    marginBottom: "14px",
  },
  tableWrap: {
    maxHeight: "340px",
    overflowY: "auto",
    border: "1px solid #cfd6df",
    backgroundColor: "#ffffff",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    fontSize: "14px",
  },
  th: {
    position: "sticky",
    top: 0,
    backgroundColor: "#2b95d6",
    color: "#ffffff",
    textAlign: "left",
    padding: "10px 14px",
    border: "1px solid #48a7e0",
    fontWeight: 600,
  },
  td: {
    padding: "9px 14px",
    border: "1px solid #e0e4e8",
    color: "#222222",
    textAlign: "left",
  },
  emptyTd: {
    padding: "20px",
    textAlign: "center",
    color: "#666666",
  },
  actionBtns: {
    display: "inline-flex",
    alignItems: "center",
    gap: "8px",
  },
  editIconBtn: {
    width: "26px",
    height: "26px",
    borderRadius: "50%",
    border: "none",
    backgroundColor: "#111111",
    color: "#ffffff",
    cursor: "pointer",
    fontSize: "13px",
    lineHeight: 1,
  },
  deleteIconBtn: {
    width: "26px",
    height: "26px",
    borderRadius: "50%",
    border: "none",
    backgroundColor: "#e53935",
    color: "#ffffff",
    cursor: "pointer",
    fontSize: "13px",
    lineHeight: 1,
  },
  bottomBtns: {
    marginTop: "14px",
    display: "flex",
    alignItems: "center",
    gap: "8px",
  },
};
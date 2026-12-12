import React, { useEffect, useState } from "react";
import { Pencil, Trash2, X } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import { api } from "../api/api";
import "../styles/auth/machine_management.css";

const API_BASE = "http://127.0.0.1:8000/api/machines";
const blank = { name: "", functionality: "", capacity: "" };

async function listMachines() {
  if (api && typeof api.machines === "function") {
    return await api.machines();
  }
  const res = await fetch(API_BASE);
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || "Failed to load machines.");
  return Array.isArray(data) ? data : data.machines || [];
}

async function createMachine(payload) {
  if (api && typeof api.addMachine === "function") {
    return await api.addMachine(payload);
  }
  const res = await fetch(API_BASE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || "Failed to add machine.");
  return data;
}

async function editMachine(id, payload) {
  if (api && typeof api.updateMachine === "function") {
    return await api.updateMachine(id, payload);
  }
  const res = await fetch(`${API_BASE}/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || "Failed to update machine.");
  return data;
}

async function removeMachine(id) {
  if (api && typeof api.deleteMachine === "function") {
    return await api.deleteMachine(id);
  }
  const res = await fetch(`${API_BASE}/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.detail || "Failed to delete machine.");
  return data;
}

export function MachineManagement() {
  const [machines, setMachines] = useState([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  async function load() {
    try {
      const rows = await listMachines();
      setMachines(Array.isArray(rows) ? rows : []);
      setError("");
    } catch (e) {
      setError(e.message || "Failed to fetch machines.");
    }
  }

  useEffect(() => {
    load();
  }, []);

  function openAdd() {
    setEditing(null);
    setForm(blank);
    setModal(true);
  }

  function openEdit(machine) {
    navigate(`/machines/${machine.id}/edit`);
  }

  async function submit(e) {
    e.preventDefault();
    try {
      const payload = {
        name: form.name.trim(),
        functionality: form.functionality.trim(),
        capacity: Number(form.capacity),
      };
      if (editing) {
        await editMachine(editing, payload);
        setMessage("Machine updated successfully.");
      } else {
        await createMachine(payload);
        setMessage("Machine added successfully.");
      }
      setModal(false);
      setError("");
      await load();
    } catch (e) {
      setError(e.message || "Operation failed.");
    }
  }

  async function remove(id) {
    if (!window.confirm("Delete this machine?")) return;
    try {
      await removeMachine(id);
      setMessage("Machine deleted successfully.");
      setError("");
      await load();
    } catch (e) {
      setError(e.message || "Failed to delete machine.");
    }
  }

  return (
    <div className="mm-shell">
      <Navbar />
      <section className="mm-page">
        <div className="mm-container">
          <h1 className="mm-title">Machine Details</h1>

          {message && (
            <div className="mm-success-box">
              <span>{message}</span>
              <button
                type="button"
                onClick={() => setMessage("")}
                className="mm-close-msg-btn"
                aria-label="Close message"
              >
                <X size={15} />
              </button>
            </div>
          )}

          {error && <div className="mm-error-box">{error}</div>}

          <div className="mm-table-wrap">
            <table className="mm-table">
              <thead>
                <tr>
                  <th>Machine ID</th>
                  <th>Machine Name</th>
                  <th>Functionality</th>
                  <th>Capacity</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {machines.map((m) => (
                  <tr key={m.id}>
                    <td>{m.id}</td>
                    <td>{m.name}</td>
                    <td>{m.functionality}</td>
                    <td>{m.capacity}</td>
                    <td>
                      <div className="mm-actions">
                        <button
                          type="button"
                          className="mm-edit-btn"
                          title="Edit"
                          onClick={() => openEdit(m)}
                        >
                          <Pencil size={12} />
                        </button>
                        <button
                          type="button"
                          className="mm-delete-btn"
                          title="Delete"
                          onClick={() => remove(m.id)}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {!machines.length && (
                  <tr>
                    <td colSpan={5} className="mm-empty-cell">
                      No machines found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="mm-add-row">
            <button type="button" className="mm-primary-btn" onClick={openAdd}>
              Add Machine
            </button>
          </div>
        </div>

        {modal && (
          <div
            className="mm-modal-backdrop"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setModal(false);
            }}
          >
            <section className="mm-modal-card">
              <div className="mm-modal-head">
                <span>{editing ? "Update Machine" : "Add New Machine"}</span>
                <button
                  type="button"
                  className="mm-modal-close-btn"
                  onClick={() => setModal(false)}
                  aria-label="Close modal"
                >
                  <X size={19} />
                </button>
              </div>

              <form onSubmit={submit}>
                <div className="mm-modal-body">
                  <div className="mm-field-group">
                    <label className="mm-label">Machine Name</label>
                    <input
                      className="mm-input"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="mm-field-group">
                    <label className="mm-label">Functionality</label>
                    <input
                      className="mm-input"
                      value={form.functionality}
                      onChange={(e) =>
                        setForm({ ...form, functionality: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="mm-field-group">
                    <label className="mm-label">Capacity</label>
                    <input
                      type="number"
                      min="1"
                      className="mm-input"
                      value={form.capacity}
                      onChange={(e) =>
                        setForm({ ...form, capacity: e.target.value })
                      }
                      required
                    />
                  </div>
                </div>

                <div className="mm-modal-foot">
                  <button
                    type="button"
                    className="mm-secondary-btn"
                    onClick={() => setModal(false)}
                  >
                    Close
                  </button>
                  <button type="submit" className="mm-primary-btn">
                    {editing ? "Update Machine" : "Add Machine"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </section>
    </div>
  );
}

export function MachineUpdate() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState(blank);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listMachines()
      .then((rows) => {
        const machine = (Array.isArray(rows) ? rows : []).find(
          (row) => String(row.id) === String(id)
        );
        if (!machine) throw new Error("Machine not found.");
        setForm({
          name: machine.name || "",
          functionality: machine.functionality || "",
          capacity: String(machine.capacity ?? ""),
        });
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || "Failed to load machine.");
        setLoading(false);
      });
  }, [id]);

  async function submit(e) {
    e.preventDefault();
    try {
      await editMachine(id, {
        name: form.name.trim(),
        functionality: form.functionality.trim(),
        capacity: Number(form.capacity),
      });
      navigate("/machines");
    } catch (err) {
      setError(err.message || "Failed to update machine.");
    }
  }

  return (
    <div className="mm-shell">
      <Navbar />
      <section className="mm-page">
        <div className="mm-update-card">
          <h1 className="mm-title">Update Machine</h1>
          {loading ? (
            <p>Loading machine details...</p>
          ) : (
            <>
              {error && <div className="mm-error-box">{error}</div>}
              <form onSubmit={submit}>
                <div className="mm-field-group">
                  <label className="mm-label">Machine Name</label>
                  <input
                    className="mm-input"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>

                <div className="mm-field-group">
                  <label className="mm-label">Functionality</label>
                  <input
                    className="mm-input"
                    value={form.functionality}
                    onChange={(e) =>
                      setForm({ ...form, functionality: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="mm-field-group">
                  <label className="mm-label">Capacity</label>
                  <input
                    type="number"
                    min="1"
                    className="mm-input"
                    value={form.capacity}
                    onChange={(e) =>
                      setForm({ ...form, capacity: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="mm-form-buttons">
                  <button type="submit" className="mm-primary-btn">
                    Update Machine
                  </button>
                  <button
                    type="button"
                    className="mm-secondary-btn"
                    onClick={() => navigate("/machines")}
                  >
                    Back to Machines
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

export default MachineManagement;
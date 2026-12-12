import React, { useEffect, useState } from "react";
import { Pencil, Trash2, X } from "lucide-react";
import Navbar from "../components/Navbar";
import { api } from "../api/api";
import "../styles/auth/shift_management.css";

const blankShift = {
  shift_name: "",
  start_time: "",
  end_time: "",
  supervisor: "",
};

const blankAssignment = {
  shift_id: "",
  employee_name: "",
  machine_name: "",
  assignment_date: "",
};

function computeDurationHours(startTime, endTime) {
  if (!startTime || !endTime) return "0.00";
  const [sh, sm] = String(startTime).split(":").map(Number);
  const [eh, em] = String(endTime).split(":").map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return "0.00";

  let startMins = sh * 60 + sm;
  let endMins = eh * 60 + em;
  if (endMins <= startMins) {
    endMins += 24 * 60;
  }
  return ((endMins - startMins) / 60).toFixed(2);
}

function normalizeList(payload, key) {
  if (Array.isArray(payload)) return payload;
  if (payload && Array.isArray(payload[key])) return payload[key];
  if (payload && Array.isArray(payload.data)) return payload.data;
  return [];
}

export default function ShiftManagement() {
  // views: "list" | "add" | "update" | "assign-home" | "assign-supervisor" | "assign-operator"
  const [view, setView] = useState("list");
  const [shifts, setShifts] = useState([]);
  const [supervisors, setSupervisors] = useState([]);
  const [operators, setOperators] = useState([]);
  const [machines, setMachines] = useState([]);

  const [shiftForm, setShiftForm] = useState(blankShift);
  const [editingShiftId, setEditingShiftId] = useState(null);
  const [assignForm, setAssignForm] = useState(blankAssignment);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function loadShifts() {
    try {
      const data = await api.shifts();
      setShifts(normalizeList(data, "shifts"));
      setError("");
    } catch (err) {
      setError(err.message || "Failed to fetch shifts.");
    }
  }

  async function loadOptions() {
    try {
      const [mData, supData, opData] = await Promise.all([
        api.machines ? api.machines().catch(() => []) : Promise.resolve([]),
        api.employees ? api.employees("supervisor").catch(() => []) : Promise.resolve([]),
        api.employees ? api.employees("operator").catch(() => []) : Promise.resolve([]),
      ]);

      setMachines(normalizeList(mData, "machines"));

      const supList = normalizeList(supData, "employees")
        .map((u) => (typeof u === "string" ? u : u.username || u.name || u.employee_name))
        .filter(Boolean);
      const opList = normalizeList(opData, "employees")
        .map((u) => (typeof u === "string" ? u : u.username || u.name || u.employee_name))
        .filter(Boolean);

      setSupervisors(supList.length ? supList : ["Shiny", "Pranathi"]);
      setOperators(opList.length ? opList : ["ravikumar"]);
    } catch {
      setSupervisors(["Shiny", "Pranathi"]);
      setOperators(["ravikumar"]);
    }
  }

  useEffect(() => {
    loadShifts();
    loadOptions();
  }, []);

  function openListView() {
    setError("");
    setEditingShiftId(null);
    setShiftForm(blankShift);
    setView("list");
    loadShifts();
  }

  function openAddView() {
    setError("");
    setMessage("");
    setEditingShiftId(null);
    setShiftForm(blankShift);
    setView("add");
    loadShifts();
  }

  function openUpdateView(shift) {
    setError("");
    setMessage("");
    setEditingShiftId(shift.id);
    setShiftForm({
      shift_name: shift.shift_name || "",
      start_time: String(shift.start_time || "").slice(0, 5),
      end_time: String(shift.end_time || "").slice(0, 5),
      supervisor: shift.supervisor || "",
    });
    setView("update");
  }

  function openAssignSupervisor() {
    setError("");
    setMessage("");
    setAssignForm({
      shift_id: shifts[0]?.id ? String(shifts[0].id) : "",
      employee_name: supervisors[0] || "",
      machine_name: "",
      assignment_date: "",
    });
    setView("assign-supervisor");
  }

  function openAssignOperator() {
    setError("");
    setMessage("");
    setAssignForm({
      shift_id: shifts[0]?.id ? String(shifts[0].id) : "",
      employee_name: operators[0] || "",
      machine_name: machines[0]?.name || "",
      assignment_date: "",
    });
    setView("assign-operator");
  }

  async function handleAddShift(e) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setMessage("");
    try {
      await api.addShift({
        shift_name: shiftForm.shift_name.trim(),
        start_time: shiftForm.start_time,
        end_time: shiftForm.end_time,
        supervisor: shiftForm.supervisor.trim(),
      });
      setShiftForm(blankShift);
      setMessage("Shift added successfully.");
      await loadShifts();
    } catch (err) {
      setError(err.message || "Error adding shift.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateShift(e) {
    e.preventDefault();
    if (!editingShiftId) return;
    setSubmitting(true);
    setError("");
    setMessage("");
    try {
      await api.updateShift(editingShiftId, {
        shift_name: shiftForm.shift_name.trim(),
        start_time: shiftForm.start_time,
        end_time: shiftForm.end_time,
        supervisor: shiftForm.supervisor.trim(),
      });
      setMessage("Shift updated successfully.");
      openListView();
    } catch (err) {
      setError(err.message || "Error updating shift.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteShift(shiftId) {
    if (!window.confirm("Delete this shift?")) return;
    setError("");
    setMessage("");
    try {
      await api.deleteShift(shiftId);
      setMessage("Shift deleted successfully.");
      await loadShifts();
    } catch (err) {
      setError(err.message || "Error deleting shift.");
    }
  }

  async function handleAssignSubmit(e, roleType) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setMessage("");
    try {
      await api.addAssignment({
        shift_id: Number(assignForm.shift_id),
        role_type: roleType,
        employee_name: assignForm.employee_name.trim(),
        machine_name: roleType === "operator" ? assignForm.machine_name.trim() : null,
        assignment_date: assignForm.assignment_date,
      });
      setMessage(
        roleType === "supervisor"
          ? "Supervisor shift assigned successfully."
          : "Operator shift assigned successfully."
      );
      openListView();
    } catch (err) {
      setError(err.message || "Error assigning shift.");
    } finally {
      setSubmitting(false);
    }
  }

  const supervisorOptions = Array.from(
    new Set(
      [
        ...supervisors,
        ...shifts.map((s) => s.supervisor).filter(Boolean),
        shiftForm.supervisor,
      ].filter(Boolean)
    )
  );

  return (
    <div className="sm-shell">
      <Navbar />
      <section className="sm-page">
        <div className="sm-container">
          {message && (
            <div className="sm-success-box">
              <span>{message}</span>
              <button
                type="button"
                className="sm-close-msg-btn"
                onClick={() => setMessage("")}
                aria-label="Close message"
              >
                <X size={15} />
              </button>
            </div>
          )}

          {error && <div className="sm-error-box">{error}</div>}

          {view === "list" && (
            <>
              <h1 className="sm-title">Shift Management</h1>
              <div className="sm-table-wrap">
                <table className="sm-table">
                  <thead>
                    <tr>
                      <th>Shift ID</th>
                      <th>Shift Name</th>
                      <th>Start Time</th>
                      <th>End Time</th>
                      <th>Duration (hrs)</th>
                      <th>Supervisor</th>
                      <th>Update</th>
                      <th>Delete</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shifts.map((s) => (
                      <tr key={s.id}>
                        <td>{s.id}</td>
                        <td>{s.shift_name}</td>
                        <td>{s.start_time}</td>
                        <td>{s.end_time}</td>
                        <td>
                          {Number(
                            s.duration_hours ??
                              computeDurationHours(s.start_time, s.end_time)
                          ).toFixed(2)}
                        </td>
                        <td>{s.supervisor || "-"}</td>
                        <td>
                          <button
                            type="button"
                            className="sm-icon-btn sm-edit-btn"
                            title="Update"
                            onClick={() => openUpdateView(s)}
                          >
                            <Pencil size={12} />
                          </button>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="sm-icon-btn sm-delete-btn"
                            title="Delete"
                            onClick={() => handleDeleteShift(s.id)}
                          >
                            <Trash2 size={12} />
                          </button>
                        </td>
                      </tr>
                    ))}

                    {!shifts.length && (
                      <tr>
                        <td colSpan={8} className="sm-empty-cell">
                          No shifts found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="sm-center-actions">
                <button
                  type="button"
                  className="sm-primary-btn"
                  onClick={openAddView}
                >
                  Add Shift
                </button>
                <button
                  type="button"
                  className="sm-primary-btn"
                  onClick={() => {
                    setError("");
                    setMessage("");
                    setView("assign-home");
                  }}
                >
                  Assign Shift
                </button>
              </div>
            </>
          )}

          {view === "add" && (
            <>
              <div className="sm-card">
                <h1 className="sm-title">Add Shift</h1>
                <form onSubmit={handleAddShift}>
                  <div className="sm-field-group">
                    <label className="sm-label">Shift Name:</label>
                    <input
                      className="sm-input"
                      value={shiftForm.shift_name}
                      onChange={(e) =>
                        setShiftForm({ ...shiftForm, shift_name: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="sm-field-group">
                    <label className="sm-label">Start Time:</label>
                    <input
                      type="time"
                      className="sm-input"
                      value={shiftForm.start_time}
                      onChange={(e) =>
                        setShiftForm({ ...shiftForm, start_time: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="sm-field-group">
                    <label className="sm-label">End Time:</label>
                    <input
                      type="time"
                      className="sm-input"
                      value={shiftForm.end_time}
                      onChange={(e) =>
                        setShiftForm({ ...shiftForm, end_time: e.target.value })
                      }
                      required
                    />
                  </div>

                  <div className="sm-field-group">
                    <label className="sm-label">Supervisor:</label>
                    <select
                      className="sm-select"
                      value={shiftForm.supervisor}
                      onChange={(e) =>
                        setShiftForm({ ...shiftForm, supervisor: e.target.value })
                      }
                      required
                    >
                      <option value="">Select Supervisor</option>
                      {supervisorOptions.map((sup) => (
                        <option key={sup} value={sup}>
                          {sup}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm-form-actions">
                    <button
                      type="submit"
                      className="sm-primary-btn"
                      disabled={submitting}
                    >
                      {submitting ? "Saving..." : "Add Shift"}
                    </button>
                    <button
                      type="button"
                      className="sm-secondary-btn"
                      onClick={openListView}
                    >
                      Back to Shifts
                    </button>
                  </div>
                </form>
              </div>

              <h2 className="sm-section-title">Current Shifts</h2>
              <div className="sm-table-wrap">
                <table className="sm-table">
                  <thead>
                    <tr>
                      <th>Shift Name</th>
                      <th>Start Time</th>
                      <th>End Time</th>
                      <th>Supervisor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shifts.map((s) => (
                      <tr key={s.id}>
                        <td>{s.shift_name}</td>
                        <td>{s.start_time}</td>
                        <td>{s.end_time}</td>
                        <td>{s.supervisor || "-"}</td>
                      </tr>
                    ))}
                    {!shifts.length && (
                      <tr>
                        <td colSpan={4} className="sm-empty-cell">
                          No current shifts available.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {view === "update" && (
            <div className="sm-card">
              <h1 className="sm-title">Update Shift</h1>
              <form onSubmit={handleUpdateShift}>
                <div className="sm-field-group">
                  <label className="sm-label">Shift Name:</label>
                  <input
                    className="sm-input"
                    value={shiftForm.shift_name}
                    onChange={(e) =>
                      setShiftForm({ ...shiftForm, shift_name: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="sm-field-group">
                  <label className="sm-label">Start Time:</label>
                  <input
                    type="time"
                    className="sm-input"
                    value={shiftForm.start_time}
                    onChange={(e) =>
                      setShiftForm({ ...shiftForm, start_time: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="sm-field-group">
                  <label className="sm-label">End Time:</label>
                  <input
                    type="time"
                    className="sm-input"
                    value={shiftForm.end_time}
                    onChange={(e) =>
                      setShiftForm({ ...shiftForm, end_time: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="sm-field-group">
                  <label className="sm-label">Supervisor:</label>
                  <select
                    className="sm-select"
                    value={shiftForm.supervisor}
                    onChange={(e) =>
                      setShiftForm({ ...shiftForm, supervisor: e.target.value })
                    }
                    required
                  >
                    <option value="">Select Supervisor</option>
                    {supervisorOptions.map((sup) => (
                      <option key={sup} value={sup}>
                        {sup}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm-form-actions">
                  <button
                    type="submit"
                    className="sm-primary-btn"
                    disabled={submitting}
                  >
                    {submitting ? "Updating..." : "Update Shift"}
                  </button>
                  <button
                    type="button"
                    className="sm-secondary-btn"
                    onClick={openListView}
                  >
                    Back to Shifts
                  </button>
                </div>
              </form>
            </div>
          )}

          {view === "assign-home" && (
            <div className="sm-small-card">
              <h1 className="sm-title">Shift Management</h1>
              <div className="sm-stack-actions">
                <button
                  type="button"
                  className="sm-primary-btn"
                  onClick={openAssignSupervisor}
                >
                  Assign Supervisor&apos;s Shift
                </button>
                <button
                  type="button"
                  className="sm-primary-btn"
                  onClick={openAssignOperator}
                >
                  Assign Operator&apos;s Shift
                </button>
                <button
                  type="button"
                  className="sm-secondary-btn"
                  onClick={openListView}
                >
                  Back to Shifts
                </button>
              </div>
            </div>
          )}

          {(view === "assign-supervisor" || view === "assign-operator") && (
            <div className="sm-card">
              <h1 className="sm-title">Assign Shift to Employee</h1>
              <form
                onSubmit={(e) =>
                  handleAssignSubmit(
                    e,
                    view === "assign-supervisor" ? "supervisor" : "operator"
                  )
                }
              >
                <div className="sm-field-group">
                  <label className="sm-label">Shift:</label>
                  <select
                    className="sm-select"
                    value={assignForm.shift_id}
                    onChange={(e) =>
                      setAssignForm({ ...assignForm, shift_id: e.target.value })
                    }
                    required
                  >
                    <option value="">Select Shift</option>
                    {shifts.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.shift_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm-field-group">
                  <label className="sm-label">Employee:</label>
                  <select
                    className="sm-select"
                    value={assignForm.employee_name}
                    onChange={(e) =>
                      setAssignForm({
                        ...assignForm,
                        employee_name: e.target.value,
                      })
                    }
                    required
                  >
                    <option value="">Select Employee</option>
                    {(view === "assign-supervisor" ? supervisors : operators).map(
                      (emp) => (
                        <option key={emp} value={emp}>
                          {emp}
                        </option>
                      )
                    )}
                  </select>
                </div>

                {view === "assign-operator" && (
                  <div className="sm-field-group">
                    <label className="sm-label">Machine:</label>
                    <select
                      className="sm-select"
                      value={assignForm.machine_name}
                      onChange={(e) =>
                        setAssignForm({
                          ...assignForm,
                          machine_name: e.target.value,
                        })
                      }
                      required
                    >
                      <option value="">Select a machine</option>
                      {machines.map((m) => (
                        <option key={m.id || m.name} value={m.name}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="sm-field-group">
                  <label className="sm-label">Assignment Date:</label>
                  <input
                    type="date"
                    className="sm-input"
                    value={assignForm.assignment_date}
                    onChange={(e) =>
                      setAssignForm({
                        ...assignForm,
                        assignment_date: e.target.value,
                      })
                    }
                    required
                  />
                </div>

                <div className="sm-form-actions">
                  <button
                    type="submit"
                    className="sm-primary-btn"
                    disabled={submitting}
                  >
                    {submitting ? "Assigning..." : "Assign Shift"}
                  </button>
                  <button
                    type="button"
                    className="sm-secondary-btn"
                    onClick={() => setView("assign-home")}
                  >
                    Back
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
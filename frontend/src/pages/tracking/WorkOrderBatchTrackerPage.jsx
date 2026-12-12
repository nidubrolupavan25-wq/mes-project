import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/Navbar";
import "../../styles/auth/tracking.css";

const API_BASE = "http://localhost:8000/api/tracking";

const ROUTE_MAP = {
  created_work_order: "/tracking/created-work-orders",
  scheduled_work_order: "/tracking/scheduled-work-orders",
  executed_work_order: "/tracking/executed-work-orders",
  ready_for_delivery: "/tracking/ready-for-delivery",
  overview: "/tracking/overview",
  tracker_home: "/tracking",
};

export default function WorkOrderBatchTrackerPage({ onNavigate }) {
  const navigate = useNavigate();
  const [workOrders, setWorkOrders] = useState([]);
  const [batches, setBatches] = useState([]);
  const [trackBy, setTrackBy] = useState("");
  const [selectedWorkOrder, setSelectedWorkOrder] = useState("");
  const [selectedBatch, setSelectedBatch] = useState("");
  const [trackingResult, setTrackingResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let active = true;

    async function loadOptions() {
      try {
        const res = await fetch(`${API_BASE}/tracker-options`);
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;

        setWorkOrders(Array.isArray(data.work_orders) ? data.work_orders : []);
        setBatches(Array.isArray(data.batches) ? data.batches : []);
      } catch (_) {
        // Keep empty options when backend is not reachable
      }
    }

    loadOptions();
    return () => {
      active = false;
    };
  }, []);

  function handleTrackByChange(e) {
    const value = e.target.value;
    setTrackBy(value);
    setSelectedWorkOrder("");
    setSelectedBatch("");
    setTrackingResult(null);
    setErrorMsg("");
  }

  async function handleTrack() {
    setErrorMsg("");
    setTrackingResult(null);

    if (!trackBy) {
      setErrorMsg("Please select Track By (Work Order or Batch).");
      return;
    }

    if (trackBy === "work_order" && !selectedWorkOrder) {
      setErrorMsg("Please select a Work Order.");
      return;
    }

    if (trackBy === "batch" && !selectedBatch) {
      setErrorMsg("Please select a Batch.");
      return;
    }

    setLoading(true);
    try {
      const endpoint =
        trackBy === "work_order"
          ? `${API_BASE}/track/work-order`
          : `${API_BASE}/track/batch`;
      const payload =
        trackBy === "work_order"
          ? { work_order: selectedWorkOrder }
          : { batch_id: selectedBatch };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || data.found === false) {
        setErrorMsg(
          data.message ||
            data.detail ||
            (trackBy === "work_order"
              ? "No records found for the specified Work Order"
              : "No records found for the specified Batch ID")
        );
      } else {
        setTrackingResult({ mode: trackBy, data });
      }
    } catch (_) {
      setErrorMsg("Unable to fetch tracking data right now.");
    } finally {
      setLoading(false);
    }
  }

  function goToRoute(routeKey) {
    if (typeof onNavigate === "function") {
      onNavigate(routeKey);
      return;
    }
    navigate(ROUTE_MAP[routeKey] || "/tracking");
  }

  return (
    <>
      <Navbar />
      <div className="mes-tracker-page">
        <div className="mes-tracker-wrapper">
          <form id="trackingForm" onSubmit={(e) => e.preventDefault()}>
            <div className="mes-field-group">
              <label htmlFor="trackBy" className="mes-field-label">
                Track By:
              </label>
              <select
                className="mes-select-control"
                id="trackBy"
                name="trackBy"
                value={trackBy}
                onChange={handleTrackByChange}
              >
                <option value="">Select</option>
                <option value="work_order">Work Order</option>
                <option value="batch">Batch</option>
              </select>
            </div>

            {trackBy === "work_order" && (
              <div className="mes-field-group" id="workOrderGroup">
                <label htmlFor="workOrder" className="mes-field-label">
                  Work Order:
                </label>
                <select
                  className="mes-select-control"
                  id="workOrder"
                  name="workOrder"
                  value={selectedWorkOrder}
                  onChange={(e) => setSelectedWorkOrder(e.target.value)}
                >
                  <option value="">Select Work Order</option>
                  {workOrders.map((wo) => (
                    <option key={wo} value={wo}>
                      {wo}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {trackBy === "batch" && (
              <div className="mes-field-group" id="batchGroup">
                <label htmlFor="batch" className="mes-field-label">
                  Batch:
                </label>
                <select
                  className="mes-select-control"
                  id="batch"
                  name="batch"
                  value={selectedBatch}
                  onChange={(e) => setSelectedBatch(e.target.value)}
                >
                  <option value="">Select Batch</option>
                  {batches.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              className="mes-track-btn"
              id="trackButton"
              onClick={handleTrack}
              disabled={loading}
            >
              {loading ? "Tracking..." : "Track"}
            </button>
          </form>

          <div className="mes-action-buttons">
            <button
              type="button"
              className="mes-status-btn"
              id="createWorkOrderBtn"
              onClick={() => goToRoute("created_work_order")}
            >
              Created Work Order
            </button>
            <button
              type="button"
              className="mes-status-btn"
              id="scheduleWorkOrderBtn"
              onClick={() => goToRoute("scheduled_work_order")}
            >
              Scheduled Work Order
            </button>
            <button
              type="button"
              className="mes-status-btn"
              id="executeWorkOrderBtn"
              onClick={() => goToRoute("executed_work_order")}
            >
              Executed Work Order
            </button>
            <button
              type="button"
              className="mes-status-btn"
              id="readyForDeliveryBtn"
              onClick={() => goToRoute("ready_for_delivery")}
            >
              Ready for Delivery
            </button>
          </div>

          <div id="resultSection" className="mes-result-section">
            {errorMsg && <p>{errorMsg}</p>}

            {trackingResult && trackingResult.mode === "work_order" && (
              <div>
                <h3>Work Order Details</h3>
                <table className="mes-table">
                  <thead>
                    <tr>
                      <th>Field</th>
                      <th>Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Work Order</td>
                      <td>{trackingResult.data.work_order}</td>
                    </tr>
                    <tr>
                      <td>Overall Quantity</td>
                      <td>{trackingResult.data.overall_quantity}</td>
                    </tr>
                    <tr>
                      <td>Batch Size</td>
                      <td>{trackingResult.data.batch_size}</td>
                    </tr>
                    <tr>
                      <td>No. of Batches</td>
                      <td>{trackingResult.data.num_batches}</td>
                    </tr>
                    <tr>
                      <td>STATUS</td>
                      <td>{trackingResult.data.status}</td>
                    </tr>
                  </tbody>
                </table>

                <h3>Batch Details</h3>
                <table className="mes-table">
                  <thead>
                    <tr>
                      <th>Batch ID</th>
                      <th>Batch Quantity</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(trackingResult.data.batches || []).map((batchRow) => (
                      <tr key={batchRow.batch_id}>
                        <td>{batchRow.batch_id}</td>
                        <td>{batchRow.batch_quantity}</td>
                        <td>{batchRow.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {trackingResult && trackingResult.mode === "batch" && (
              <div>
                <h3>Batch Details</h3>
                <table className="mes-table">
                  <thead>
                    <tr>
                      <th>Field</th>
                      <th>Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Batch ID</td>
                      <td>{trackingResult.data.batch_id}</td>
                    </tr>
                    <tr>
                      <td>Batch Quantity</td>
                      <td>{trackingResult.data.batch_quantity}</td>
                    </tr>
                    <tr>
                      <td>WORK ORDER</td>
                      <td>{trackingResult.data.work_order}</td>
                    </tr>
                    <tr>
                      <td>OVERALL QUANTITY</td>
                      <td>{trackingResult.data.overall_quantity}</td>
                    </tr>
                    <tr>
                      <td>STATUS</td>
                      <td>{trackingResult.data.status}</td>
                    </tr>
                  </tbody>
                </table>

                <h3>Machine Details</h3>
                <table className="mes-table">
                  <thead>
                    <tr>
                      <th>Batch ID</th>
                      <th>Machine Name</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trackingResult.data.machine_details ? (
                      <tr>
                        <td>{trackingResult.data.machine_details.batch_id}</td>
                        <td>
                          {trackingResult.data.machine_details.machine_name ||
                            "Machines not yet assigned"}
                        </td>
                        <td>
                          {trackingResult.data.machine_details.status || "Unknown"}
                        </td>
                      </tr>
                    ) : (
                      <tr>
                        <td colSpan="3">No machine details found</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";

import {
  getWorkOrders,
  deleteWorkOrder,
} from "../../services/workOrderService";
import Navbar from "../../components/Navbar"; // mee actual path batti adjust cheyi

import "../../styles/auth/WorkOrder.css";

function WorkOrderDashboard() {
  const navigate = useNavigate();

  const [workOrders, setWorkOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  const loadWorkOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getWorkOrders();

      const records = Array.isArray(response.data)
        ? response.data
        : response.data?.work_orders || [];

      setWorkOrders(records);
    } catch (err) {
      setError(err.message || "Unable to load work orders");
      setWorkOrders([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkOrders();
  }, [loadWorkOrders]);

  const handleDelete = async (workOrder) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete Work Order ${workOrder}?`
    );

    if (!confirmed) return;

    try {
      await deleteWorkOrder(workOrder);
      window.alert("Work Order deleted successfully!");
      await loadWorkOrders();
    } catch (err) {
      window.alert(err.message);
    }
  };

  const filteredOrders = workOrders.filter((order) =>
    [
      order.work_order,
      order.company_name,
      order.customer_name,
      order.email,
      order.phone,
      order.state,
      order.product,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="wo-page">
      <Navbar />

      <div className="wo-container">
        <h1 className="wo-heading">Work Orders</h1>

        <div className="wo-toolbar">
          <input
            type="text"
            placeholder="Search Work Orders..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="wo-search"
          />

          <button
            type="button"
            className="wo-primary-btn"
            onClick={() => navigate("/workorder/create")}
          >
            Create Work Order
          </button>
        </div>

        {error && <div className="wo-error">{error}</div>}

        <div className="wo-table-wrapper">
          <table className="wo-table">
            <thead>
              <tr>
                <th>Work Order</th>
                <th>Company Name</th>
                <th>Customer Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>State</th>
                <th>Product</th>
                <th>Quantity</th>
                <th>Batch Size</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="10" className="wo-center">
                    Loading Work Orders...
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan="10" className="wo-center">
                    No Work Orders Found
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => (
                  <tr key={order.work_order}>
                    <td>
                      <button
                        type="button"
                        className="wo-link"
                        onClick={() =>
                          navigate(
                            `/workorder/specifications/${encodeURIComponent(
                              order.work_order
                            )}`
                          )
                        }
                      >
                        {order.work_order}
                      </button>
                    </td>

                    <td title={order.company_name}>
                      {order.company_name}
                    </td>
                    <td title={order.customer_name}>
                      {order.customer_name}
                    </td>
                    <td title={order.email}>{order.email}</td>
                    <td>{order.phone}</td>
                    <td>{order.state}</td>
                    <td title={order.product}>{order.product}</td>
                    <td>{order.quantity}</td>
                    <td>{order.batch_size}</td>

                    <td>
                      <div className="wo-actions">
                        <button
                          type="button"
                          className="wo-delete-btn"
                          title="Delete"
                          onClick={() =>
                            handleDelete(order.work_order)
                          }
                        >
                          🗑
                        </button>

                        <button
                          type="button"
                          className="wo-edit-btn"
                          title="Update"
                          onClick={() =>
                            navigate(
                              `/workorder/update/${encodeURIComponent(
                                order.work_order
                              )}`
                            )
                          }
                        >
                          ✏
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default WorkOrderDashboard;
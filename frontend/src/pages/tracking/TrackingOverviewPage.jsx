import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Chart from "chart.js/auto";
import Navbar from "../../components/Navbar";

const API_BASE = "http://localhost:8000/api/tracking";

export default function TrackingOverviewPage() {
  const navigate = useNavigate();
  const [summary, setSummary] = useState({
    total_wo: 0,
    in_progress: 0,
    completed: 0,
  });
  const [oeeData, setOeeData] = useState({
    overall_oee: "N/A",
    segments: [88.66, 88, 95.33],
  });
  const [orderIdInput, setOrderIdInput] = useState("");
  const [orderDetails, setOrderDetails] = useState(null);
  const [orderError, setOrderError] = useState("");

  const barCanvasRef = useRef(null);
  const oeeCanvasRef = useRef(null);
  const barChartInstance = useRef(null);
  const oeeChartInstance = useRef(null);

  useEffect(() => {
    let active = true;

    async function loadOverview() {
      try {
        const res = await fetch(`${API_BASE}/overview`);
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;

        setSummary({
          total_wo: data.total_wo ?? 0,
          in_progress: data.in_progress ?? 0,
          completed: data.completed ?? 0,
        });

        setOeeData({
          overall_oee:
            data.overall_oee !== undefined && data.overall_oee !== null
              ? data.overall_oee
              : "N/A",
          segments:
            Array.isArray(data.oee_segments) && data.oee_segments.length === 3
              ? data.oee_segments
              : [88.66, 88, 95.33],
        });
      } catch (_) {
        // Keep initial safe defaults when backend is not reachable
      }
    }

    loadOverview();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (barChartInstance.current) {
      barChartInstance.current.destroy();
    }
    if (barCanvasRef.current) {
      barChartInstance.current = new Chart(barCanvasRef.current.getContext("2d"), {
        type: "bar",
        data: {
          labels: ["Total WO", "In-progress", "Completed"],
          datasets: [
            {
              label: "Count",
              data: [summary.total_wo, summary.in_progress, summary.completed],
              backgroundColor: [
                "rgba(255, 99, 132, 0.6)",
                "rgba(54, 162, 235, 0.6)",
                "rgba(255, 206, 86, 0.6)",
              ],
              borderColor: [
                "rgba(255, 99, 132, 1)",
                "rgba(54, 162, 235, 1)",
                "rgba(255, 206, 86, 1)",
              ],
              borderWidth: 1,
            },
          ],
        },
        options: {
          scales: {
            y: {
              beginAtZero: true,
            },
          },
        },
      });
    }

    if (oeeChartInstance.current) {
      oeeChartInstance.current.destroy();
    }
    if (oeeCanvasRef.current) {
      oeeChartInstance.current = new Chart(oeeCanvasRef.current.getContext("2d"), {
        type: "doughnut",
        data: {
          labels: ["Available", "Performance", "Quality"],
          datasets: [
            {
              label: "OEE",
              data: oeeData.segments,
              backgroundColor: [
                "rgba(75, 192, 192, 0.6)",
                "rgba(255, 159, 64, 0.6)",
                "rgba(153, 102, 255, 0.6)",
              ],
              borderColor: [
                "rgba(75, 192, 192, 0.6)",
                "rgba(255, 159, 64, 0.6)",
                "rgba(153, 102, 255, 0.6)",
              ],
              borderWidth: 1,
            },
          ],
        },
        options: {
          plugins: {
            legend: {
              display: false,
            },
          },
        },
      });
    }

    return () => {
      if (barChartInstance.current) barChartInstance.current.destroy();
      if (oeeChartInstance.current) oeeChartInstance.current.destroy();
    };
  }, [summary, oeeData]);

  async function handleOrderSearch(e) {
    e.preventDefault();
    const trimmedId = orderIdInput.trim();
    setOrderError("");
    setOrderDetails(null);

    if (!trimmedId) {
      setOrderError("Please enter an Order ID.");
      return;
    }

    try {
      const res = await fetch(
        `${API_BASE}/order/${encodeURIComponent(trimmedId)}`
      );
      if (!res.ok) {
        setOrderError(`No results found for Order ID ${trimmedId}`);
        return;
      }
      const data = await res.json();
      if (!data || !data.id) {
        setOrderError(`No results found for Order ID ${trimmedId}`);
        return;
      }
      setOrderDetails(data);
    } catch (_) {
      setOrderError(`No results found for Order ID ${trimmedId}`);
    }
  }

  return (
    <>
      <Navbar />
      <div style={{ backgroundColor: "#ffffff", color: "#000000", minHeight: "100vh" }}>
        <div
          id="top"
          className="container"
          style={{ maxWidth: "1140px", margin: "0 auto", padding: "185px 24px 40px" }}
        >
          <div style={{ marginBottom: "16px" }}>
            <button
              type="button"
              style={{
                backgroundColor: "#6c757d",
                color: "#ffffff",
                border: "1px solid #6c757d",
                borderRadius: "4px",
                padding: "6px 14px",
                fontSize: "15px",
                cursor: "pointer",
              }}
              onClick={() => navigate("/tracking")}
            >
              Back to Tracker
            </button>
          </div>

          <h2
            style={{
              fontSize: "2rem",
              fontWeight: "bold",
              textAlign: "center",
              backgroundColor: "#00ddfb",
              color: "#ffffff",
              padding: "10px",
              borderRadius: "5px",
              marginBottom: "20px",
            }}
          >
            Tracking
          </h2>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "16px",
            }}
          >
            <div
              style={{
                backgroundColor: "#07f1f0",
                padding: "20px",
                textAlign: "center",
              }}
            >
              <h3>Total WO</h3>
              <p>{summary.total_wo}</p>
            </div>
            <div
              style={{
                backgroundColor: "#07f1f0",
                padding: "20px",
                textAlign: "center",
              }}
            >
              <h3>In-progress</h3>
              <p>{summary.in_progress}</p>
            </div>
            <div
              style={{
                backgroundColor: "#07f1f0",
                padding: "20px",
                textAlign: "center",
              }}
            >
              <h3>Completed</h3>
              <p>{summary.completed}</p>
            </div>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, 1fr)",
              gap: "24px",
              marginTop: "24px",
            }}
          >
            <div>
              <h2
                style={{
                  fontSize: "1.6rem",
                  fontWeight: "bold",
                  textAlign: "center",
                }}
              >
                Bar Graph
              </h2>
              <canvas ref={barCanvasRef} style={{ maxWidth: "100%" }} />
            </div>

            <div style={{ textAlign: "center", width: "250px", margin: "0 auto" }}>
              <canvas
                ref={oeeCanvasRef}
                style={{ width: "250px", height: "250px" }}
              />
              <div
                style={{
                  fontSize: "1.8rem",
                  fontWeight: "bold",
                  color: "#007bff",
                  marginTop: "12px",
                }}
              >
                OEE: {oeeData.overall_oee}%
              </div>
              <div style={{ fontSize: "0.95rem", color: "#666666" }}>
                OEE PERCENTAGE
              </div>
            </div>
          </div>

          <div style={{ marginTop: "40px" }}>
            <h2
              style={{
                fontSize: "1.8rem",
                fontWeight: "bold",
                textAlign: "center",
                backgroundColor: "#00ddfb",
                color: "#ffffff",
                padding: "10px",
                borderRadius: "5px",
                marginBottom: "20px",
              }}
            >
              Order Details
            </h2>

            <form
              onSubmit={handleOrderSearch}
              style={{
                backgroundColor: "#f8f9fa",
                padding: "20px",
                marginBottom: "20px",
              }}
            >
              <label
                htmlFor="orderId"
                style={{
                  fontWeight: "bold",
                  display: "block",
                  marginBottom: "8px",
                }}
              >
                Order ID:
              </label>
              <input
                type="text"
                id="orderId"
                name="orderId"
                value={orderIdInput}
                onChange={(e) => setOrderIdInput(e.target.value)}
                style={{
                  width: "100%",
                  height: "38px",
                  padding: "6px 12px",
                  marginBottom: "10px",
                  border: "1px solid #ced4da",
                  borderRadius: "4px",
                  boxSizing: "border-box",
                }}
              />
              <button
                type="submit"
                style={{
                  backgroundColor: "#0d6efd",
                  color: "#ffffff",
                  border: "1px solid #0d6efd",
                  borderRadius: "4px",
                  padding: "6px 14px",
                  fontSize: "15px",
                  cursor: "pointer",
                }}
              >
                Submit
              </button>
            </form>

            {orderError && <p>{orderError}</p>}

            {orderDetails && (
              <table
                style={{
                  width: "100%",
                  borderCollapse: "collapse",
                  backgroundColor: "#ffffff",
                }}
              >
                <tbody>
                  <tr>
                    <th style={{ padding: "10px", border: "1px solid #dee2e6", textAlign: "left" }}>
                      Order ID
                    </th>
                    <td style={{ padding: "10px", border: "1px solid #dee2e6" }}>
                      {orderDetails.id}
                    </td>
                  </tr>
                  <tr>
                    <th style={{ padding: "10px", border: "1px solid #dee2e6", textAlign: "left" }}>
                      Customer Name
                    </th>
                    <td style={{ padding: "10px", border: "1px solid #dee2e6" }}>
                      {orderDetails.customer_name}
                    </td>
                  </tr>
                  <tr>
                    <th style={{ padding: "10px", border: "1px solid #dee2e6", textAlign: "left" }}>
                      Product Name
                    </th>
                    <td style={{ padding: "10px", border: "1px solid #dee2e6" }}>
                      {orderDetails.product_name}
                    </td>
                  </tr>
                  <tr>
                    <th style={{ padding: "10px", border: "1px solid #dee2e6", textAlign: "left" }}>
                      Status
                    </th>
                    <td style={{ padding: "10px", border: "1px solid #dee2e6" }}>
                      {orderDetails.status}
                    </td>
                  </tr>
                  <tr>
                    <th style={{ padding: "10px", border: "1px solid #dee2e6", textAlign: "left" }}>
                      Estimate Start Time
                    </th>
                    <td style={{ padding: "10px", border: "1px solid #dee2e6" }}>
                      {orderDetails.estimate_start}
                    </td>
                  </tr>
                  <tr>
                    <th style={{ padding: "10px", border: "1px solid #dee2e6", textAlign: "left" }}>
                      Actual Start Time
                    </th>
                    <td style={{ padding: "10px", border: "1px solid #dee2e6" }}>
                      {orderDetails.actual_start}
                    </td>
                  </tr>
                  <tr>
                    <th style={{ padding: "10px", border: "1px solid #dee2e6", textAlign: "left" }}>
                      Estimate End Time
                    </th>
                    <td style={{ padding: "10px", border: "1px solid #dee2e6" }}>
                      {orderDetails.estimate_end}
                    </td>
                  </tr>
                  <tr>
                    <th style={{ padding: "10px", border: "1px solid #dee2e6", textAlign: "left" }}>
                      Actual End Time
                    </th>
                    <td style={{ padding: "10px", border: "1px solid #dee2e6" }}>
                      {orderDetails.actual_end}
                    </td>
                  </tr>
                  <tr>
                    <th style={{ padding: "10px", border: "1px solid #dee2e6", textAlign: "left" }}>
                      Defects
                    </th>
                    <td style={{ padding: "10px", border: "1px solid #dee2e6" }}>
                      {orderDetails.defects}
                    </td>
                  </tr>
                  <tr>
                    <th style={{ padding: "10px", border: "1px solid #dee2e6", textAlign: "left" }}>
                      Quantity Completed
                    </th>
                    <td style={{ padding: "10px", border: "1px solid #dee2e6" }}>
                      {orderDetails.quantity_completed}
                    </td>
                  </tr>
                  <tr>
                    <th style={{ padding: "10px", border: "1px solid #dee2e6", textAlign: "left" }}>
                      Quantity Remaining
                    </th>
                    <td style={{ padding: "10px", border: "1px solid #dee2e6" }}>
                      {orderDetails.quantity_remaining}
                    </td>
                  </tr>
                  <tr>
                    <th style={{ padding: "10px", border: "1px solid #dee2e6", textAlign: "left" }}>
                      Total Quantity
                    </th>
                    <td style={{ padding: "10px", border: "1px solid #dee2e6" }}>
                      {orderDetails.total_quantity}
                    </td>
                  </tr>
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
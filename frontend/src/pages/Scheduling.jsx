import React, { useEffect, useState } from "react";

import { useParams } from "react-router-dom";



import { schedulingService } from "../services/schedulingService";
import Navbar from "../components/Navbar"; // mee actual path batti adjust cheyi (e.g., ../components/Navbar)

import "../styles/auth/Scheduling.css";



export default function Scheduling() {

  const { workOrder: routeWorkOrder } = useParams();



  // PAGE STATE

  const [page, setPage] = useState("home");



  // DATA STATES

  const [workOrders, setWorkOrders] = useState([]);

  const [scheduledIds, setScheduledIds] = useState([]);

  const [shifts, setShifts] = useState([]);



  const [workOrder, setWorkOrder] = useState("");

  const [details, setDetails] = useState(null);

  const [batch, setBatch] = useState(null);



  // BATCH SCHEDULING STATES

  const [shift, setShift] = useState("");

  const [startTime, setStartTime] = useState("");

  const [previousEndTime, setPreviousEndTime] = useState("");



  const [machines, setMachines] = useState([]);



  // SCHEDULED WORK ORDER STATES

  const [scheduledRows, setScheduledRows] = useState([]);

  const [filterWorkOrder, setFilterWorkOrder] = useState("");



  // COMMON STATES

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const [success, setSuccess] = useState("");



  // COMMON API HANDLER

  const run = async (callback) => {

    setError("");

    setSuccess("");

    setLoading(true);



    try {

      return await callback();

    } catch (err) {

      setError(

        err.response?.data?.error ||

          err.response?.data?.message ||

          err.message ||

          "Something went wrong"

      );

      return null;

    } finally {

      setLoading(false);

    }

  };



  // LOAD WORK ORDERS

  useEffect(() => {

    let cancelled = false;



    const loadWorkOrders = async () => {

      try {

        const result = await schedulingService.getWorkOrders();

        if (!cancelled) {

          setWorkOrders(Array.isArray(result) ? result : []);

        }

      } catch (err) {

        if (!cancelled) {

          setError(err.message || "Unable to load work orders.");

        }

      }

    };



    loadWorkOrders();



    return () => {

      cancelled = true;

    };

  }, []);



  // DIRECT WORK ORDER NAVIGATION

  useEffect(() => {

    if (!routeWorkOrder) return;



    let cancelled = false;



    const loadDirectWorkOrder = async () => {

      setLoading(true);

      setError("");

      setSuccess("");



      try {

        const orderId = decodeURIComponent(routeWorkOrder);

        setWorkOrder(orderId);



        const orderDetails = await schedulingService.getWorkOrderDetails(orderId);

        if (cancelled) return;



        if (!orderDetails) {

          throw new Error("Work order details not found.");

        }



        if (orderDetails.low_stock_materials?.length) {

          const stockText = orderDetails.low_stock_materials

            .map((item) => `${item.material_name}: ${item.current_stock}`)

            .join("\n");

          throw new Error(`Insufficient stock:\n${stockText}`);

        }



        setDetails(orderDetails);



        const nextBatch = await schedulingService.getNextBatch(orderId);

        if (cancelled) return;



        if (!nextBatch) {

          setBatch(null);

          setPage("details");

          setError("All batches are already scheduled.");

          return;

        }



        const [shiftRows, previousEnd] = await Promise.all([

          schedulingService.getShifts(),

          schedulingService.getPreviousEndTime(),

        ]);



        if (cancelled) return;



        setShifts(shiftRows || []);

        setPreviousEndTime(previousEnd || "");

        setBatch(nextBatch);

        setShift("");

        setStartTime("");

        setMachines([]);

        setPage("batch");

      } catch (err) {

        if (!cancelled) {

          setError(

            err.response?.data?.error ||

              err.message ||

              "Unable to load scheduling details."

          );

          setPage("details");

        }

      } finally {

        if (!cancelled) {

          setLoading(false);

        }

      }

    };



    loadDirectWorkOrder();



    return () => {

      cancelled = true;

    };

  }, [routeWorkOrder]);



  // SELECT WORK ORDER

  const chooseWorkOrder = async (e) => {

    e.preventDefault();



    if (!workOrder) {

      setError("Please select a Work Order ID.");

      return;

    }



    const data = await run(() =>

      schedulingService.getWorkOrderDetails(workOrder)

    );



    if (!data) return;



    if (data.low_stock_materials?.length) {

      const stockText = data.low_stock_materials

        .map((item) => `${item.material_name}: ${item.current_stock}`)

        .join("\n");

      setError(`Insufficient stock:\n${stockText}`);

      return;

    }



    setDetails(data);

    setBatch(null);

    setMachines([]);

    setPage("details");

  };



  // OPEN BATCH SCHEDULING

  const openBatchScheduling = async () => {

    if (!workOrder) {

      setError("Please select a Work Order.");

      return;

    }



    const next = await run(() =>

      schedulingService.getNextBatch(workOrder)

    );



    if (!next) {

      setError("All batches are already scheduled.");

      return;

    }



    const result = await run(async () => {

      const [shiftRows, previousEnd] = await Promise.all([

        schedulingService.getShifts(),

        schedulingService.getPreviousEndTime(),

      ]);

      return { shiftRows, previousEnd };

    });



    if (!result) return;



    setShifts(result.shiftRows || []);

    setPreviousEndTime(result.previousEnd || "");

    setBatch(next);

    setShift("");

    setStartTime("");

    setMachines([]);

    setPage("batch");

  };



  // LOAD MACHINES + OPERATORS WHEN USER CLICKS THE BUTTON.
  // Explicit loading avoids relying on a useEffect while the user is filling the form.
  const handleLoadMachines = async () => {
    setError("");
    setSuccess("");
    setMachines([]);

    if (!batch?.batch_id) {
      setError("Batch details are missing. Please select a Work Order again.");
      return;
    }

    if (!shift) {
      setError("Please select a Shift.");
      return;
    }

    if (!startTime) {
      setError("Please select Batch Start Date and Time.");
      return;
    }

    if (previousEndTime) {
      const selectedDate = new Date(startTime);
      const previousDate = new Date(previousEndTime);
      if (!Number.isNaN(selectedDate.getTime()) &&
          !Number.isNaN(previousDate.getTime()) &&
          selectedDate < previousDate) {
        setError(`Start time must be after previous scheduled end time: ${previousEndTime.replace("T", " ")}`);
        return;
      }
    }

    const rows = await run(() =>
      schedulingService.getMachines(batch.batch_id, shift, startTime)
    );

    if (!rows) return;

    if (!Array.isArray(rows) || rows.length === 0) {
      setMachines([]);
      setError("No machines found for this batch. Check the batch_orders table.");
      return;
    }

    setMachines(rows);
  };

  // SCHEDULE BATCH

  const submitSchedule = async (e) => {

    e.preventDefault();



    if (!batch?.batch_id) {

      setError("Batch details are missing.");

      return;

    }



    if (!shift || !startTime) {
      setError("Please select Shift and Start Time.");
      return;
    }

    if (!machines.length) {
      setError("Please click Load Machines and verify machine/operator details before scheduling.");
      return;
    }

    const missingOperator = machines.find((item) => !(item.operator || item.employee));
    if (missingOperator) {
      setError(`No operator assigned for machine: ${missingOperator.machine || missingOperator.machine_name || "unknown"}`);
      return;
    }

    const result = await run(() =>

      schedulingService.createSchedule({

        work_order: workOrder,

        batch_id: batch.batch_id,

        shift,

        start_time: startTime,

      })

    );



    if (!result) return;



    setSuccess(result.message || "Schedule created successfully.");



    try {

      const updated = await schedulingService.getWorkOrderDetails(workOrder);

      setDetails(updated);



      const next = await schedulingService.getNextBatch(workOrder);



      if (next) {

        setBatch(next);

        setMachines([]);

        setStartTime("");

        setShift("");

        setPage("batch");

      } else {

        setBatch(null);

        setMachines([]);

        setPage("details");

        setSuccess(

          "All batches for this Work Order have been scheduled successfully."

        );

      }



      const previousEnd = await schedulingService.getPreviousEndTime();

      setPreviousEndTime(previousEnd || "");



      const orders = await schedulingService.getWorkOrders();

      setWorkOrders(orders || []);

    } catch (err) {

      setError(

        err.message || "Schedule saved, but refreshing the details failed."

      );

    }

  };



  // DISPLAY SCHEDULED WORK ORDERS

  const openScheduled = async () => {

    const ids = await run(() =>

      schedulingService.getScheduledWorkOrderIds()

    );



    if (!ids) return;



    setScheduledIds(ids);

    setFilterWorkOrder("");

    setScheduledRows([]);

    setPage("selectScheduled");

  };



  // VIEW SCHEDULED BATCHES

  const viewScheduled = async (e) => {

    e.preventDefault();



    if (!filterWorkOrder) {

      setError("Please select a Work Order.");

      return;

    }



    const rows = await run(() =>

      schedulingService.getScheduledWorkOrders(filterWorkOrder)

    );



    if (rows) {

      setScheduledRows(rows);

      setPage("scheduled");

    }

  };



  // BACK TO WORK ORDER DETAILS

  const backToDetails = () => {

    setError("");

    setSuccess("");

    setMachines([]);

    setPage("details");

  };



  // SCHEDULE NEW WORK ORDER

  const goToNewSchedule = () => {

    setPage("home");

    setError("");

    setSuccess("");

    setWorkOrder("");

    setDetails(null);

    setBatch(null);

    setShift("");

    setStartTime("");

    setPreviousEndTime("");

    setMachines([]);

  };



  // BACK TO HOME

  const goHome = () => {

    setPage("home");

    setError("");

    setSuccess("");

    setDetails(null);

    setBatch(null);

    setMachines([]);

  };



  return (

    <main className="mes-scheduling">
      <Navbar />



      {/* ERROR MESSAGE */}

      {error && <div className="sch-alert sch-error">{error}</div>}



      {/* SUCCESS MESSAGE */}

      {success && <div className="sch-alert sch-success">{success}</div>}



      {/* LOADING */}

      {loading && <div className="sch-loading">Loading...</div>}



      {/* ===================== HOME ===================== */}

      {page === "home" && (

        <section className="sch-card sch-form-card">

          <h2>Scheduling Page</h2>



          <form onSubmit={chooseWorkOrder}>

            <label htmlFor="work_order">Select Work Order ID:</label>



            <select

              id="work_order"

              value={workOrder}

              onChange={(e) => setWorkOrder(e.target.value)}

              required

            >

              <option value="">-- Select Work Order --</option>

              {workOrders.map((order) => (

                <option key={order.work_order} value={order.work_order}>

                  {order.work_order}

                </option>

              ))}

            </select>



            <div className="sch-actions">

              <button className="sch-btn" type="submit" disabled={loading}>

                Submit

              </button>



              <button

                className="sch-btn"

                type="button"

                onClick={openScheduled}

                disabled={loading}

              >

                Display Scheduled Work Orders

              </button>

            </div>

          </form>

        </section>

      )}



      {/* ===================== DETAILS ===================== */}

      {page === "details" && details && (

        <section className="sch-content">

          <h2>Work Order Details</h2>



          <div className="sch-card sch-order-summary">

            <h3>Work Order: {details.work_order}</h3>

            <p>Quantity: {details.quantity}</p>

            <p>Batch Size: {details.batch_size}</p>

            <p>Number of Batches: {details.batch_count}</p>

          </div>



          <h3 className="sch-section-title">Batch Details</h3>



          <div className="sch-table-wrap">

            <table className="sch-table">

              <thead>

                <tr>

                  <th>Batch ID</th>

                  <th>Batch Quantity</th>

                  <th>Status</th>

                </tr>

              </thead>

              <tbody>

                {details.batches?.map((item) => (

                  <tr key={item.batch_id}>

                    <td>{item.batch_id}</td>

                    <td>{item.batch_quantity}</td>

                    <td>

                      {Number(item.is_scheduled)

                        ? "Scheduled"

                        : "Not Yet Scheduled"}

                    </td>

                  </tr>

                ))}



                {!details.batches?.length && (

                  <tr>

                    <td colSpan="3">No batches found.</td>

                  </tr>

                )}

              </tbody>

            </table>

          </div>



          <div style={{ marginTop: "22px" }}>

            <button

              className="sch-btn"

              type="button"

              onClick={openBatchScheduling}

              disabled={loading}

              style={{ width: "auto", minWidth: "180px", padding: "8px 18px" }}

            >

              Schedule Work Order

            </button>

          </div>

        </section>

      )}



      {/* ===================== BATCH SCHEDULING ===================== */}
      {page === "batch" && batch && (
        <section className="sch-original-batch-page">
          {/* Original PHP Work Order summary */}
          <div className="sch-original-order-summary">
            <h3>Work Order Details</h3>
            <p><strong>Quantity:</strong> {details?.quantity ?? "-"}</p>
            <p><strong>Batch Size:</strong> {details?.batch_size ?? "-"}</p>
          </div>

          {/* Original PHP batch cards (not a table) */}
          <h3 className="sch-original-batches-heading">
            Batches for Work Order {workOrder}
          </h3>
          <div className="sch-original-batch-grid">
            {(details?.batches || []).map((item) => {
              const isCurrent = item.batch_id === batch.batch_id;
              const isScheduled = Number(item.is_scheduled) === 1;
              return (
                <article className="sch-original-batch-card" key={item.batch_id}>
                  <h4>Batch ID: {item.batch_id}</h4>
                  <p><strong>Product:</strong> {item.product_name || item.product || details?.product || "-"}</p>
                  <p><strong>Batch Quantity:</strong> {item.batch_quantity ?? item.quantity ?? "-"}</p>
                  <p><strong>Status:</strong> {isScheduled ? "SCHEDULED" : isCurrent ? "NOT YET SCHEDULED" : "NOT YET SCHEDULED"}</p>
                  <p><strong>Expected Delivery:</strong> {item.expected_delivery || item.expected_delivery_date || details?.expected_delivery || "-"}</p>
                </article>
              );
            })}
          </div>

          {/* Original PHP batch scheduling form */}
          <section className="sch-original-schedule-card">
            <h3>Schedule Batch: {batch.batch_id} for Work Order: {workOrder}</h3>
            <form onSubmit={submitSchedule}>
              <div className="sch-original-field sch-original-batch-id-field">
                <label htmlFor="schedule_batch_id">Batch ID:</label>
                <input id="schedule_batch_id" value={batch.batch_id} readOnly />
              </div>

              <div className="sch-original-field">
                <label htmlFor="schedule_shift">Select Shift:</label>
                <select
                  id="schedule_shift"
                  value={shift}
                  onChange={(e) => {
                    setShift(e.target.value);
                    setMachines([]);
                    setError("");
                  }}
                  required
                >
                  <option value="">-- Select Shift --</option>
                  {shifts.map((item) => (
                    <option key={item.shift_id || item.shift_name} value={item.shift_name}>
                      {item.shift_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sch-original-field">
                <label htmlFor="schedule_start_time">Batch Start Time:</label>
                <input
                  id="schedule_start_time"
                  type="datetime-local"
                  value={startTime}
                  min={previousEndTime || undefined}
                  onChange={(e) => {
                    setStartTime(e.target.value);
                    setMachines([]);
                    setError("");
                  }}
                  required
                />
                {previousEndTime && (
                  <p className="sch-previous-end-time">
                    Previous scheduled end time: {previousEndTime.replace("T", " ")}
                  </p>
                )}
              </div>

              <button
                className="sch-btn sch-load-machines-btn"
                type="button"
                onClick={handleLoadMachines}
                disabled={loading || !shift || !startTime}
              >
                Load Machines
              </button>

              {machines.length > 0 && (
                <div className="sch-machine-list">
                  <h4>Machine Details</h4>
                  {machines.map((item, index) => (
                    <div className="sch-machine-row" key={item.machine || item.machine_name || index}>
                      <div><strong>Machine:</strong> {item.machine || item.machine_name || "-"}</div>
                      <div><strong>Timer:</strong> {item.timer} minutes</div>
                      {item.operator ? (
                        <div><strong>Assigned Operator:</strong> {item.operator}</div>
                      ) : (
                        <div className="sch-no-operator">
                          No operator assigned for {item.machine || item.machine_name || "this machine"} on the selected shift and date.
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="sch-original-form-actions">
                <button className="sch-btn" type="submit" disabled={loading}>
                  Schedule Batch
                </button>
                <button className="sch-btn" type="button" onClick={goHome} disabled={loading}>
                  Home
                </button>
              </div>
            </form>
          </section>
        </section>
      )}

      {page === "selectScheduled" && (

        <section className="sch-card sch-form-card">

          <h2>Select Work Order</h2>



          <form onSubmit={viewScheduled}>

            <label htmlFor="scheduled_work_order">Select Work Order:</label>



            <select

              id="scheduled_work_order"

              value={filterWorkOrder}

              onChange={(e) => setFilterWorkOrder(e.target.value)}

              required

            >

              <option value="">-- Select Work Order --</option>

              {scheduledIds.map((item) => (

                <option key={item.work_order} value={item.work_order}>

                  {item.work_order}

                </option>

              ))}

            </select>



            <div className="sch-actions">

              <button className="sch-btn" type="submit" disabled={loading}>

                View Batches

              </button>



              <button

                className="sch-btn"

                type="button"

                onClick={goToNewSchedule}

              >

                Schedule New Work Order

              </button>

            </div>

          </form>

        </section>

      )}



      {/* ===================== SCHEDULED BATCHES ===================== */}

      {page === "scheduled" && (

        <section className="sch-content">

          <h2>Batches for Work Order: {filterWorkOrder}</h2>



          <div className="sch-table-wrap sch-scroll-table">

            <table className="sch-table">

              <thead>

                <tr>

                  <th>Batch ID</th>

                  <th>Batch Size</th>

                  <th>Batch Quantity</th>

                  <th>Product Name</th>

                  <th>Machine Name</th>

                  <th>Status</th>

                  <th>Product ID</th>

                  <th>Shift</th>

                </tr>

              </thead>

              <tbody>

                {scheduledRows.map((row, index) => (

                  <tr key={`${row.batch_id}-${row.machine_name}-${index}`}>

                    <td>{row.batch_id}</td>

                    <td>{row.batch_size}</td>

                    <td>{row.batch_quantity}</td>

                    <td>{row.product_name}</td>

                    <td>{row.machine_name}</td>

                    <td>{row.status}</td>

                    <td>{row.product_id}</td>

                    <td>{row.shift}</td>

                  </tr>

                ))}



                {!scheduledRows.length && (

                  <tr>

                    <td colSpan="8">No scheduled batches found.</td>

                  </tr>

                )}

              </tbody>

            </table>

          </div>



          {/* Matching original PHP button */}

          <div style={{ marginTop: "20px" }}>

            <button

              type="button"

              className="sch-btn"

              style={{ width: "auto", minWidth: "220px", padding: "8px 20px" }}

              onClick={goToNewSchedule}

            >

              Schedule New Work Order

            </button>

          </div>

        </section>

      )}

    </main>

  );

}
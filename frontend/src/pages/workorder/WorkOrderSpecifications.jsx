
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  getWorkOrderSpecifications,
} from "../../services/workOrderService";

import "../../styles/auth/WorkOrder.css";


function WorkOrderSpecifications() {

  const { workOrder } = useParams();
  const navigate = useNavigate();

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // ==========================================
  // LOAD WORK ORDER SPECIFICATIONS
  // ==========================================

  useEffect(() => {

    let cancelled = false;

    const loadSpecifications = async () => {

      try {

        setLoading(true);
        setError("");

        const response =
          await getWorkOrderSpecifications(workOrder);

        // Supports Axios response and direct JSON response
        const payload = response?.data ?? response;

        if (payload?.success === false) {
          throw new Error(
            payload.message || "Unable to load work order details"
          );
        }

        const record = payload?.data ?? payload;

        if (!record || !record.work_order) {
          throw new Error("Work order details not found");
        }

        if (!cancelled) {
          setDetails(record);
        }

      } catch (err) {

        if (!cancelled) {
          setError(
            err.response?.data?.message ||
            err.message ||
            "Unable to load work order specifications"
          );
        }

      } finally {

        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    if (workOrder) {
      loadSpecifications();
    } else {
      setError("Work Order ID is missing");
      setLoading(false);
    }

    return () => {
      cancelled = true;
    };

  }, [workOrder]);


  // ==========================================
  // FORMAT FIELD VALUES
  // ==========================================

  const displayValue = (value) => {

    if (value === null || value === undefined || value === "") {
      return "-";
    }

    return value;
  };


  // ==========================================
  // DOWNLOAD ATTACHMENT
  // ==========================================

  const downloadAttachment = () => {

    if (!details?.attachment) return;

    try {

      const base64 = details.attachment;

      const byteCharacters = atob(base64);

      const byteNumbers = new Array(byteCharacters.length);

      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }

      const byteArray = new Uint8Array(byteNumbers);

      const blob = new Blob(
        [byteArray],
        { type: "application/pdf" }
      );

      const url = URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;
      link.download = `${workOrder}_attachment.pdf`;

      document.body.appendChild(link);
      link.click();

      document.body.removeChild(link);

      URL.revokeObjectURL(url);

    } catch (err) {
      setError("Unable to download attachment");
    }
  };


  // ==========================================
  // WORK ORDER DETAILS FIELDS
  // ==========================================

  const workOrderFields = [

    ["Work Order", details?.work_order],

    ["Company Name", details?.company_name],

    ["Customer Name", details?.customer_name],

    ["Email", details?.email],

    ["Phone", details?.phone],

    ["Client Address", details?.client_address || details?.company_address],

    ["City", details?.city],

    ["State", details?.state],

    ["Zip", details?.zip],

    ["Product", details?.product],

    ["Order Received Date", details?.order_received_date],

    ["Expected Delivery Date", details?.expected_delivery_date],

    ["Quantity", details?.quantity],

    ["Batch Size", details?.batch_size],

  ];


  // ==========================================
  // SPECIFICATION FIELDS
  // ==========================================

  const specificationFields = [

    ["Length USL", details?.length_usl],

    ["Length LSL", details?.length_lsl],

    ["Weight USL", details?.weight_usl],

    ["Weight LSL", details?.weight_lsl],

    ["Diameter USL", details?.diameter_usl],

    ["Diameter LSL", details?.diameter_lsl],

    ["Surface USL", details?.surface_usl],

    ["Surface LSL", details?.surface_lsl],

  ];


  // ==========================================
  // LOADING
  // ==========================================

  if (loading) {

    return (
      <div className="wo-page">
        <div className="wo-form-container">
          Loading Work Order Details...
        </div>
      </div>
    );
  }


  // ==========================================
  // ERROR
  // ==========================================

  if (error) {

    return (
      <div className="wo-page">

        <div className="wo-error">
          {error}
        </div>

        <button
          className="wo-secondary-btn"
          onClick={() => navigate("/workorder")}
        >
          Back
        </button>

      </div>
    );
  }


  // ==========================================
  // MAIN WORK ORDER SPECIFICATIONS PAGE
  // ==========================================

  return (

    <div className="wo-page">

      <div className="wo-form-container">

        <h1>Work Order Details</h1>


        {/* WORK ORDER INFORMATION */}

        <div className="wo-details-table">

          {workOrderFields.map(([label, value]) => (

            <div className="wo-detail-row" key={label}>

              <div className="wo-detail-label">
                {label}
              </div>

              <div className="wo-detail-value">
                {displayValue(value)}
              </div>

            </div>

          ))}

        </div>


        {/* SPECIFICATIONS */}

        <h3 className="wo-section-heading">
          Specifications
        </h3>

        <div className="wo-details-table">

          {specificationFields.map(([label, value]) => (

            <div className="wo-detail-row" key={label}>

              <div className="wo-detail-label">
                {label}
              </div>

              <div className="wo-detail-value">
                {displayValue(value)}
              </div>

            </div>

          ))}

        </div>


        {/* ATTACHMENT */}

        <h3 className="wo-section-heading">
          Attachment
        </h3>

        <div className="wo-details-table">

        
{/* ATTACHMENT */}

        <div className="wo-detail-row">
          <div className="wo-detail-label">
            Attachment
          </div>

          <div className="wo-detail-value wo-attachment-content">
            {details?.attachment
              ? details.attachment
              : "-"}
          </div>
        </div>


        </div>


        {/* BACK BUTTON */}

        <div className="wo-form-buttons">

          <button
            type="button"
            className="wo-secondary-btn"
            onClick={() => navigate("/workorder")}
          >
            Back
          </button>

        </div>

      </div>

    </div>

  );

}

export default WorkOrderSpecifications;

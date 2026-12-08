
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import {
  getWorkOrderDetails,
  updateWorkOrder,
  getWorkOrderProducts,
} from "../../services/workOrderService";

import "../../styles/auth/WorkOrder.css";

const fields = [
  ["Company Name", "company_name"],
  ["Email", "email"],
  ["Phone", "phone"],
  ["Customer Name", "customer_name"],
  ["Reference Name", "reference_name"],
  ["Company Address", "company_address"],
  ["City", "city"],
  ["State/Province", "state"],
  ["Zip/Postal Code", "zip"],
  ["Quantity", "quantity", "number"],
  ["Batch Size", "batch_size", "number"],
  ["Expected Delivery Date", "expected_delivery_date", "date"],
];

const specifications = [
  ["Length USL", "length_usl"],
  ["Weight USL", "weight_usl"],
  ["Diameter USL", "diameter_usl"],
  ["Surface USL", "surface_usl"],
  ["Length LSL", "length_lsl"],
  ["Weight LSL", "weight_lsl"],
  ["Diameter LSL", "diameter_lsl"],
  ["Surface LSL", "surface_lsl"],
];

function UpdateWorkOrder() {
  const { workOrder } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState({});
  const [products, setProducts] = useState([]);
  const [attachment, setAttachment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadDetails();
  }, [workOrder]);

  const loadDetails = async () => {
    try {
      setLoading(true);

      const [orderResponse, productResponse] = await Promise.all([
        getWorkOrderDetails(workOrder),
        getWorkOrderProducts(),
      ]);

      const order =
        orderResponse.data?.work_order ||
        orderResponse.data;

      setForm({
        ...order,
        expected_delivery_date:
          order.expected_delivery_date?.slice(0, 10) || "",
      });

      setProducts(
        productResponse.data?.products ||
        productResponse.data ||
        []
      );

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      const data = new FormData();

      Object.entries(form).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
          data.append(key, value);
        }
      });

      if (attachment) {
        data.append("attachment", attachment);
      }

      await updateWorkOrder(workOrder, data);

      alert("Work Order updated successfully!");

      navigate("/workorder");

    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="wo-page">Loading Work Order...</div>;
  }

  return (
    <div className="wo-page">

      <div className="wo-form-container">

        <h1>Update Work Order</h1>

        {error && <div className="wo-error">{error}</div>}

        <form onSubmit={handleSubmit}>

          <div className="wo-form-group wo-full-width">

            <label>Work Order:</label>

            <input
              value={workOrder}
              disabled
            />

          </div>

          <div className="wo-form-grid">

            {fields.map(([label, name, type = "text"]) => (
              <div className="wo-form-group" key={name}>
                <label>{label}:</label>

                <input
                  type={type}
                  name={name}
                  value={form[name] ?? ""}
                  onChange={handleChange}
                  required
                  step={type === "number" ? "any" : undefined}
                />
              </div>
            ))}

          </div>

          <div className="wo-form-group wo-full-width">

            <label>Select Product:</label>

            <select
              name="product_id"
              value={form.product_id ?? ""}
              onChange={handleChange}
              required
            >
              <option value="">--Select Product--</option>

              {products.map((product) => (
                <option
                  key={product.product_id}
                  value={product.product_id}
                >
                  {product.product_name}
                </option>
              ))}

            </select>

          </div>

          <h3 className="wo-section-heading">Specifications</h3>

          <div className="wo-form-grid">

            {specifications.map(([label, name]) => (
              <div className="wo-form-group" key={name}>
                <label>{label}:</label>

                <input
                  type="number"
                  step="any"
                  name={name}
                  value={form[name] ?? ""}
                  onChange={handleChange}
                />
              </div>
            ))}

          </div>

          <div className="wo-form-group wo-full-width">

            <label>Attach Document:</label>

            <input
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(e) =>
                setAttachment(e.target.files[0] || null)
              }
            />

            {form.attachment && (
              <small>Existing attachment: {form.attachment}</small>
            )}

          </div>

          <div className="wo-form-buttons">

            <button
              type="submit"
              className="wo-primary-btn"
              disabled={saving}
            >
              {saving ? "Updating..." : "Update Work Order"}
            </button>

            <button
              type="button"
              className="wo-secondary-btn"
              onClick={() => navigate("/workorder")}
            >
              Cancel
            </button>

          </div>

        </form>

      </div>

    </div>
  );
}

export default UpdateWorkOrder;

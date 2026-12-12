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

const unwrapData = (response) => {
  let current = response?.data ?? response;
  for (let i = 0; i < 4; i++) {
    if (
      current &&
      typeof current === "object" &&
      "data" in current &&
      current.data !== undefined &&
      current.data !== null
    ) {
      current = current.data;
    } else {
      break;
    }
  }
  return current;
};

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
    let isMounted = true;

    const loadDetails = async () => {
      try {
        setLoading(true);
        setError("");

        const [orderResponse, productResponse] = await Promise.all([
          getWorkOrderDetails(workOrder),
          getWorkOrderProducts(),
        ]);

        const orderPayload = unwrapData(orderResponse);
        const rawOrder =
          orderPayload?.work_order ||
          orderPayload?.workOrder ||
          orderPayload?.order ||
          (Array.isArray(orderPayload) ? orderPayload[0] : orderPayload) ||
          {};

        const productPayload = unwrapData(productResponse);
        const productList = Array.isArray(productPayload)
          ? productPayload
          : productPayload?.products || [];

        if (!isMounted) return;

        setProducts(productList);

        let resolvedProductId =
          rawOrder.product_id !== undefined && rawOrder.product_id !== null
            ? String(rawOrder.product_id)
            : "";

        if (!resolvedProductId && rawOrder.product && productList.length > 0) {
          const matchedProduct = productList.find(
            (item) =>
              String(item.product_name || item.name || "")
                .trim()
                .toLowerCase() ===
              String(rawOrder.product).trim().toLowerCase()
          );
          if (matchedProduct) {
            resolvedProductId = String(
              matchedProduct.product_id ?? matchedProduct.id ?? ""
            );
          }
        }

        const rawDate =
          rawOrder.expected_delivery_date || rawOrder.delivery_date || "";
        const formattedDate =
          typeof rawDate === "string" && rawDate.length >= 10
            ? rawDate.slice(0, 10)
            : "";

        setForm({
          ...rawOrder,
          work_order: rawOrder.work_order || workOrder || "",
          company_address:
            rawOrder.company_address ?? rawOrder.client_address ?? "",
          product_id: resolvedProductId,
          expected_delivery_date: formattedDate,
        });
      } catch (err) {
        if (isMounted) {
          setError(
            err?.response?.data?.message ||
              err?.message ||
              "Unable to load work order details."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    if (workOrder) {
      loadDetails();
    } else {
      setLoading(false);
      setError("Work order ID is missing.");
    }

    return () => {
      isMounted = false;
    };
  }, [workOrder]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => {
      const updated = {
        ...previous,
        [name]: value,
      };

      if (name === "product_id") {
        const selected = products.find(
          (item) => String(item.product_id ?? item.id) === String(value)
        );
        updated.product = selected?.product_name ?? selected?.name ?? "";
      }

      return updated;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);
      setError("");

      const payload = new FormData();

      Object.entries(form).forEach(([key, value]) => {
        if (key === "attachment" || key === "work_order") return;
        if (value !== null && value !== undefined) {
          payload.append(key, value);
        }
      });

      if (attachment) {
        payload.append("attachment", attachment);
      }

      await updateWorkOrder(workOrder, payload);

      window.alert("Work Order updated successfully!");
      navigate("/workorder");
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to update work order."
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="wo-page">
        <div className="wo-form-container">Loading Work Order...</div>
      </div>
    );
  }

  return (
    <div className="wo-page">
      <div
        className="wo-form-container"
        style={{ maxWidth: "820px", padding: "16px 20px" }}
      >
        <h1 style={{ marginBottom: "12px", fontSize: "21px" }}>
          Update Work Order
        </h1>

        {error && <div className="wo-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div
            className="wo-form-group wo-full-width"
            style={{ marginBottom: "8px" }}
          >
            <label htmlFor="work_order">Work Order:</label>
            <input
              id="work_order"
              value={form.work_order || workOrder || ""}
              disabled
            />
          </div>

          <div className="wo-form-grid" style={{ gap: "8px 12px" }}>
            {fields.map(([label, name, type = "text"]) => (
              <div
                className="wo-form-group"
                key={name}
                style={{ marginBottom: "6px" }}
              >
                <label htmlFor={name}>{label}:</label>
                <input
                  id={name}
                  type={type}
                  name={name}
                  value={form[name] ?? ""}
                  onChange={handleChange}
                  required={name !== "reference_name"}
                  step={type === "number" ? "any" : undefined}
                />
              </div>
            ))}
          </div>

          <div
            className="wo-form-group wo-full-width"
            style={{ marginBottom: "8px" }}
          >
            <label htmlFor="product_id">Select Product:</label>
            <select
              id="product_id"
              name="product_id"
              value={form.product_id ?? ""}
              onChange={handleChange}
              required
            >
              <option value="">--Select Product--</option>
              {products.map((product) => {
                const pid = String(product.product_id ?? product.id);
                const pname = product.product_name ?? product.name;
                return (
                  <option key={pid} value={pid}>
                    {pname}
                  </option>
                );
              })}
            </select>
          </div>

          <h3
            className="wo-section-heading"
            style={{ margin: "10px 0 8px", fontSize: "15px" }}
          >
            Specifications
          </h3>

          <div className="wo-form-grid" style={{ gap: "8px 12px" }}>
            {specifications.map(([label, name]) => (
              <div
                className="wo-form-group"
                key={name}
                style={{ marginBottom: "6px" }}
              >
                <label htmlFor={name}>{label}:</label>
                <input
                  id={name}
                  type="number"
                  step="any"
                  name={name}
                  value={form[name] ?? ""}
                  onChange={handleChange}
                />
              </div>
            ))}
          </div>

          <div
            className="wo-form-group wo-full-width"
            style={{ marginTop: "6px", marginBottom: "10px" }}
          >
            <label htmlFor="attachment">Attach Document:</label>
            <input
              id="attachment"
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(e) => setAttachment(e.target.files?.[0] || null)}
            />

            {form.attachment && (
              <small>Existing attachment stored in database</small>
            )}
          </div>

          <div className="wo-form-buttons" style={{ marginTop: "10px" }}>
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
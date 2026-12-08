
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  createWorkOrder,
  getWorkOrderProducts,
} from "../../services/workOrderService";

import "../../styles/auth/WorkOrder.css";

const initialForm = {
  company_name: "",
  email: "",
  phone: "",
  reference_name: "",
  customer_name: "",
  company_address: "",
  city: "",
  state: "",
  zip: "",
  quantity: "",
  batch_size: "",
  expected_delivery_date: "",
  product_id: "",
  product: "",
  length_usl: "",
  weight_usl: "",
  diameter_usl: "",
  surface_usl: "",
  length_lsl: "",
  weight_lsl: "",
  diameter_lsl: "",
  surface_lsl: "",
};

function CreateWorkOrder() {
  const navigate = useNavigate();

  const [form, setForm] = useState(initialForm);
  const [products, setProducts] = useState([]);
  const [attachment, setAttachment] = useState(null);
  const [loading, setLoading] = useState(false);
  const [productsLoading, setProductsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadProducts = async () => {
      try {
        setProductsLoading(true);
        setError("");

        const response = await getWorkOrderProducts();

        const records = Array.isArray(response.data)
          ? response.data
          : response.data?.products || [];

        setProducts(records);
      } catch (err) {
        setError(
          "Unable to load products: " + err.message
        );
      } finally {
        setProductsLoading(false);
      }
    };

    loadProducts();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === "product_id") {
      const selectedProduct = products.find(
        (item) => String(item.product_id) === String(value)
      );

      setForm((previous) => ({
        ...previous,
        product_id: value,
        product: selectedProduct?.product_name || "",
      }));

      return;
    }

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

//   const handleAttachment = (e) => {
//     const file = e.target.files?.[0] || null;

//     if (file && !file.name.toLowerCase().endsWith(".pdf")) {
//       setError("Only PDF documents are allowed.");
//       e.target.value = "";
//       setAttachment(null);
//       return;
//     }

//     setError("");
//     setAttachment(file);
//   };

const handleAttachment = (e) => {
  const file = e.target.files?.[0] || null;

  setError("");
  setAttachment(file);
};
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.product_id || !form.product) {
      setError("Please select a product.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data = new FormData();

      Object.entries(form).forEach(([key, value]) => {
        data.append(key, value ?? "");
      });

      if (attachment) {
        data.append("attachment", attachment);
      }

      await createWorkOrder(data);

      window.alert("Work Order created successfully!");
      navigate("/workorder");
    } catch (err) {
      setError(err.message || "Unable to create work order");
    } finally {
      setLoading(false);
    }
  };

  const renderInput = (
    label,
    name,
    type = "text",
    placeholder = "",
    span = ""
  ) => (
    <div className={`wo-form-group ${span}`} key={name}>
      <label htmlFor={name}>{label}</label>

      <input
        id={name}
        type={type}
        name={name}
        value={form[name]}
        onChange={handleChange}
        placeholder={placeholder}
        required
        step={type === "number" ? "any" : undefined}
        min={type === "number" ? "0" : undefined}
      />
    </div>
  );

  const renderSpecification = (label, name) => (
    <div className="wo-form-group" key={name}>
      <label htmlFor={name}>{label}</label>

      <input
        id={name}
        type="number"
        name={name}
        value={form[name]}
        onChange={handleChange}
        step="any"
      />
    </div>
  );

  return (
    <div className="wo-page wo-original-page">
      <div className="wo-form-container wo-original-form">

        <h1>Create Work Order</h1>

        {error && (
          <div className="wo-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>

          {/* CUSTOMER DETAILS */}

          <div className="wo-form-grid wo-original-grid">

            {renderInput(
              "Company Name",
              "company_name",
              "text",
              "",
              "wo-span-2"
            )}

            {renderInput("Email", "email", "email")}

            {renderInput(
              "Phone",
              "phone",
              "tel",
              "e.g., 1234567890"
            )}

            {renderInput(
              "Reference Name",
              "reference_name",
              "text",
              "",
              "wo-span-2"
            )}

            {renderInput(
              "Company Address",
              "company_address",
              "text",
              "",
              "wo-span-2"
            )}

            {renderInput("City", "city")}

            {renderInput("State/Province", "state")}

            {renderInput(
              "Zip/Postal Code",
              "zip",
              "text",
              "e.g., 123456"
            )}

            {renderInput("Quantity", "quantity", "number")}

            {renderInput("Batch Size", "batch_size", "number")}

            {renderInput(
              "Expected Delivery Date",
              "expected_delivery_date",
              "date",
              "",
              "wo-span-2"
            )}

          </div>

          {/* PRODUCT */}

          <div className="wo-form-group wo-full-width wo-product-field">

            <label htmlFor="product_id">
              Select Product:
            </label>

            <select
              id="product_id"
              name="product_id"
              value={form.product_id}
              onChange={handleChange}
              required
              disabled={productsLoading || products.length === 0}
            >
              <option value="">
                {productsLoading
                  ? "Loading products..."
                  : products.length === 0
                  ? "No products available"
                  : "--Select Product--"}
              </option>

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

          {/* SPECIFICATIONS */}

          <h3 className="wo-section-heading">
            Specifications
          </h3>

          <div className="wo-form-grid wo-specification-grid">

            {renderSpecification("Length USL", "length_usl")}

            {renderSpecification("Weight USL", "weight_usl")}

            {renderSpecification("Diameter USL", "diameter_usl")}

            {renderSpecification("Surface USL", "surface_usl")}

            {renderSpecification("Length LSL", "length_lsl")}

            {renderSpecification("Weight LSL", "weight_lsl")}

            {renderSpecification("Diameter LSL", "diameter_lsl")}

            {renderSpecification("Surface LSL", "surface_lsl")}

          </div>

          {/* ATTACHMENT */}

          <div className="wo-attachment-row">

            <label htmlFor="attachment">
              Attach Document:
            </label>

            <input
              id="attachment"
              type="file"
              accept= "*/*"
              onChange={handleAttachment}
            />

          </div>

          {/* BUTTONS */}

          <div className="wo-form-buttons wo-original-buttons">

            <button
              type="submit"
              className="wo-primary-btn"
              disabled={loading || productsLoading}
            >
              {loading ? "Creating..." : "Create Work Order"}
            </button>

            <button
              type="button"
              className="wo-primary-btn"
              onClick={() => navigate("/workorder")}
            >
              Display Work Order
            </button>

          </div>

        </form>
      </div>
    </div>
  );
}

export default CreateWorkOrder;

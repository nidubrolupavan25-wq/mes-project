
import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  getProducts,
  getRecipeDetails,
  updateRecipe,
} from "../../services/recipeService";

import "../../styles/auth/recipe_management.css";

function UpdateRecipe() {
  const { productId: routeProductId } = useParams();

  const [products, setProducts] = useState([]);
  const [productId, setProductId] = useState(
    routeProductId || ""
  );

  const [product, setProduct] = useState({
    product_name: "",
    product_quantity: "",
  });

  const [materials, setMaterials] = useState([]);
  const [instructions, setInstructions] = useState([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  // ==========================================
  // NORMALIZE API RESPONSE
  // ==========================================

  const normalizeResponse = (response) => {
    let data = response?.data ?? response;

    while (
      data?.data &&
      !data?.product &&
      typeof data.data === "object"
    ) {
      data = data.data;
    }

    return data;
  };

  // ==========================================
  // LOAD PRODUCTS
  // ==========================================

  useEffect(() => {
    const loadProducts = async () => {
      try {
        const response = await getProducts();
        const data = normalizeResponse(response);

        const list = Array.isArray(data)
          ? data
          : data?.products || [];

        setProducts(list);
      } catch (err) {
        console.error(err);
        setError(err.message || "Unable to load products.");
      }
    };

    loadProducts();
  }, []);

  // ==========================================
  // LOAD RECIPE DETAILS
  // ==========================================

  const loadRecipe = async (id) => {
    if (!id) {
      setProductId("");
      setProduct({
        product_name: "",
        product_quantity: "",
      });
      setMaterials([]);
      setInstructions([]);
      setError("");
      setSuccess(false);
      return;
    }

    try {
      setLoading(true);
      setError("");
      setSuccess(false);

      setProductId(String(id));

      const response = await getRecipeDetails(id);
      const data = normalizeResponse(response);

      if (!data?.product) {
        throw new Error("Recipe details not found.");
      }

      // Product details
      setProduct({
        product_name:
          data.product.product_name ??
          data.product.name ??
          "",

        product_quantity:
          data.product.product_quantity ??
          data.product.quantity ??
          "",
      });

      // Material details
      setMaterials(
        (data.materials || []).map((item) => ({
          material_name:
            item.material_name ?? item.name ?? "",

          material_code:
            item.material_code ?? item.code ?? "",

          material_quantity_per_product:
            item.material_quantity_per_product ??
            item.quantity_per_product ??
            item.material_quantity ??
            item.quantity ??
            "",
        }))
      );

      // Instruction details
      setInstructions(
        (data.instructions || []).map((item) => ({
          instructions:
            item.instructions ??
            item.instruction ??
            "",

          machine:
            item.machine ??
            item.machine_name ??
            "",

          temperature:
            item.temperature ?? "",

          timer:
            item.timer ??
            item.time ??
            "",
        }))
      );
    } catch (err) {
      console.error("Recipe loading error:", err);
      setError(err.message || "Unable to load recipe.");
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // PRODUCT SELECTION
  // ==========================================

  const handleProductSelect = (e) => {
    loadRecipe(e.target.value);
  };

  // ==========================================
  // PRODUCT CHANGE
  // ==========================================

  const handleProductChange = (field, value) => {
    setProduct((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // ==========================================
  // MATERIAL CHANGE
  // ==========================================

  const handleMaterialChange = (index, field, value) => {
    setMaterials((prev) =>
      prev.map((item, i) =>
        i === index
          ? { ...item, [field]: value }
          : item
      )
    );
  };

  // ==========================================
  // INSTRUCTION CHANGE
  // ==========================================

  const handleInstructionChange = (
    index,
    field,
    value
  ) => {
    setInstructions((prev) =>
      prev.map((item, i) =>
        i === index
          ? { ...item, [field]: value }
          : item
      )
    );
  };

  // ==========================================
  // UPDATE RECIPE
  // ==========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    if (!productId) {
      setError("Please select a product.");
      return;
    }

    if (
      !product.product_name.trim() ||
      product.product_quantity === ""
    ) {
      setError("Please enter all product details.");
      return;
    }

    if (!materials.length) {
      setError("At least one material is required.");
      return;
    }

    if (!instructions.length) {
      setError("At least one instruction is required.");
      return;
    }

    // Validate materials
    for (let i = 0; i < materials.length; i++) {
      const item = materials[i];

      if (
        !item.material_name.trim() ||
        !item.material_code.trim() ||
        item.material_quantity_per_product === ""
      ) {
        setError(
          `Please complete all fields for Material ${i + 1}.`
        );
        return;
      }
    }

    // Validate instructions
    for (let i = 0; i < instructions.length; i++) {
      const item = instructions[i];

      if (
        !item.instructions.trim() ||
        !item.machine.trim() ||
        item.temperature === "" ||
        item.timer === ""
      ) {
        setError(
          `Please complete all fields for Instruction ${i + 1}.`
        );
        return;
      }
    }

    // Original PHP form field structure
    const payload = {
      product_id: productId,
      product_name: product.product_name,
      product_quantity: product.product_quantity,

      material_name: materials.map(
        (item) => item.material_name
      ),

      material_code: materials.map(
        (item) => item.material_code
      ),

      material_quantity_per_product: materials.map(
        (item) => item.material_quantity_per_product
      ),

      instructions: instructions.map(
        (item) => item.instructions
      ),

      machine: instructions.map(
        (item) => item.machine
      ),

      temperature: instructions.map(
        (item) => item.temperature
      ),

      timer: instructions.map(
        (item) => item.timer
      ),
    };

    try {
      setSaving(true);

      const response = await updateRecipe(
        productId,
        payload
      );

      if (response?.success === false) {
        throw new Error(
          response.message || "Update failed."
        );
      }

      setSuccess(true);
    } catch (err) {
      console.error("Update recipe error:", err);

      setError(
        err.message || "Unable to update recipe."
      );
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // CLOSE POPUP
  // ==========================================

  const closePopup = () => {
    setSuccess(false);
  };

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="recipe-page">

      {/* NAVBAR */}

      <div className="recipe-navbar">
        <Link to="/recipe-management">
          Home
        </Link>

        <Link to="/recipe-management/create">
          Create Recipe
        </Link>

        <Link to="/recipe-management/update">
          Update Recipe
        </Link>
      </div>

      {/* MAIN CONTAINER */}

      <div className="recipe-container recipe-details-container">

        <h1 className="recipe-title">
          Update Recipe
        </h1>

        {error && (
          <div className="recipe-error">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>

          {/* SELECT PRODUCT */}

          <div className="recipe-form-group">

            <label htmlFor="product_id">
              Select Product:
            </label>

            <select
              id="product_id"
              name="product_id"
              value={productId}
              onChange={handleProductSelect}
              required
            >
              <option value="">
                --Select Product--
              </option>

              {products.map((item) => (
                <option
                  key={item.product_id}
                  value={item.product_id}
                >
                  {item.product_name}
                </option>
              ))}
            </select>

          </div>

          {loading && (
            <div className="recipe-loading">
              Loading recipe details...
            </div>
          )}

          {!loading && productId && (
            <>

              {/* PRODUCT DETAILS */}

              <div className="recipe-section">

                <h3>Product Details</h3>

                <div className="recipe-form-group">

                  <label htmlFor="product_name">
                    Product Name:
                  </label>

                  <input
                    type="text"
                    id="product_name"
                    name="product_name"
                    value={product.product_name}
                    onChange={(e) =>
                      handleProductChange(
                        "product_name",
                        e.target.value
                      )
                    }
                    required
                  />

                </div>

                <div className="recipe-form-group">

                  <label htmlFor="product_quantity">
                    Product Quantity:
                  </label>

                  <input
                    type="number"
                    id="product_quantity"
                    name="product_quantity"
                    step="0.01"
                    value={product.product_quantity}
                    onChange={(e) =>
                      handleProductChange(
                        "product_quantity",
                        e.target.value
                      )
                    }
                    required
                  />

                </div>

              </div>

              {/* MATERIALS */}

              <div className="recipe-section">

                <h3>Materials</h3>

                {materials.map((item, index) => (
                  <div
                    className="recipe-form-group"
                    key={index}
                  >

                    <label htmlFor={`material_name_${index}`}>
                      Material Name:
                    </label>

                    <input
                      type="text"
                      id={`material_name_${index}`}
                      name="material_name[]"
                      value={item.material_name}
                      onChange={(e) =>
                        handleMaterialChange(
                          index,
                          "material_name",
                          e.target.value
                        )
                      }
                      required
                    />

                    <label htmlFor={`material_code_${index}`}>
                      Material Code:
                    </label>

                    <input
                      type="text"
                      id={`material_code_${index}`}
                      name="material_code[]"
                      value={item.material_code}
                      onChange={(e) =>
                        handleMaterialChange(
                          index,
                          "material_code",
                          e.target.value
                        )
                      }
                      required
                    />

                    <label
                      htmlFor={`material_quantity_${index}`}
                    >
                      Material Quantity Per Product:
                    </label>

                    <input
                      type="number"
                      id={`material_quantity_${index}`}
                      name="material_quantity_per_product[]"
                      step="0.01"
                      value={
                        item.material_quantity_per_product
                      }
                      onChange={(e) =>
                        handleMaterialChange(
                          index,
                          "material_quantity_per_product",
                          e.target.value
                        )
                      }
                      required
                    />

                  </div>
                ))}

              </div>

              {/* INSTRUCTIONS */}

              <div className="recipe-section">

                <h3>Instructions</h3>

                {instructions.map((item, index) => (
                  <div
                    className="recipe-form-group"
                    key={index}
                  >

                    <label htmlFor={`instructions_${index}`}>
                      Instructions:
                    </label>

                    <textarea
                      id={`instructions_${index}`}
                      name="instructions[]"
                      rows="3"
                      value={item.instructions}
                      onChange={(e) =>
                        handleInstructionChange(
                          index,
                          "instructions",
                          e.target.value
                        )
                      }
                      required
                    />

                    <label htmlFor={`machine_${index}`}>
                      Machine:
                    </label>

                    <input
                      type="text"
                      id={`machine_${index}`}
                      name="machine[]"
                      value={item.machine}
                      onChange={(e) =>
                        handleInstructionChange(
                          index,
                          "machine",
                          e.target.value
                        )
                      }
                      required
                    />

                    <label htmlFor={`temperature_${index}`}>
                      Temperature:
                    </label>

                    <input
                      type="number"
                      id={`temperature_${index}`}
                      name="temperature[]"
                      step="0.01"
                      value={item.temperature}
                      onChange={(e) =>
                        handleInstructionChange(
                          index,
                          "temperature",
                          e.target.value
                        )
                      }
                      required
                    />

                    <label htmlFor={`timer_${index}`}>
                      Timer:
                    </label>

                    <input
                      type="number"
                      id={`timer_${index}`}
                      name="timer[]"
                      value={item.timer}
                      onChange={(e) =>
                        handleInstructionChange(
                          index,
                          "timer",
                          e.target.value
                        )
                      }
                      required
                    />

                  </div>
                ))}

              </div>

              {/* UPDATE BUTTON */}

              <div className="recipe-form-actions">

                <button
                  type="submit"
                  className="recipe-primary-button"
                  disabled={saving}
                >
                  {saving ? "Updating..." : "Update Recipe"}
                </button>

              </div>

            </>
          )}

        </form>

      </div>

      {/* SUCCESS POPUP */}

      {success && (
        <>
          <div
            className="overlay"
            style={{
              display: "block",
              position: "fixed",
              inset: 0,
              background: "rgba(0,0,0,0.5)",
              zIndex: 999,
            }}
          />

          <div
            className="popup"
            style={{
              display: "block",
              position: "fixed",
              top: "50%",
              left: "50%",
              transform: "translate(-50%, -50%)",
              background: "white",
              padding: "20px",
              boxShadow: "0 0 10px rgba(0,0,0,0.1)",
              zIndex: 1000,
              minWidth: "280px",
            }}
          >

            <h2>Success</h2>

            <p>
              The recipe has been successfully updated.
            </p>

            <button
              type="button"
              className="close-btn"
              onClick={closePopup}
            >
              Close
            </button>

          </div>
        </>
      )}

    </div>
  );
}

export default UpdateRecipe;


import React, { useEffect, useState } from "react";
import "../../styles/auth/recipe_management.css";

import {
  getAvailableProducts,
  getProductDetails,
  getMaterials,
  getMachines,
  createRecipe,
} from "../../services/recipeService";

const emptyMaterial = () => ({
  material_name: "",
  material_quantity: "",
});

const emptyInstruction = () => ({
  instruction: "",
  machine_name: "",
  temperature: "",
  time: "",
});

// Normalize API dropdown responses
const getList = (response, key) => {
  if (Array.isArray(response)) return response;

  if (Array.isArray(response?.data)) return response.data;

  if (Array.isArray(response?.[key])) return response[key];

  if (Array.isArray(response?.data?.[key])) {
    return response.data[key];
  }

  return [];
};

const getResponseData = (response) => {
  return response?.data?.data ?? response?.data ?? response;
};

function CreateRecipe() {
  const [products, setProducts] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [machines, setMachines] = useState([]);

  const [product, setProduct] = useState({});
  const [productId, setProductId] = useState("");

  const [materialRows, setMaterialRows] = useState([
    emptyMaterial(),
  ]);

  const [instructionRows, setInstructionRows] = useState([
    emptyInstruction(),
  ]);

  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // --------------------------------------------------
  // LOAD PRODUCTS, MATERIALS AND MACHINES
  // --------------------------------------------------

  useEffect(() => {
    const loadDropdowns = async () => {
      try {
        const [productResponse, materialResponse, machineResponse] =
          await Promise.all([
            getAvailableProducts(),
            getMaterials(),
            getMachines(),
          ]);

        setProducts(getList(productResponse, "products"));
        setMaterials(getList(materialResponse, "materials"));
        setMachines(getList(machineResponse, "machines"));
      } catch (error) {
        console.error("Dropdown loading error:", error);

        setErrorMessage(
          error.message || "Unable to load dropdown data."
        );
      }
    };

    loadDropdowns();
  }, []);

  // --------------------------------------------------
  // FETCH PRODUCT DETAILS
  // --------------------------------------------------

  const handleProductChange = async (id) => {
    setProductId(id);
    setProduct({});
    setErrorMessage("");

    if (!id) return;

    try {
      const response = await getProductDetails(id);
      const result = getResponseData(response);

      const productData =
        result?.product ||
        result?.product_details ||
        result;

      if (!productData || !productData.product_id) {
        throw new Error("Product details not found.");
      }

      setProduct(productData);
    } catch (error) {
      console.error("Product details error:", error);

      setErrorMessage(
        error.message || "Unable to load product details."
      );
    }
  };

  // --------------------------------------------------
  // MATERIAL FUNCTIONS
  // --------------------------------------------------

  const updateMaterial = (index, field, value) => {
    setMaterialRows((rows) =>
      rows.map((row, i) =>
        i === index ? { ...row, [field]: value } : row
      )
    );

    setErrorMessage("");
  };

  const addMaterial = () => {
    setMaterialRows((rows) => [
      ...rows,
      emptyMaterial(),
    ]);
  };

  const removeMaterial = (index) => {
    setMaterialRows((rows) => {
      if (rows.length === 1) {
        return [emptyMaterial()];
      }

      return rows.filter((_, i) => i !== index);
    });

    setErrorMessage("");
  };

  // --------------------------------------------------
  // INSTRUCTION FUNCTIONS
  // --------------------------------------------------

  const updateInstruction = (index, field, value) => {
    setInstructionRows((rows) =>
      rows.map((row, i) =>
        i === index ? { ...row, [field]: value } : row
      )
    );

    setErrorMessage("");
  };

  const addInstruction = () => {
    setInstructionRows((rows) => [
      ...rows,
      emptyInstruction(),
    ]);
  };

  const removeInstruction = (index) => {
    setInstructionRows((rows) => {
      if (rows.length === 1) {
        return [emptyInstruction()];
      }

      return rows.filter((_, i) => i !== index);
    });

    setErrorMessage("");
  };

  // --------------------------------------------------
  // VALIDATE MATERIALS
  // --------------------------------------------------

  const validateMaterials = () => {
    const validRows = [];

    for (let i = 0; i < materialRows.length; i++) {
      const row = materialRows[i];

      const name = String(row.material_name || "").trim();
      const quantity = String(row.material_quantity ?? "").trim();

      // Ignore completely empty additional rows
      if (!name && !quantity) continue;

      if (!name || !quantity) {
        return {
          valid: false,
          message: `Please complete Material ${i + 1}.`,
        };
      }

      const numericQuantity = Number(quantity);

      if (
        !Number.isFinite(numericQuantity) ||
        numericQuantity < 0
      ) {
        return {
          valid: false,
          message: `Please enter a valid quantity for Material ${i + 1}.`,
        };
      }

      validRows.push({
        material_name: name,
        material_quantity: quantity,
      });
    }

    if (validRows.length === 0) {
      return {
        valid: false,
        message: "At least one material is required.",
      };
    }

    return {
      valid: true,
      data: validRows,
    };
  };

  // --------------------------------------------------
  // VALIDATE INSTRUCTIONS
  // --------------------------------------------------

  const validateInstructions = () => {
    const validRows = [];

    for (let i = 0; i < instructionRows.length; i++) {
      const row = instructionRows[i];

      const instruction = String(row.instruction || "").trim();
      const machine = String(row.machine_name || "").trim();
      const temperature = String(row.temperature ?? "").trim();
      const time = String(row.time ?? "").trim();

      // Ignore completely empty additional rows
      if (!instruction && !machine && !temperature && !time) {
        continue;
      }

      if (!instruction || !machine || !temperature || !time) {
        return {
          valid: false,
          message: `Please complete Instruction ${i + 1}.`,
        };
      }

      if (
        !Number.isFinite(Number(temperature)) ||
        !Number.isFinite(Number(time)) ||
        Number(time) < 0
      ) {
        return {
          valid: false,
          message: `Please enter valid temperature and time for Instruction ${i + 1}.`,
        };
      }

      validRows.push({
        instruction,
        machine_name: machine,
        temperature,
        time,
      });
    }

    if (validRows.length === 0) {
      return {
        valid: false,
        message: "At least one instruction is required.",
      };
    }

    return {
      valid: true,
      data: validRows,
    };
  };

  // --------------------------------------------------
  // CREATE RECIPE
  // --------------------------------------------------

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setErrorMessage("");

    if (!productId) {
      setErrorMessage("Please select a product.");
      return;
    }

    const materialValidation = validateMaterials();

    if (!materialValidation.valid) {
      setErrorMessage(materialValidation.message);
      return;
    }

    const instructionValidation = validateInstructions();

    if (!instructionValidation.valid) {
      setErrorMessage(instructionValidation.message);
      return;
    }

    const validMaterials = materialValidation.data;
    const validInstructions = instructionValidation.data;

    // FormData compatible with the original PHP form
    const formData = new FormData();

    // Product details
    formData.append("product_id", productId);

    formData.append(
      "product_name",
      product.product_name || ""
    );

    formData.append(
      "product_code",
      product.product_code || ""
    );

    formData.append(
      "product_type",
      product.product_type || ""
    );

    formData.append(
      "product_type_code",
      product.product_type_code || ""
    );

    formData.append(
      "product_quantity",
      product.product_quantity ?? ""
    );

    formData.append(
      "product_measures",
      product.product_measures || ""
    );

    // ------------------------------------------------
    // MATERIALS
    // Send both JSON and PHP-style array fields.
    // ------------------------------------------------

    formData.append(
      "materials",
      JSON.stringify(validMaterials)
    );

    validMaterials.forEach((row) => {
      formData.append(
        "material_name[]",
        row.material_name
      );

      formData.append(
        "material_quantity[]",
        row.material_quantity
      );
    });

    // ------------------------------------------------
    // INSTRUCTIONS
    // Send both JSON and PHP-style array fields.
    // ------------------------------------------------

    formData.append(
      "instructions",
      JSON.stringify(validInstructions)
    );

    validInstructions.forEach((row) => {
      formData.append(
        "instruction[]",
        row.instruction
      );

      formData.append(
        "machine_name[]",
        row.machine_name
      );

      formData.append(
        "temperature[]",
        row.temperature
      );

      formData.append(
        "time[]",
        row.time
      );
    });

    try {
      setLoading(true);

      const response = await createRecipe(formData);

      const result = getResponseData(response);

      if (
        result?.success === false ||
        result?.status === "error"
      ) {
        throw new Error(
          result.message ||
          result.error ||
          "Unable to create recipe."
        );
      }

      // Show success only after successful API response
      setShowSuccess(true);

      setErrorMessage("");
    } catch (error) {
      console.error("Create Recipe Error:", error);

      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        error.message ||
        "Unable to create recipe.";

      setErrorMessage(message);
    } finally {
      setLoading(false);
    }
  };

  // --------------------------------------------------
  // CLOSE SUCCESS POPUP
  // --------------------------------------------------

  const closePopup = () => {
    setShowSuccess(false);

    // Reset form after successful creation
    setProductId("");
    setProduct({});
    setMaterialRows([emptyMaterial()]);
    setInstructionRows([emptyInstruction()]);
  };

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div className="recipe-page">

      {/* NAVBAR */}

      <nav className="recipe-navbar">
        <a href="/recipe-management">Home</a>

        <a href="/recipe-management/create">
          Create Recipe
        </a>

        <a href="/recipe-management/update">
          Update Recipe
        </a>
      </nav>

      {/* MAIN CONTAINER */}

      <div className="recipe-container">

        <h1 className="recipe-title">
          Create Recipe
        </h1>

        <form onSubmit={handleSubmit}>

          {/* PRODUCT DETAILS */}

          <section className="recipe-section">

            <h2>Product Details</h2>

            <div className="recipe-form-group">

              <label htmlFor="product_select">
                Select Product:
              </label>

              <select
                id="product_select"
                value={productId}
                onChange={(e) =>
                  handleProductChange(e.target.value)
                }
                required
              >
                <option value="">
                  Select a product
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

            {/* PRODUCT DETAILS - HIDDEN FIELDS */}

            <input
              type="hidden"
              name="product_id"
              value={productId}
              readOnly
            />

            <input
              type="hidden"
              name="product_name"
              value={product.product_name || ""}
              readOnly
            />

            <input
              type="hidden"
              name="product_code"
              value={product.product_code || ""}
              readOnly
            />

            <input
              type="hidden"
              name="product_type"
              value={product.product_type || ""}
              readOnly
            />

            <input
              type="hidden"
              name="product_type_code"
              value={product.product_type_code || ""}
              readOnly
            />

            <input
              type="hidden"
              name="product_quantity"
              value={product.product_quantity ?? ""}
              readOnly
            />

            <input
              type="hidden"
              name="product_measures"
              value={product.product_measures || ""}
              readOnly
            />

          </section>

          {/* MATERIALS */}

          <section
            className="recipe-section"
            style={{ marginTop: "25px" }}
          >

            <h2>Materials</h2>

            <div id="materials-section">

              {materialRows.map((row, index) => (
                <div
                  className="recipe-dynamic-card"
                  key={index}
                >

                  <select
                    className="material_name"
                    name="material_name[]"
                    value={row.material_name}
                    onChange={(e) =>
                      updateMaterial(
                        index,
                        "material_name",
                        e.target.value
                      )
                    }
                  >
                    <option value="">
                      Select
                    </option>

                    {materials.map((m) => {
                      const name = m.name ?? m.material_name;

                      return (
                        <option
                          key={
                            m.id ??
                            m.material_code ??
                            name
                          }
                          value={name}
                        >
                          {name}
                        </option>
                      );
                    })}

                  </select>

                  <input
                    type="number"
                    name="material_quantity[]"
                    placeholder="Quantity per product"
                    step="any"
                    min="0"
                    value={row.material_quantity}
                    onChange={(e) =>
                      updateMaterial(
                        index,
                        "material_quantity",
                        e.target.value
                      )
                    }
                  />

                  <button
                    type="button"
                    className="recipe-remove-button"
                    onClick={() => removeMaterial(index)}
                  >
                    Remove Material
                  </button>

                </div>
              ))}

            </div>

            <button
              type="button"
              id="add-material-button"
              className="recipe-secondary-button"
              onClick={addMaterial}
            >
              Add Material
            </button>

          </section>

          {/* INSTRUCTIONS */}

          <section
            className="recipe-section"
            style={{ marginTop: "25px" }}
          >

            <h2>Instructions</h2>

            <div id="instructions-section">

              {instructionRows.map((row, index) => (
                <div
                  className="recipe-dynamic-card"
                  key={index}
                >

                  <textarea
                    name="instruction[]"
                    placeholder="Instruction"
                    value={row.instruction}
                    onChange={(e) =>
                      updateInstruction(
                        index,
                        "instruction",
                        e.target.value
                      )
                    }
                  />

                  <select
                    className="machine_name"
                    name="machine_name[]"
                    value={row.machine_name}
                    onChange={(e) =>
                      updateInstruction(
                        index,
                        "machine_name",
                        e.target.value
                      )
                    }
                  >
                    <option value="">
                      Select
                    </option>

                    {machines.map((m) => {
                      const name = m.name ?? m.machine_name;

                      return (
                        <option
                          key={
                            m.id ??
                            m.machine_id ??
                            name
                          }
                          value={name}
                        >
                          {name}
                        </option>
                      );
                    })}

                  </select>

                  <input
                    type="number"
                    name="temperature[]"
                    placeholder="Temperature"
                    step="any"
                    value={row.temperature}
                    onChange={(e) =>
                      updateInstruction(
                        index,
                        "temperature",
                        e.target.value
                      )
                    }
                  />

                  <input
                    type="number"
                    name="time[]"
                    placeholder="Time"
                    step="any"
                    min="0"
                    value={row.time}
                    onChange={(e) =>
                      updateInstruction(
                        index,
                        "time",
                        e.target.value
                      )
                    }
                  />

                  <button
                    type="button"
                    className="recipe-remove-button"
                    onClick={() => removeInstruction(index)}
                  >
                    Remove Instruction
                  </button>

                </div>
              ))}

            </div>

            <button
              type="button"
              id="add-instruction-button"
              className="recipe-secondary-button"
              onClick={addInstruction}
            >
              Add Instruction
            </button>

          </section>

          {/* ERROR MESSAGE */}

          {errorMessage && (
            <div className="recipe-error-message" role="alert">
              {errorMessage}
            </div>
          )}

          {/* SUBMIT BUTTON */}

          <div className="recipe-form-actions">

            <button
              type="submit"
              disabled={loading}
            >
              {loading ? "Creating..." : "Create Recipe"}
            </button>

          </div>

        </form>

      </div>

      {/* SUCCESS POPUP */}

      {showSuccess && (
        <>
          <div className="overlay" />

          <div className="popup">
            <p>Recipe created successfully!</p>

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

export default CreateRecipe;

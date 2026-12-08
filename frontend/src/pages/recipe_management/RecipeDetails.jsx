
import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getRecipeDetails } from "../../services/recipeService";
import "../../styles/auth/recipe_management.css";

function RecipeDetails() {
  const { productId } = useParams();

  const [product, setProduct] = useState({});
  const [materials, setMaterials] = useState([]);
  const [instructions, setInstructions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDetails = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await getRecipeDetails(productId);

        // Flask response: { success: true, data: {...} }
        const result = response?.data?.product
          ? response.data
          : response?.data?.data?.product
          ? response.data.data
          : response?.product
          ? response
          : null;

        if (!result) {
          throw new Error("Invalid recipe details response");
        }

        setProduct(result.product || {});
        setMaterials(result.materials || []);
        setInstructions(result.instructions || []);

      } catch (err) {
        console.error("Recipe details error:", err);
        setError(err.message || "Unable to load recipe details");
      } finally {
        setLoading(false);
      }
    };

    if (productId) loadDetails();
  }, [productId]);

  return (
    <div className="recipe-page">
{/* 
      <nav className="recipe-navbar">
        <Link to="/recipe-management">Home</Link>
        <Link to="/recipe-management/create">Create Recipe</Link>
        <Link to="/recipe-management/update">Update Recipe</Link>
      </nav> */}

      <div className="recipe-container recipe-details-container">

        <h1 className="recipe-title">Product Details</h1>

        {loading ? (
          <p className="recipe-loading">Loading product details...</p>
        ) : error ? (
          <div className="recipe-error">{error}</div>
        ) : (
          <>
            <section className="recipe-section">
              <h2>Product Information</h2>

              <table className="recipe-table">
                <tbody>
                  <tr><th>Product ID</th><td>{product.product_id}</td></tr>
                  <tr><th>Product Name</th><td>{product.product_name}</td></tr>
                  <tr><th>Product Code</th><td>{product.product_code}</td></tr>
                  <tr><th>Product Type</th><td>{product.product_type}</td></tr>
                  <tr><th>Product Type Code</th><td>{product.product_type_code}</td></tr>
                  <tr><th>Quantity</th><td>{product.product_quantity}</td></tr>
                  <tr><th>Measures</th><td>{product.product_measures}</td></tr>
                  <tr><th>Model</th><td>{product.model}</td></tr>
                </tbody>
              </table>
            </section>

            <section className="recipe-section">
              <h2>Recipe Instructions</h2>

              <div className="recipe-table-wrapper">
                <table className="recipe-table">
                  <thead>
                    <tr>
                      <th>S.No</th>
                      <th>Instructions</th>
                      <th>Machine</th>
                      <th>Temperature</th>
                      <th>Timer</th>
                    </tr>
                  </thead>

                  <tbody>
                    {instructions.length > 0 ? (
                      instructions.map((item, index) => (
                        <tr key={item.id || index}>
                          <td>{index + 1}</td>
                          <td className="recipe-instruction-cell">
                            {item.instructions || "-"}
                          </td>
                          <td>{item.machine || "-"}</td>
                          <td>{item.temperature ?? "-"}</td>
                          <td>{item.timer ?? "-"}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="5">No instructions found</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="recipe-section">
              <h2>Recipe Materials</h2>

              <div className="recipe-table-wrapper">
                <table className="recipe-table">
                  <thead>
                    <tr>
                      <th>S.No</th>
                      <th>Material Name</th>
                      <th>Material Code</th>
                      <th>Quantity per Product</th>
                    </tr>
                  </thead>

                  <tbody>
                    {materials.length > 0 ? (
                      materials.map((item, index) => (
                        <tr key={item.id || index}>
                          <td>{index + 1}</td>
                          <td>{item.material_name || "-"}</td>
                          <td>{item.material_code || "-"}</td>
                          <td>
                            {item.material_quantity_per_product ?? "-"}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="4">No materials found</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <div className="recipe-form-actions">
              <Link
                to="/recipe-management"
                className="recipe-cancel-button"
              >
                Back to Recipe List
              </Link>

              <Link
                to={`/recipe-management/update/${productId}`}
                className="recipe-primary-button"
              >
                Update Recipe
              </Link>
            </div>
          </>
        )}

      </div>
    </div>
  );
}

export default RecipeDetails;

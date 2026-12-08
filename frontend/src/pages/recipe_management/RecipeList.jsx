import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  getRecipes,
  deleteRecipe,
} from "../../services/recipeService";
import "../../styles/auth/recipe_management.css";

function RecipeList() {
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadRecipes = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getRecipes();

      // Backend response: { success: true, data: [...] }
      const products = Array.isArray(response?.data)
        ? response.data
        : Array.isArray(response?.recipes)
        ? response.recipes
        : Array.isArray(response)
        ? response
        : [];

      setRecipes(products);
    } catch (err) {
      console.error("Error loading recipes:", err);
      setError(err.message || "Unable to load products.");
      setRecipes([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecipes();
  }, []);

  const handleDelete = async (productId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this recipe?"
    );

    if (!confirmed) return;

    try {
      await deleteRecipe(productId);
      alert("Recipe deleted successfully.");
      await loadRecipes();
    } catch (err) {
      console.error("Delete recipe error:", err);
      alert(err.message || "Unable to delete recipe.");
    }
  };

  return (
    <div className="recipe-page">
      {/* <nav className="recipe-navbar">
        <Link to="/recipe-management">Home</Link>
        <Link to="/recipe-management/create">Create Recipe</Link>
        <Link to="/recipe-management/update">Update Recipe</Link>
      </nav> */}

      <div className="recipe-container recipe-list-container">
        <h1 className="recipe-title">Product Recipe List</h1>

        {error && <div className="recipe-error">{error}</div>}

        {loading ? (
          <p>Loading products...</p>
        ) : (
          <div className="recipe-table-wrapper">
            <table className="recipe-table">
              <thead>
                <tr>
                  <th>Product ID</th>
                  <th>Product Name</th>
                  <th>Product Code</th>
                  <th>Product Type</th>
                  <th>Product Type Code</th>
                  <th>Quantity</th>
                  <th>Measures</th>
                  <th>Model</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {recipes.length > 0 ? (
                  recipes.map((item) => (
                    <tr key={item.product_id}>
                      <td>{item.product_id}</td>

                      <td>
                        <Link
                          to={`/recipe-management/details/${item.product_id}`}
                        >
                          {item.product_name}
                        </Link>
                      </td>

                      <td>{item.product_code || "-"}</td>
                      <td>{item.product_type || "-"}</td>
                      <td>{item.product_type_code || "-"}</td>
                      <td>{item.product_quantity ?? "-"}</td>
                      <td>{item.product_measures || "-"}</td>
                      <td>{item.model || "-"}</td>

                      <td className="recipe-actions">
                        <Link
                          to={`/recipe-management/update/${item.product_id}`}
                          title="Update Recipe"
                        >
                          <span className="recipe-edit-icon">✎</span>
                        </Link>

                        <button
                          type="button"
                          className="recipe-delete-icon"
                          title="Delete Recipe"
                          onClick={() => handleDelete(item.product_id)}
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="9">No products found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        <div className="recipe-button-area">
          <Link
            to="/recipe-management/create"
            className="recipe-primary-button"
          >
            Create Recipe
          </Link>
        </div>
      </div>
    </div>
  );
}

export default RecipeList;
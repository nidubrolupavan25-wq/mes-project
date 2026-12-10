
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:8000"
).replace(/\/+$/, "");

// ==================================================
// COMMON API REQUEST FUNCTION
// ==================================================

async function request(endpoint, options = {}) {
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...options.headers,
  };

  // FormData: browser automatically sets multipart boundary.
  // JSON: set Content-Type to application/json.
  if (options.body && !isFormData) {
    headers["Content-Type"] =
      headers["Content-Type"] || "application/json";
  }

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch (error) {
    console.error("Recipe API Network Error:", error);

    throw new Error(
      "Unable to connect to the server. Please check whether Flask backend is running."
    );
  }

  let data = {};

  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok || data.success === false) {
    throw new Error(
      data.message ||
        data.error ||
        `Request failed with status ${response.status}`
    );
  }

  return data;
}

// ==================================================
// 1. GET ALL RECIPES
// ==================================================

export const getRecipes = () => {
  return request("/api/recipes");
};

// ==================================================
// 2. GET PRODUCTS HAVING RECIPES
// ==================================================

export const getProducts = () => {
  return request("/api/recipes/products");
};

// ==================================================
// 3. GET AVAILABLE PRODUCTS
// ==================================================

export const getAvailableProducts = () => {
  return request("/api/recipes/products/available");
};

// ==================================================
// 4. GET MATERIALS
// ==================================================

export const getMaterials = () => {
  return request("/api/recipes/materials");
};

// ==================================================
// 5. GET MACHINES
// ==================================================

export const getMachines = () => {
  return request("/api/recipes/machines");
};

// ==================================================
// 6. GET INDIVIDUAL PRODUCT DETAILS
// ==================================================

export const getProductDetails = (productId) => {
  if (!productId) {
    throw new Error("Product ID is required.");
  }

  return request(
    `/api/recipes/product/${encodeURIComponent(productId)}`
  );
};

// ==================================================
// 7. GET PRODUCT RECIPE DETAILS
// ==================================================

export const getRecipeDetails = (productId) => {
  if (!productId) {
    throw new Error("Product ID is required.");
  }

  return request(
    `/api/recipes/${encodeURIComponent(productId)}`
  );
};

// ==================================================
// 8. CREATE RECIPE
// ==================================================

export const createRecipe = (formData) => {
  if (!(formData instanceof FormData)) {
    throw new Error("Create Recipe requires FormData.");
  }

  return request("/api/recipes", {
    method: "POST",
    body: formData,
  });
};

// ==================================================
// 9. UPDATE RECIPE
// ==================================================

export const updateRecipe = (productId, payload) => {
  if (!productId) {
    throw new Error("Product ID is required.");
  }

  return request(
    `/api/recipes/${encodeURIComponent(productId)}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    }
  );
};

// ==================================================
// 10. DELETE RECIPE
// ==================================================

export const deleteRecipe = (productId) => {
  if (!productId) {
    throw new Error("Product ID is required.");
  }

  return request(
    `/api/recipes/${encodeURIComponent(productId)}`,
    {
      method: "DELETE",
    }
  );
};

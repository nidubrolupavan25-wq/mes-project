async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || "Request failed");
  }
  return data;
}

export const productApi = {
  // Product Types
  getProductTypes: () => request("/api/product-types"),
  createProductType: (payload) =>
    request("/api/product-types", { method: "POST", body: JSON.stringify(payload) }),
  updateProductType: (serialNo, payload) =>
    request(`/api/product-types/${serialNo}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteProductType: (serialNo) =>
    request(`/api/product-types/${serialNo}`, { method: "DELETE" }),

  // Products
  getProducts: () => request("/api/products"),
  getProductById: (productId) => request(`/api/products/${productId}`),
  createProduct: (payload) =>
    request("/api/products", { method: "POST", body: JSON.stringify(payload) }),
  updateProduct: (productId, payload) =>
    request(`/api/products/${productId}`, { method: "PUT", body: JSON.stringify(payload) }),
  deleteProduct: (productId) =>
    request(`/api/products/${productId}`, { method: "DELETE" }),
};
import { useEffect, useState } from "react";
import { Link, Route, Routes, useNavigate, useParams } from "react-router-dom";
import { productApi } from "../../api/productApi";
import Navbar from "../../components/Navbar";

const styles = {
  page: {
    minHeight: "100vh",
    backgroundColor: "#f8f9fa",
    padding: "24px 16px 40px",
    boxSizing: "border-box",
    fontFamily: "Arial, sans-serif",
  },
  card: {
    maxWidth: 920,
    margin: "8px auto 0",
    padding: 24,
    backgroundColor: "#ffffff",
    borderRadius: 6,
    boxShadow: "0 2px 10px rgba(0,0,0,0.08)",
    fontFamily: "Arial, sans-serif",
  },
  heading: {
    color: "#3498db",
    borderBottom: "2px solid #3498db",
    paddingBottom: 10,
    marginBottom: 20,
  },
  btn: {
    display: "inline-block",
    backgroundColor: "#3498db",
    color: "#fff",
    padding: "8px 16px",
    borderRadius: 4,
    border: "none",
    textDecoration: "none",
    fontWeight: "bold",
    cursor: "pointer",
  },
  btnDanger: {
    backgroundColor: "#e74c3c",
    color: "#fff",
    padding: "5px 10px",
    borderRadius: 4,
    border: "none",
    cursor: "pointer",
    marginLeft: 6,
  },
  btnSecondary: {
    backgroundColor: "#2980b9",
    color: "#fff",
    padding: "5px 10px",
    borderRadius: 4,
    border: "none",
    textDecoration: "none",
    cursor: "pointer",
  },
  input: {
    width: "100%",
    padding: "8px 10px",
    marginTop: 4,
    marginBottom: 14,
    borderRadius: 4,
    border: "1px solid #ccc",
    boxSizing: "border-box",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    marginTop: 12,
    backgroundColor: "#fff",
  },
  th: {
    backgroundColor: "#3498db",
    color: "#fff",
    padding: 10,
    textAlign: "left",
    border: "1px solid #dee2e6",
  },
  td: {
    padding: 10,
    border: "1px solid #dee2e6",
  },
};

function extractList(payload, keys = []) {
  if (Array.isArray(payload)) return payload;
  if (payload && typeof payload === "object") {
    for (const key of keys) {
      if (Array.isArray(payload[key])) return payload[key];
    }
    if (Array.isArray(payload.data)) return payload.data;
  }
  return [];
}

function extractSingle(payload) {
  if (payload && typeof payload === "object" && !Array.isArray(payload)) {
    if (payload.data && typeof payload.data === "object" && !Array.isArray(payload.data)) {
      return payload.data;
    }
  }
  return payload;
}

export function CatalogHome() {
  return (
    <div style={{ ...styles.card, maxWidth: 560, textAlign: "center" }}>
      <h1 style={{ color: "#3498db", marginBottom: 24 }}>Product Catalog</h1>
      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <Link to="/product-catalogue/products" style={styles.btn}>Product</Link>
        <Link to="/product-catalogue/product-types" style={styles.btn}>Product Type</Link>
      </div>
    </div>
  );
}

export function ProductList() {
  const [products, setProducts] = useState([]);
  const [error, setError] = useState("");

  const loadProducts = () => {
    setError("");
    productApi
      .getProducts()
      .then((res) => setProducts(extractList(res, ["products"])))
      .catch((e) => {
        setError(e.message);
        setProducts([]);
      });
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const onDelete = async (productId) => {
    if (!window.confirm("Are you sure you want to delete this product?")) return;
    try {
      await productApi.deleteProduct(productId);
      loadProducts();
    } catch (e) {
      alert(e.message);
    }
  };

  const safeProducts = Array.isArray(products) ? products : [];

  return (
    <div style={styles.card}>
      <h2 style={styles.heading}>Product List</h2>
      {error && <p style={{ color: "red" }}>{error}</p>}
      <div style={{ maxHeight: 360, overflowY: "auto" }}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Product ID</th>
              <th style={styles.th}>Product Name</th>
              <th style={styles.th}>Product Code</th>
              <th style={styles.th}>Product Type</th>
              <th style={styles.th}>Model</th>
              <th style={styles.th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {safeProducts.length === 0 ? (
              <tr><td colSpan="6" style={styles.td}>No products found</td></tr>
            ) : (
              safeProducts.map((p) => (
                <tr key={p.product_id}>
                  <td style={styles.td}>{p.product_id}</td>
                  <td style={styles.td}>
                    <Link to={`/product-catalogue/products/${p.product_id}`} style={{ color: "#3498db", fontWeight: "bold" }}>
                      {p.product_name}
                    </Link>
                  </td>
                  <td style={styles.td}>{p.product_code}</td>
                  <td style={styles.td}>{p.product_type}</td>
                  <td style={styles.td}>{p.model || "-"}</td>
                  <td style={styles.td}>
                    <Link to={`/product-catalogue/products/${p.product_id}/edit`} style={styles.btnSecondary}>
                      Update
                    </Link>
                    <button onClick={() => onDelete(p.product_id)} style={styles.btnDanger}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div style={{ display: "flex", gap: 12, marginTop: 20 }}>
        <Link to="/product-catalogue/products/create" style={styles.btn}>Create Product</Link>
        <Link to="/product-catalogue" style={styles.btn}>Back to Product Catalog</Link>
      </div>
    </div>
  );
}

export function ProductForm({ isEdit = false }) {
  const { productId } = useParams();
  const navigate = useNavigate();
  const [types, setTypes] = useState([]);
  const [form, setForm] = useState({
    product_type: "",
    product_name: "",
    product_code: "",
    product_quantity: "",
    product_measures: "",
    model: "",
  });

  useEffect(() => {
    productApi
      .getProductTypes()
      .then((res) => setTypes(extractList(res, ["product_types", "types"])))
      .catch((e) => {
        setTypes([]);
        alert(e.message);
      });

    if (isEdit && productId) {
      productApi
        .getProductById(productId)
        .then((res) => {
          const p = extractSingle(res);
          if (!p) return;
          setForm({
            product_type: p.product_type || "",
            product_name: p.product_name || "",
            product_code: p.product_code || "",
            product_quantity: p.product_quantity ?? "",
            product_measures: p.product_measures || "",
            model: p.model || "",
          });
        })
        .catch((e) => alert(e.message));
    }
  }, [isEdit, productId]);

  const onSubmit = async (e) => {
    e.preventDefault();
    const payload = {
      ...form,
      product_quantity: Number(form.product_quantity),
      model: form.model.trim() === "" ? null : form.model.trim(),
    };
    try {
      if (isEdit) {
        await productApi.updateProduct(productId, payload);
        alert("Successfully updated product.");
      } else {
        await productApi.createProduct(payload);
        alert("Successfully created product.");
      }
      navigate("/product-catalogue/products");
    } catch (err) {
      alert(err.message);
    }
  };

  const safeTypes = Array.isArray(types) ? types : [];

  return (
    <div style={{ ...styles.card, maxWidth: 700 }}>
      <h2 style={styles.heading}>{isEdit ? "Update Product" : "Create Product"}</h2>
      <form onSubmit={onSubmit}>
        <label><strong>Product Type</strong></label>
        <select
          required
          value={form.product_type}
          onChange={(e) => setForm({ ...form, product_type: e.target.value })}
          style={styles.input}
        >
          <option value="">Select Product Type</option>
          {safeTypes.map((t) => (
            <option key={t.serial_no} value={t.product_type}>{t.product_type}</option>
          ))}
        </select>

        <label><strong>Product Name</strong></label>
        <input
          type="text"
          required
          value={form.product_name}
          onChange={(e) => setForm({ ...form, product_name: e.target.value })}
          style={styles.input}
        />

        <label><strong>Product Code</strong></label>
        <input
          type="text"
          required
          value={form.product_code}
          onChange={(e) => setForm({ ...form, product_code: e.target.value })}
          style={styles.input}
        />

        <label><strong>Product Quantity</strong></label>
        <input
          type="number"
          step="0.01"
          required
          value={form.product_quantity}
          onChange={(e) => setForm({ ...form, product_quantity: e.target.value })}
          style={styles.input}
        />

        <label><strong>Product Measures</strong></label>
        <input
          type="text"
          required
          value={form.product_measures}
          onChange={(e) => setForm({ ...form, product_measures: e.target.value })}
          style={styles.input}
        />

        <label><strong>Model</strong></label>
        <input
          type="text"
          value={form.model}
          onChange={(e) => setForm({ ...form, model: e.target.value })}
          style={styles.input}
        />

        <div style={{ display: "flex", gap: 12, marginTop: 10 }}>
          <button type="submit" style={styles.btn}>{isEdit ? "Save Changes" : "Create"}</button>
          <Link to="/product-catalogue/products" style={styles.btn}>Product</Link>
          <Link to="/product-catalogue" style={styles.btn}>Back to Product Catalog</Link>
        </div>
      </form>
    </div>
  );
}

export function ProductSpecifications() {
  const { productId } = useParams();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    productApi
      .getProductById(productId)
      .then((res) => setProduct(extractSingle(res)))
      .catch((e) => setError(e.message));
  }, [productId]);

  if (error) return <div style={styles.card}><p style={{ color: "red" }}>{error}</p></div>;
  if (!product) return <div style={styles.card}>Loading...</div>;

  return (
    <div style={{ ...styles.card, maxWidth: 720 }}>
      <h2 style={styles.heading}>Product Specifications</h2>
      <table style={styles.table}>
        <tbody>
          <tr><th style={styles.th}>Product ID</th><td style={styles.td}>{product.product_id}</td></tr>
          <tr><th style={styles.th}>Product Name</th><td style={styles.td}>{product.product_name}</td></tr>
          <tr><th style={styles.th}>Product Type</th><td style={styles.td}>{product.product_type}</td></tr>
          <tr><th style={styles.th}>Product Type Code</th><td style={styles.td}>{product.product_type_code}</td></tr>
          <tr><th style={styles.th}>Product Code</th><td style={styles.td}>{product.product_code}</td></tr>
          <tr><th style={styles.th}>Product Dimension</th><td style={styles.td}>{product.product_quantity}</td></tr>
          <tr><th style={styles.th}>Measures</th><td style={styles.td}>{product.product_measures}</td></tr>
          <tr><th style={styles.th}>Model</th><td style={styles.td}>{product.model || "-"}</td></tr>
        </tbody>
      </table>
      <div style={{ display: "flex", gap: 12, marginTop: 24 }}>
        <Link to="/product-catalogue/products" style={styles.btn}>Product</Link>
        <Link to="/product-catalogue" style={styles.btn}>Back to Product Catalog</Link>
      </div>
    </div>
  );
}

export function ProductTypesPage() {
  const [types, setTypes] = useState([]);
  const [productType, setProductType] = useState("");
  const [productTypeCode, setProductTypeCode] = useState("");
  const [editingSerial, setEditingSerial] = useState(null);

  const loadTypes = () => {
    productApi
      .getProductTypes()
      .then((res) => setTypes(extractList(res, ["product_types", "types"])))
      .catch((e) => {
        setTypes([]);
        alert(e.message);
      });
  };

  useEffect(() => {
    loadTypes();
  }, []);

  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingSerial !== null) {
        await productApi.updateProductType(editingSerial, {
          product_type: productType,
          product_type_code: productTypeCode,
        });
        alert("Product type updated successfully!");
      } else {
        await productApi.createProductType({
          product_type: productType,
          product_type_code: productTypeCode,
        });
        alert("Product type created successfully!");
      }
      setProductType("");
      setProductTypeCode("");
      setEditingSerial(null);
      loadTypes();
    } catch (err) {
      alert(err.message);
    }
  };

  const onEdit = (row) => {
    setEditingSerial(row.serial_no);
    setProductType(row.product_type);
    setProductTypeCode(row.product_type_code);
  };

  const onDelete = async (serialNo) => {
    if (!window.confirm("Are you sure you want to delete this product type?")) return;
    try {
      await productApi.deleteProductType(serialNo);
      alert("Product type deleted successfully!");
      loadTypes();
    } catch (err) {
      alert(err.message);
    }
  };

  const safeTypes = Array.isArray(types) ? types : [];

  return (
    <div style={styles.card}>
      <h2 style={styles.heading}>Product Types</h2>

      <form onSubmit={onSubmit} style={{ display: "flex", gap: 10, marginBottom: 20, alignItems: "center" }}>
        <input
          type="text"
          placeholder="Product Type"
          required
          value={productType}
          onChange={(e) => setProductType(e.target.value)}
          style={{ ...styles.input, marginTop: 0, marginBottom: 0 }}
        />
        <input
          type="text"
          placeholder="Product Type Code"
          required
          value={productTypeCode}
          onChange={(e) => setProductTypeCode(e.target.value)}
          style={{ ...styles.input, marginTop: 0, marginBottom: 0 }}
        />
        <button type="submit" style={styles.btn}>
          {editingSerial !== null ? "Update" : "Create"}
        </button>
        {editingSerial !== null && (
          <button
            type="button"
            onClick={() => {
              setEditingSerial(null);
              setProductType("");
              setProductTypeCode("");
            }}
            style={styles.btnSecondary}
          >
            Cancel
          </button>
        )}
      </form>

      <div style={{ maxHeight: 340, overflowY: "auto" }}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Serial No</th>
              <th style={styles.th}>Product Type</th>
              <th style={styles.th}>Product Type Code</th>
              <th style={styles.th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {safeTypes.length === 0 ? (
              <tr><td colSpan="4" style={styles.td}>No product types found</td></tr>
            ) : (
              safeTypes.map((t) => (
                <tr key={t.serial_no}>
                  <td style={styles.td}>{t.serial_no}</td>
                  <td style={styles.td}>{t.product_type}</td>
                  <td style={styles.td}>{t.product_type_code}</td>
                  <td style={styles.td}>
                    <button onClick={() => onEdit(t)} style={styles.btnSecondary}>Edit</button>
                    <button onClick={() => onDelete(t.serial_no)} style={styles.btnDanger}>Delete</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div style={{ marginTop: 20 }}>
        <Link to="/product-catalogue" style={styles.btn}>Back to Product Catalog</Link>
      </div>
    </div>
  );
}

export default function ProductCatalogueRoutes() {
  return (
    <>
      <Navbar />
      <div style={styles.page}>
        <Routes>
          <Route index element={<CatalogHome />} />
          <Route path="products" element={<ProductList />} />
          <Route path="products/create" element={<ProductForm />} />
          <Route path="products/:productId" element={<ProductSpecifications />} />
          <Route path="products/:productId/edit" element={<ProductForm isEdit />} />
          <Route path="product-types" element={<ProductTypesPage />} />
        </Routes>
      </div>
    </>
  );
}
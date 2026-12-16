
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";
import {
  Package,
  LayoutDashboard,
  Boxes,
  ArrowLeftRight,
  AlertTriangle,
  LogOut,
  TrendingUp,
  TrendingDown,
  RefreshCw,
} from "lucide-react";
import "./Dashboard.css";

function Dashboard() {
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showProductForm, setShowProductForm] = useState(false);
  const [showStockForm, setShowStockForm] = useState(false);

  const [productForm, setProductForm] = useState({
    name: "",
    sku: "",
    category: "",
    description: "",
    price: "",
    quantity: "",
    reorderLevel: 10,
  });

  const [stockForm, setStockForm] = useState({
    productId: "",
    type: "IN",
    quantity: "",
    note: "",
  });

  const user = JSON.parse(localStorage.getItem("user") || "{}");

  // Fetch products and stock history
  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setError("");

      const [productResponse, movementResponse] = await Promise.all([
        API.get("/products"),
        API.get("/stock-movements/history"),
      ]);

      setProducts(
        Array.isArray(productResponse.data)
          ? productResponse.data
          : productResponse.data.products || []
      );

      const movementData = Array.isArray(movementResponse.data)
        ? movementResponse.data
        : movementResponse.data.movements || [];

      setMovements(movementData.slice(0, 5));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load dashboard data. Check your backend APIs."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  // Add product
  const handleAddProduct = async (e) => {
    e.preventDefault();

    try {
      await API.post("/products", {
        ...productForm,
        price: Number(productForm.price),
        quantity: Number(productForm.quantity),
        reorderLevel: Number(productForm.reorderLevel),
      });

      alert("Product added successfully!");

      setProductForm({
        name: "",
        sku: "",
        category: "",
        description: "",
        price: "",
        quantity: "",
        reorderLevel: 10,
      });

      setShowProductForm(false);
      fetchDashboard();
    } catch (err) {
      alert(err.response?.data?.message || "Unable to add product.");
    }
  };

  // Stock IN / OUT
  const handleStockUpdate = async (e) => {
    e.preventDefault();

    try {
      await API.post("/stock-movements", {
        ...stockForm,
        quantity: Number(stockForm.quantity),
      });

      alert("Stock updated successfully!");

      setStockForm({
        productId: "",
        type: "IN",
        quantity: "",
        note: "",
      });

      setShowStockForm(false);
      fetchDashboard();
    } catch (err) {
      alert(err.response?.data?.message || "Stock update failed.");
    }
  };

  // Logout
  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/");
  };

  // Dashboard calculations
  const totalProducts = products.length;

  const totalStock = products.reduce(
    (total, product) => total + Number(product.quantity || 0),
    0
  );

  const lowStock = products.filter(
    (product) =>
      Number(product.quantity) <= Number(product.reorderLevel)
  ).length;

  const totalValue = products.reduce(
    (total, product) =>
      total +
      Number(product.price || 0) * Number(product.quantity || 0),
    0
  );

  return (
    <div className="dashboard-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="sidebar-logo">
            <Package />
          </div>
          <h2>StockFlow</h2>
        </div>

        <p className="menu-label">MAIN MENU</p>

        <nav className="sidebar-nav">
          <a className="nav-item active" href="#dashboard">
            <LayoutDashboard size={19} />
            Dashboard
          </a>

          <a className="nav-item" href="#inventory">
            <Boxes size={19} />
            Inventory
          </a>

          <a className="nav-item" href="#movements">
            <ArrowLeftRight size={19} />
            Stock History
          </a>
        </nav>

        <div className="sidebar-bottom">
          <div className="user-profile">
            <div className="user-avatar">
              {(user.name || "U").charAt(0).toUpperCase()}
            </div>

            <div>
              <strong>{user.name || "User"}</strong>
              <span>Stock Manager</span>
            </div>
          </div>

          <button className="logout-button" onClick={logout}>
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      {/* Main Dashboard */}
      <main className="dashboard-main" id="dashboard">
        <header className="dashboard-header">
          <div>
            <h1>Dashboard</h1>
            <p>
              Welcome back, {user.name || "User"}! Here's your inventory
              overview.
            </p>
          </div>

          <div className="header-actions">
            <button
              className="action-button"
              onClick={() => {
                setShowProductForm(!showProductForm);
                setShowStockForm(false);
              }}
            >
              + Add Product
            </button>

            <button
              className="action-button stock-action"
              onClick={() => {
                setShowStockForm(!showStockForm);
                setShowProductForm(false);
              }}
            >
              Manage Stock
            </button>

            <button className="refresh-button" onClick={fetchDashboard}>
              <RefreshCw size={17} />
              Refresh
            </button>
          </div>
        </header>

        {error && <div className="dashboard-error">{error}</div>}

        {/* Add Product Form */}
        {showProductForm && (
          <section className="content-card form-card">
            <h2>Add New Product</h2>

            <form onSubmit={handleAddProduct} className="product-form">
              <input
                placeholder="Product Name"
                required
                value={productForm.name}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    name: e.target.value,
                  })
                }
              />

              <input
                placeholder="SKU"
                required
                value={productForm.sku}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    sku: e.target.value,
                  })
                }
              />

              <input
                placeholder="Category"
                required
                value={productForm.category}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    category: e.target.value,
                  })
                }
              />

              <input
                type="number"
                placeholder="Price"
                min="0"
                step="0.01"
                required
                value={productForm.price}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    price: e.target.value,
                  })
                }
              />

              <input
                type="number"
                placeholder="Initial Quantity"
                min="0"
                required
                value={productForm.quantity}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    quantity: e.target.value,
                  })
                }
              />

              <input
                type="number"
                placeholder="Reorder Level"
                min="0"
                value={productForm.reorderLevel}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    reorderLevel: e.target.value,
                  })
                }
              />

              <input
                placeholder="Description"
                value={productForm.description}
                onChange={(e) =>
                  setProductForm({
                    ...productForm,
                    description: e.target.value,
                  })
                }
              />

              <div className="form-actions">
                <button type="submit" className="action-button">
                  Save Product
                </button>

                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => setShowProductForm(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        {/* Stock IN / OUT Form */}
        {showStockForm && (
          <section className="content-card form-card">
            <h2>Manage Stock</h2>

            <form onSubmit={handleStockUpdate} className="product-form">
              <select
                required
                value={stockForm.productId}
                onChange={(e) =>
                  setStockForm({
                    ...stockForm,
                    productId: e.target.value,
                  })
                }
              >
                <option value="">Select Product</option>

                {products.map((product) => (
                  <option key={product._id} value={product._id}>
                    {product.name} (Available: {product.quantity})
                  </option>
                ))}
              </select>

              <select
                value={stockForm.type}
                onChange={(e) =>
                  setStockForm({
                    ...stockForm,
                    type: e.target.value,
                  })
                }
              >
                <option value="IN">Stock IN</option>
                <option value="OUT">Stock OUT</option>
              </select>

              <input
                type="number"
                placeholder="Quantity"
                min="1"
                required
                value={stockForm.quantity}
                onChange={(e) =>
                  setStockForm({
                    ...stockForm,
                    quantity: e.target.value,
                  })
                }
              />

              <input
                placeholder="Note (optional)"
                value={stockForm.note}
                onChange={(e) =>
                  setStockForm({
                    ...stockForm,
                    note: e.target.value,
                  })
                }
              />

              <div className="form-actions">
                <button type="submit" className="action-button">
                  Update Stock
                </button>

                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => setShowStockForm(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        {loading ? (
          <div className="loading-message">
            Loading your inventory...
          </div>
        ) : (
          <>
            {/* Statistics */}
            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon blue"><Package /></div>
                <p>Total Products</p>
                <h2>{totalProducts}</h2>
                <span>Products in inventory</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon green"><Boxes /></div>
                <p>Total Stock</p>
                <h2>{totalStock.toLocaleString()}</h2>
                <span>Total available units</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon orange"><AlertTriangle /></div>
                <p>Low Stock Items</p>
                <h2>{lowStock}</h2>
                <span>Products needing restock</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon purple"><TrendingUp /></div>
                <p>Inventory Value</p>
                <h2>₹{totalValue.toLocaleString("en-IN")}</h2>
                <span>Current stock value</span>
              </div>
            </section>

            {/* Inventory Table */}
            <section className="content-card" id="inventory">
              <div className="section-heading">
                <div>
                  <h2>Inventory Overview</h2>
                  <p>Products currently in your inventory</p>
                </div>
              </div>

              <div className="table-wrapper">
                <table className="inventory-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>SKU</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Quantity</th>
                      <th>Status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {products.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="empty-message">
                          No products found. Add products to get started.
                        </td>
                      </tr>
                    ) : (
                      products.map((product) => {
                        const isLow =
                          Number(product.quantity) <=
                          Number(product.reorderLevel);

                        return (
                          <tr key={product._id}>
                            <td className="product-name">{product.name}</td>
                            <td>{product.sku}</td>
                            <td>{product.category}</td>
                            <td>₹{product.price}</td>
                            <td>{product.quantity}</td>
                            <td>
                              <span
                                className={`status-badge ${
                                  isLow ? "low" : "available"
                                }`}
                              >
                                {isLow ? "Low Stock" : "Available"}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Recent Movements */}
            <section className="content-card movement-card" id="movements">
              <div className="section-heading">
                <div>
                  <h2>Recent Stock Movements</h2>
                  <p>Your latest inventory transactions</p>
                </div>
              </div>

              {movements.length === 0 ? (
                <p className="empty-message">
                  No stock movements recorded yet.
                </p>
              ) : (
                <div className="movement-list">
                  {movements.map((movement) => (
                    <div className="movement-item" key={movement._id}>
                      <div
                        className={`movement-icon ${movement.type.toLowerCase()}`}
                      >
                        {movement.type === "IN" ? (
                          <TrendingUp size={19} />
                        ) : (
                          <TrendingDown size={19} />
                        )}
                      </div>

                      <div className="movement-details">
                        <strong>
                          {movement.product?.name || "Product"}
                        </strong>

                        <span>
                          {movement.type === "IN"
                            ? "Stock received"
                            : "Stock removed"}
                          {" · "}
                          {new Date(movement.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      <strong
                        className={
                          movement.type === "IN"
                            ? "movement-in"
                            : "movement-out"
                        }
                      >
                        {movement.type === "IN" ? "+" : "-"}
                        {movement.quantity}
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        <footer className="dashboard-footer">
          © 2026 StockFlow. Inventory Management System.
        </footer>
      </main>
    </div>
  );
}

export default Dashboard;

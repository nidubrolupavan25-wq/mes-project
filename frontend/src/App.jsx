
import React from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

// ==========================================
// AUTHENTICATION PAGES
// ==========================================

import Login from "./pages/auth/Login";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import TwoFactor from "./pages/auth/TwoFactor";

// ==========================================
// RECIPE MANAGEMENT PAGES
// ==========================================

import RecipeList from "./pages/recipe_management/RecipeList";
import CreateRecipe from "./pages/recipe_management/CreateRecipe";
import UpdateRecipe from "./pages/recipe_management/UpdateRecipe";
import RecipeDetails from "./pages/recipe_management/RecipeDetails";

// ==========================================
// WORK ORDER PAGES
// ==========================================

import WorkOrderDashboard from "./pages/workorder/WorkOrderDashboard";
import CreateWorkOrder from "./pages/workorder/CreateWorkOrder";
import UpdateWorkOrder from "./pages/workorder/UpdateWorkOrder";
import WorkOrderSpecifications from "./pages/workorder/WorkOrderSpecifications";

// ==========================================
// SCHEDULING PAGE
// ==========================================

import Scheduling from "./pages/Scheduling";

// ==========================================
// PROTECTED ROUTE
// ==========================================

function ProtectedRoute({ children }) {
  const token = sessionStorage.getItem("accessToken");

  return token ? children : <Navigate to="/login" replace />;
}

// ==========================================
// DASHBOARD
// ==========================================

function Dashboard() {
  const user = JSON.parse(
    sessionStorage.getItem("loggedInUser") || "{}"
  );

  const handleLogout = () => {
    sessionStorage.clear();
    window.location.href = "/login";
  };

  return (
    <div style={{ padding: "30px" }}>
      <h2>MES Dashboard</h2>

      <p>Welcome, {user.username}</p>

      <button onClick={handleLogout}>
        Logout
      </button>
    </div>
  );
}

// ==========================================
// MAIN APP
// ==========================================

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* DEFAULT ROUTE */}

        <Route
          path="/"
          element={<Navigate to="/recipe-management" replace />}
        />

        {/* AUTHENTICATION ROUTES */}

        <Route
          path="/login"
          element={<Login />}
        />

        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route
          path="/reset-password"
          element={<ResetPassword />}
        />

        <Route
          path="/two-factor"
          element={<TwoFactor />}
        />

        {/* PROTECTED DASHBOARD */}

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        {/* RECIPE MANAGEMENT ROUTES */}

        <Route
          path="/recipe-management"
          element={<RecipeList />}
        />

        <Route
          path="/recipe-management/create"
          element={<CreateRecipe />}
        />

        <Route
          path="/recipe-management/update"
          element={<UpdateRecipe />}
        />

        <Route
          path="/recipe-management/update/:productId"
          element={<UpdateRecipe />}
        />

        <Route
          path="/recipe-management/details/:productId"
          element={<RecipeDetails />}
        />

        {/* WORK ORDER ROUTES */}

        <Route
          path="/workorder"
          element={<WorkOrderDashboard />}
        />

        <Route
          path="/workorder/create"
          element={<CreateWorkOrder />}
        />

        <Route
          path="/workorder/update/:workOrder"
          element={<UpdateWorkOrder />}
        />

        <Route
          path="/workorder/specifications/:workOrder"
          element={<WorkOrderSpecifications />}
        />

        {/* SCHEDULING ROUTES */}

        <Route
          path="/scheduling"
          element={<Scheduling />}
        />

        <Route
          path="/scheduling/:workOrder"
          element={<Scheduling />}
        />

        {/* INVALID URL */}

        <Route
          path="*"
          element={<Navigate to="/recipe-management" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;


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
// DASHBOARD & PRODUCT CATALOGUE
// ==========================================

import Dashboard from "./pages/Dashboard";
import ProductCatalogueRoutes from "./pages/productCatalogue/ProductCatalogueRoutes";

// ==========================================
// RECIPE MANAGEMENT
// ==========================================

import RecipeList from "./pages/recipe_management/RecipeList";
import CreateRecipe from "./pages/recipe_management/CreateRecipe";
import UpdateRecipe from "./pages/recipe_management/UpdateRecipe";
import RecipeDetails from "./pages/recipe_management/RecipeDetails";

// ==========================================
// WORK ORDER
// ==========================================

import WorkOrderDashboard from "./pages/workorder/WorkOrderDashboard";
import CreateWorkOrder from "./pages/workorder/CreateWorkOrder";
import UpdateWorkOrder from "./pages/workorder/UpdateWorkOrder";
import WorkOrderSpecifications from "./pages/workorder/WorkOrderSpecifications";

// ==========================================
// SCHEDULING
// ==========================================

import Scheduling from "./pages/Scheduling";

// ==========================================
// PROTECTED ROUTE
// ==========================================

function ProtectedRoute({ children }) {
  const token = sessionStorage.getItem("accessToken");
  const user = sessionStorage.getItem("loggedInUser");

  return token || user ? children : <Navigate to="/login" replace />;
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
          element={<Navigate to="/login" replace />}
        />

        {/* AUTHENTICATION ROUTES */}

        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/two-factor" element={<TwoFactor />} />

        {/* DASHBOARD */}

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        {/* PRODUCT CATALOGUE */}

        <Route
          path="/product-catalogue/*"
          element={
            <ProtectedRoute>
              <ProductCatalogueRoutes />
            </ProtectedRoute>
          }
        />

        {/* RECIPE MANAGEMENT ROUTES */}

        <Route
          path="/recipe-management"
          element={
            <ProtectedRoute>
              <RecipeList />
            </ProtectedRoute>
          }
        />

        <Route
          path="/recipe-management/create"
          element={
            <ProtectedRoute>
              <CreateRecipe />
            </ProtectedRoute>
          }
        />

        <Route
          path="/recipe-management/update"
          element={
            <ProtectedRoute>
              <UpdateRecipe />
            </ProtectedRoute>
          }
        />

        <Route
          path="/recipe-management/update/:productId"
          element={
            <ProtectedRoute>
              <UpdateRecipe />
            </ProtectedRoute>
          }
        />

        <Route
          path="/recipe-management/details/:productId"
          element={
            <ProtectedRoute>
              <RecipeDetails />
            </ProtectedRoute>
          }
        />

        {/* WORK ORDER ROUTES */}

        <Route
          path="/workorder"
          element={
            <ProtectedRoute>
              <WorkOrderDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/workorder/create"
          element={
            <ProtectedRoute>
              <CreateWorkOrder />
            </ProtectedRoute>
          }
        />

        <Route
          path="/workorder/update/:workOrder"
          element={
            <ProtectedRoute>
              <UpdateWorkOrder />
            </ProtectedRoute>
          }
        />

        <Route
          path="/workorder/specifications/:workOrder"
          element={
            <ProtectedRoute>
              <WorkOrderSpecifications />
            </ProtectedRoute>
          }
        />

        {/* SCHEDULING ROUTES */}

        <Route
          path="/scheduling"
          element={
            <ProtectedRoute>
              <Scheduling />
            </ProtectedRoute>
          }
        />

        <Route
          path="/scheduling/:workOrder"
          element={
            <ProtectedRoute>
              <Scheduling />
            </ProtectedRoute>
          }
        />

        {/* INVALID URL */}

        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default App;

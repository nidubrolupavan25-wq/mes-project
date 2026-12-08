import React from "react";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import Login from "./pages/auth/Login";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import TwoFactor from "./pages/auth/TwoFactor";
import Dashboard from "./pages/Dashboard";
import ProductCatalogueRoutes from "./pages/productCatalogue/ProductCatalogueRoutes";
import WorkOrderDashboard from "./pages/workorder/WorkOrderDashboard";
import CreateWorkOrder from "./pages/workorder/CreateWorkOrder";
import RecipeList from "./pages/recipe_management/RecipeList";
import CreateRecipe from "./pages/recipe_management/CreateRecipe";
import UpdateRecipe from "./pages/recipe_management/UpdateRecipe";
import RecipeDetails from "./pages/recipe_management/RecipeDetails";

function ProtectedRoute({ children }) {
  const token = sessionStorage.getItem("accessToken");
  return token ? children : <Navigate to="/login" replace />;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/two-factor" element={<TwoFactor />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/product-catalogue/*"
          element={<ProductCatalogueRoutes />}
        />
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

        {/* Recipe Management */}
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
      </Routes>
    </BrowserRouter>
  );
}

export default App;
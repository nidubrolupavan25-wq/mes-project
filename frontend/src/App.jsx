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
// EXECUTION
// ==========================================

import SelectWorkOrder from "./pages/execution/SelectWorkOrder";
import AutomaticExecution from "./pages/execution/AutomaticExecution";
import ManualExecution from "./pages/execution/ManualExecution";

// ==========================================
// TRACKING
// ==========================================

import WorkOrderBatchTrackerPage from "./pages/tracking/WorkOrderBatchTrackerPage";
import TrackingOverviewPage from "./pages/tracking/TrackingOverviewPage";
import CreatedWorkOrderPage from "./pages/tracking/CreatedWorkOrderPage";
import ScheduledWorkOrderPage from "./pages/tracking/ScheduledWorkOrderPage";
import ExecutedWorkOrderPage from "./pages/tracking/ExecutedWorkOrderPage";
import ReadyForDeliveryPage from "./pages/tracking/ReadyForDeliveryPage";

// ==========================================
// INVENTORY MANAGEMENT
// ==========================================

import InventoryDashboard from "./pages/inventory_management/InventoryDashboard";
import AddStock from "./pages/inventory_management/AddStock";
import FinishedProducts from "./pages/inventory_management/FinishedProducts";
import RawMaterials from "./pages/inventory_management/RawMaterials";
import SupplierMaterial from "./pages/inventory_management/SupplierMaterial";
import WarehouseManagement from "./pages/inventory_management/WarehouseManagement";
import Delivery from "./pages/inventory_management/Delivery";

// ==========================================
// MACHINE MANAGEMENT
// ==========================================

import { MachineManagement, MachineUpdate } from "./pages/MachineManagement";

// ==========================================
// SHIFT MANAGEMENT
// ==========================================

import ShiftManagement from "./pages/ShiftManagement";

// ==========================================
// USER MANAGEMENT
// ==========================================

import CreateUserPage from "./pages/user_management/CreateUserPage";
import ManageUsersPage from "./pages/user_management/manage_users";
import UpdateUserPage from "./pages/user_management/UpdateUserPage";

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

        {/* EXECUTION ROUTES */}

        <Route
          path="/execution"
          element={
            <ProtectedRoute>
              <SelectWorkOrder />
            </ProtectedRoute>
          }
        />

        <Route
          path="/execution/select-work-order"
          element={
            <ProtectedRoute>
              <SelectWorkOrder />
            </ProtectedRoute>
          }
        />

        <Route
          path="/execution/automatic"
          element={
            <ProtectedRoute>
              <AutomaticExecution />
            </ProtectedRoute>
          }
        />

        <Route
          path="/execution/manual"
          element={
            <ProtectedRoute>
              <ManualExecution />
            </ProtectedRoute>
          }
        />

        {/* Tracking Module Routes */}

        <Route
          path="/tracking"
          element={
            <ProtectedRoute>
              <WorkOrderBatchTrackerPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/tracking/overview"
          element={
            <ProtectedRoute>
              <TrackingOverviewPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/tracking/created-work-orders"
          element={
            <ProtectedRoute>
              <CreatedWorkOrderPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/tracking/scheduled-work-orders"
          element={
            <ProtectedRoute>
              <ScheduledWorkOrderPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/tracking/executed-work-orders"
          element={
            <ProtectedRoute>
              <ExecutedWorkOrderPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/tracking/ready-for-delivery"
          element={
            <ProtectedRoute>
              <ReadyForDeliveryPage />
            </ProtectedRoute>
          }
        />

        {/* INVENTORY MANAGEMENT ROUTES */}

        <Route
          path="/inventory/dashboard"
          element={
            <ProtectedRoute>
              <InventoryDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/inventory/add-stock"
          element={
            <ProtectedRoute>
              <AddStock />
            </ProtectedRoute>
          }
        />

        <Route
          path="/inventory/finished-products"
          element={
            <ProtectedRoute>
              <FinishedProducts />
            </ProtectedRoute>
          }
        />

        <Route
          path="/inventory/raw-materials"
          element={
            <ProtectedRoute>
              <RawMaterials />
            </ProtectedRoute>
          }
        />

        <Route
          path="/inventory/supplier-material"
          element={
            <ProtectedRoute>
              <SupplierMaterial />
            </ProtectedRoute>
          }
        />

        <Route
          path="/inventory/warehouse"
          element={
            <ProtectedRoute>
              <WarehouseManagement />
            </ProtectedRoute>
          }
        />

        <Route
          path="/inventory/delivery"
          element={
            <ProtectedRoute>
              <Delivery />
            </ProtectedRoute>
          }
        />

        {/* MACHINE MANAGEMENT ROUTES */}

        <Route
          path="/machines"
          element={
            <ProtectedRoute>
              <MachineManagement />
            </ProtectedRoute>
          }
        />

        <Route
          path="/machines/:id/edit"
          element={
            <ProtectedRoute>
              <MachineUpdate />
            </ProtectedRoute>
          }
        />

        {/* SHIFT MANAGEMENT ROUTES */}

        <Route
          path="/shifts"
          element={
            <ProtectedRoute>
              <ShiftManagement />
            </ProtectedRoute>
          }
        />

        <Route
          path="/shift-management"
          element={
            <ProtectedRoute>
              <ShiftManagement />
            </ProtectedRoute>
          }
        />

        {/* USER MANAGEMENT ROUTES */}

        <Route
          path="/users"
          element={
            <ProtectedRoute>
              <ManageUsersPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/users/manage"
          element={
            <ProtectedRoute>
              <ManageUsersPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/users/create"
          element={
            <ProtectedRoute>
              <CreateUserPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/users/update/:username"
          element={
            <ProtectedRoute>
              <UpdateUserPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/users/update"
          element={
            <ProtectedRoute>
              <UpdateUserPage />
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
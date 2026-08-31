import "./App.css";
import Dashboard from "./pages/dashboard";
import LoginPage from "./pages/loginPage";
import ForgotPasswordPage from "./pages/forgotPasswordPage";
import ResetPasswordPage from "./pages/resetPasswordPage";
import Contract from "./pages/contract";
import ContractDetails from "./pages/contractDetails";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import UserMgmt from "./pages/userMgmt";
import Setting from "./pages/setting";
import PaymentTerm from "./pages/paymentTerm";
import PaymentTrail from "./pages/paymentTrail";
import DocumentTrail from "./pages/documentTrail";
import ServiceType from "./pages/serviceType";
import Area from "./pages/area";
import TheContract from "./pages/theContract";
import TheContractDetails from "./pages/theContractDetails";
import TheContractEditor from "./pages/theContractEditor";
import CustomerCRM from "./pages/customerCRM";
import Project from "./pages/project";
import Services from "./pages/serviceList";
import ProjectDetails from "./pages/projectDetails";
import ProjectItemsEditor from "./pages/projectItemsEditor";

const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "app_token";
const TOKEN_EXPIRY_HOURS = 2; // 2 hours

function getStoredUser() {
  return JSON.parse(localStorage.getItem(TOKEN_KEY + "_user") || "null");
}

function getNormalizedUserRole(user) {
  const roleValue = user?.UserRole || user?.userRole || user?.userrole || "";
  return String(roleValue).toLowerCase();
}

function useAuth() {
  const token = localStorage.getItem(TOKEN_KEY);
  const expiry = localStorage.getItem(TOKEN_KEY + "_expiry");
  const user = getStoredUser();
  if (!token || !expiry || !user) return false;
  // Strapi user has an 'blocked' property for active status
  if (user.blocked) return false;
  return Date.now() < Number(expiry);
}

function ProtectedRoute({ children, allowedRoles = null }) {
  const isAuth = useAuth();
  const location = useLocation();
  const user = getStoredUser();
  const normalizedRole = getNormalizedUserRole(user);

  if (!isAuth) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }
  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    const normalizedAllowed = allowedRoles.map((role) => String(role).toLowerCase());
    if (!normalizedAllowed.includes(normalizedRole)) {
      return <Navigate to="/" replace />;
    }
  }
  return children;
}

function App() {
  const isAuth = useAuth();

  return (
    <Routes>
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/user-management"
        element={
          <ProtectedRoute>
            <UserMgmt />
          </ProtectedRoute>
        }
      />
      <Route
        path="/setting"
        element={
          <ProtectedRoute>
            <Setting />
          </ProtectedRoute>
        }
      />
      <Route
        path="/contract"
        element={
          <ProtectedRoute>
            <Contract />
          </ProtectedRoute>
        }
      />
      <Route
        path="/contract/:listId"
        element={
          <ProtectedRoute>
            <ContractDetails />
          </ProtectedRoute>
        }
      />
      <Route
        path="/payment-terms"
        element={
          <ProtectedRoute>
            <PaymentTerm />
          </ProtectedRoute>
        }
      />
      <Route
        path="/payment-trail"
        element={
          <ProtectedRoute>
            <PaymentTrail />
          </ProtectedRoute>
        }
      />
      <Route
        path="/document-trail"
        element={
          <ProtectedRoute>
            <DocumentTrail />
          </ProtectedRoute>
        }
      />
      <Route
        path="/service-type"
        element={
          <ProtectedRoute>
            <ServiceType />
          </ProtectedRoute>
        }
      />
      <Route
        path="/areas"
        element={
          <ProtectedRoute allowedRoles={["admin", "webmin"]}>
            <Area />
          </ProtectedRoute>
        }
      />
      <Route
        path="/the-contracts"
        element={
          <ProtectedRoute allowedRoles={["admin", "webmin"]}>
            <TheContract />
          </ProtectedRoute>
        }
      />
      <Route
        path="/the-contracts/new"
        element={
          <ProtectedRoute allowedRoles={["admin", "webmin"]}>
            <TheContractEditor />
          </ProtectedRoute>
        }
      />
      <Route
        path="/the-contracts/:contractId"
        element={
          <ProtectedRoute allowedRoles={["admin", "webmin"]}>
            <TheContractDetails />
          </ProtectedRoute>
        }
      />
      <Route
        path="/the-contracts/:contractId/edit"
        element={
          <ProtectedRoute allowedRoles={["admin", "webmin"]}>
            <TheContractEditor />
          </ProtectedRoute>
        }
      />
      <Route
        path="/customer-crm"
        element={
          <ProtectedRoute>
            <CustomerCRM />
          </ProtectedRoute>
        }
      />
      <Route
        path="/projects"
        element={
          <ProtectedRoute>
            <Project />
          </ProtectedRoute>
        }
      />
      <Route
        path="/projects/details/:projectId"
        element={
          <ProtectedRoute>
            <ProjectDetails />
          </ProtectedRoute>
        }
      />
      <Route
        path="/projects/details/:projectId/items"
        element={
          <ProtectedRoute>
            <ProjectItemsEditor />
          </ProtectedRoute>
        }
      />
      <Route
        path="/service"
        element={
          <ProtectedRoute>
            <Services />
          </ProtectedRoute>
        }
      />
      <Route
        path="/login"
        element={isAuth ? <Navigate to="/" replace /> : <LoginPage />}
      />
      <Route
        path="/forgot-password"
        element={isAuth ? <Navigate to="/" replace /> : <ForgotPasswordPage />}
      />
      <Route
        path="/reset-password"
        element={isAuth ? <Navigate to="/" replace /> : <ResetPasswordPage />}
      />
    </Routes>
  );
}

export default App;

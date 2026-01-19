import "./App.css";
import Dashboard from "./pages/dashboard";
import LoginPage from "./pages/loginPage";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";

const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "app_token";
const TOKEN_EXPIRY_HOURS = 2; // 2 hours

function useAuth() {
  const token = localStorage.getItem(TOKEN_KEY);
  const expiry = localStorage.getItem(TOKEN_KEY + "_expiry");
  const user = JSON.parse(localStorage.getItem(TOKEN_KEY + "_user") || "null");
  if (!token || !expiry || !user) return false;
  // Strapi user has an 'blocked' property for active status
  if (user.blocked) return false;
  return Date.now() < Number(expiry);
}

function ProtectedRoute({ children }) {
  const isAuth = useAuth();
  const location = useLocation();
  if (!isAuth) {
    return <Navigate to="/login" state={{ from: location }} replace />;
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
        path="/login"
        element={isAuth ? <Navigate to="/" replace /> : <LoginPage />}
      />
    </Routes>
  );
}

export default App;

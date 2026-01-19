import { useNavigate } from "react-router-dom";
import Header from "../component/header";

const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "app_token";

function Dashboard() {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY + "_expiry");
    localStorage.removeItem(TOKEN_KEY + "_user");
    navigate("/login", { replace: true });
  };

  return (
    <>
      <Header />
      <div>
        <h1>Dashboard Page</h1>
        <button type="button" onClick={handleLogout}>
          Log out
        </button>
      </div>
    </>
  );
}

export default Dashboard;

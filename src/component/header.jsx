import { Typography } from "@mui/material";
import mainLogo from "../assets/stacka.png";

function Header() {
  return (
    <>
      <div style={{ display: "flex", padding: 1 }}>
        <div>
          <img
            className="logoMain"
            style={{ margin: "auto", maxWidth: "4.5rem", marginTop: "1rem" }}
            src={mainLogo}
            alt=""
          />
          <Typography
            variant="h5"
            style={{
              textAlign: "center",
              marginTop: "1.5rem",
              fontSize: "1.2rem",
            }}
          >
            Stacka
          </Typography>
        </div>
        <div>
            <Typography
              variant="h5"
              style={{
                textAlign: "center",
                marginTop: "2rem",
                fontSize: "1rem",
              }}
            >
              Version {import.meta.env.VITE_VERSION || "1.0.0"}
            </Typography>   
        </div>
        <div style={{ flexGrow: 1 }}></div>
        <div>
          <Typography
            variant="h5"
            style={{
              textAlign: "center",
              marginTop: "2rem",
              fontSize: "1rem",
            }}
          >
            © 2024 Ax Studio
          </Typography> 
            
        </div>
      </div>
    </>
  );
}
export default Header;

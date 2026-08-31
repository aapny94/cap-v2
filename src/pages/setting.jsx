import Header from "../component/header";
import Menu from "../component/menu";
import UserSetting from "../component/userSetting";
import CompanySetting from "../component/companySetting";
import { Box, Typography } from "@mui/material";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";

function Setting() {
  const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "app_token";
  let storedUser = null;
  try {
    storedUser = JSON.parse(
      localStorage.getItem(`${TOKEN_KEY}_user`) || "null",
    );
  } catch {
    storedUser = null;
  }
  const roleValue =
    storedUser?.UserRole || storedUser?.userRole || storedUser?.userrole || "";
  const normalizedRole = String(roleValue).toLowerCase();
  const canViewCompanySetting =
    normalizedRole === "admin" || normalizedRole === "webmin";

  return (
    <>
      <div className="mainPageLayout">
        <Header />
        <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
          <Menu />
          <div
            style={{
              padding: "1rem",
              flex: 1,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div className="mainPage standard-page">
              <div className="standard-page-header"><div><p className="standard-page-kicker">Workspace preferences</p><Typography variant="h4" sx={{ fontWeight: 700, mt: -0.5 }}>Settings</Typography><p className="standard-page-subtitle">Manage your profile, security, and organization identity.</p></div><Box sx={{ width: 46, height: 46, borderRadius: 3, display: "grid", placeItems: "center", color: "#9f2f2f", bgcolor: "rgba(159, 47, 47,.1)", border: "1px solid rgba(159, 47, 47,.18)" }}><SettingsOutlinedIcon /></Box></div>
              <Box sx={{ flex: 1, minHeight: 0, overflow: "auto", px: 2, pb: 2, display: "grid", gap: 2, alignContent: "start" }}>
                <UserSetting />
                {canViewCompanySetting ? <CompanySetting /> : null}
              </Box>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default Setting;

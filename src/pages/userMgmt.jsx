import { useState } from "react";
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Typography,
} from "@mui/material";
import PersonAddAltOutlinedIcon from "@mui/icons-material/PersonAddAltOutlined";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import VerifiedUserOutlinedIcon from "@mui/icons-material/VerifiedUserOutlined";
import BlockOutlinedIcon from "@mui/icons-material/BlockOutlined";
import { useNavigate } from "react-router-dom";
import Header from "../component/header";
import Menu from "../component/menu";
import UserMgmtTable from "../component/table/userMgmtTable";
import RegisterUserForm from "../component/registerUserForm";

const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "app_token";

function UserMgmt() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [userSummary, setUserSummary] = useState({
    total: 0,
    active: 0,
    banned: 0,
    admins: 0,
  });
  const registerFormId = "register-user-form-dialog";

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY + "_expiry");
    localStorage.removeItem(TOKEN_KEY + "_user");
    navigate("/login", { replace: true });
  };

  const handleOpen = () => setOpen(true);
  const handleClose = () => setOpen(false);
  const handleRegisterSuccess = () => {
    setOpen(false);
    setRefreshKey((prev) => prev + 1);
  };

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
            <div
              className="mainPage"
              style={{
                position: "relative",
                overflow: "hidden",
                background:
                  "radial-gradient(circle at 90% -15%, rgba(159, 47, 47, 0.1), transparent 30%), #0a0a0a",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  flex: "0 0 auto",
                  width: "100%",
                  justifyContent: "space-between",
                  flexDirection: "row",
                  background: "transparent",
                  zIndex: 2,
                  padding: "1.5rem 1.5rem 0.75rem",
                }}
              >
                <div>
                  <Typography
                    variant="overline"
                    sx={{ color: "#9f2f2f", letterSpacing: "0.16em" }}
                  >
                    Access control
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 700, mt: -0.5 }}>
                    User Management
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#999", mt: 0.5 }}>
                    Manage team members, roles, account status, and access.
                  </Typography>
                </div>
                <Button
                  variant="contained"
                  onClick={handleOpen}
                  startIcon={<PersonAddAltOutlinedIcon />}
                  sx={{
                    mr: 2,
                    color: "#111",
                    backgroundColor: "#9f2f2f",
                    textTransform: "none",
                    borderRadius: 2.5,
                    "&:hover": { backgroundColor: "#b84a46" },
                  }}
                >
                  Add New User
                </Button>
              </div>
              <Box
                sx={{
                  flex: 1,
                  minHeight: 0,
                  display: "flex",
                  flexDirection: "column",
                  gap: 2,
                  p: "0.75rem 1rem 1rem",
                  overflow: "auto",
                }}
              >
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                    gap: 2,
                  }}
                >
                  {[
                    { label: "All users", value: userSummary.total, icon: <GroupsOutlinedIcon /> },
                    { label: "Active", value: userSummary.active, icon: <VerifiedUserOutlinedIcon /> },
                    { label: "Banned", value: userSummary.banned, icon: <BlockOutlinedIcon /> },
                    { label: "Administrators", value: userSummary.admins, icon: <VerifiedUserOutlinedIcon /> },
                  ].map((item) => (
                    <Paper
                      key={item.label}
                      elevation={0}
                      sx={{
                        p: 1.5,
                        borderRadius: 3,
                        border: "1px solid #292929",
                        background: "linear-gradient(145deg, #191919, #121212)",
                        display: "flex",
                        alignItems: "center",
                        gap: 1.5,
                      }}
                    >
                      <Box
                        sx={{
                          width: 40,
                          height: 40,
                          borderRadius: 2.5,
                          display: "grid",
                          placeItems: "center",
                          color: "#9f2f2f",
                          backgroundColor: "rgba(159, 47, 47, 0.1)",
                        }}
                      >
                        {item.icon}
                      </Box>
                      <Box>
                        <Typography variant="caption" sx={{ color: "#999" }}>
                          {item.label}
                        </Typography>
                        <Typography variant="h5" sx={{ fontWeight: 700, lineHeight: 1.1 }}>
                          {item.value}
                        </Typography>
                      </Box>
                    </Paper>
                  ))}
                </Box>
                <UserMgmtTable
                  refreshKey={refreshKey}
                  onSummaryChange={setUserSummary}
                />
              </Box>
            </div>
          </div>
        </div>
      </div>

      <Dialog
        open={open}
        onClose={handleClose}
        maxWidth="sm"
        fullWidth
        PaperProps={{
          sx: {
            borderRadius: 4,
            border: "1px solid #303030",
            background:
              "radial-gradient(circle at 100% 0%, rgba(159, 47, 47, 0.1), transparent 35%), linear-gradient(145deg, #1a1a1a, #101010)",
            boxShadow: "0 24px 80px rgba(0,0,0,0.55)",
            overflow: "hidden",
          },
        }}
      >
        <DialogTitle sx={{ px: 3, pt: 3, pb: 2 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <Box
              sx={{
                width: 42,
                height: 42,
                borderRadius: 2.5,
                display: "grid",
                placeItems: "center",
                color: "#9f2f2f",
                backgroundColor: "rgba(159, 47, 47, 0.1)",
                border: "1px solid rgba(159, 47, 47, 0.18)",
              }}
            >
              <PersonAddAltOutlinedIcon />
            </Box>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Register New User
              </Typography>
              <Typography variant="body2" sx={{ color: "#888", mt: 0.25 }}>
                Create an account and assign its initial access role.
              </Typography>
            </Box>
          </Box>
        </DialogTitle>
        <DialogContent
          dividers
          sx={{
            px: 3,
            py: 2,
            borderColor: "#2b2b2b",
            backgroundColor: "rgba(0,0,0,0.08)",
          }}
        >
          <RegisterUserForm
            formId={registerFormId}
            showSubmit={false}
            onSuccess={handleRegisterSuccess}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
          <Button
            onClick={handleClose}
            sx={{ textTransform: "none", color: "#bbb", borderRadius: 2 }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form={registerFormId}
            variant="contained"
            startIcon={<PersonAddAltOutlinedIcon />}
            sx={{
              textTransform: "none",
              color: "#111",
              backgroundColor: "#9f2f2f",
              borderRadius: 2,
              px: 2.5,
              "&:hover": { backgroundColor: "#b84a46" },
            }}
          >
            Register
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

export default UserMgmt;

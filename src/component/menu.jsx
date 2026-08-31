import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  CircularProgress,
  IconButton,
  InputAdornment,
  MenuItem,
  Select,
  TextField,
  Typography,
} from "@mui/material";
import DashboardIcon from "@mui/icons-material/Dashboard";
import WorkOutlineIcon from "@mui/icons-material/WorkOutline";
import PeopleOutlineIcon from "@mui/icons-material/PeopleOutline";
import AccountBalanceWalletOutlinedIcon from "@mui/icons-material/AccountBalanceWalletOutlined";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";
import BuildOutlinedIcon from "@mui/icons-material/BuildOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import GavelOutlinedIcon from "@mui/icons-material/GavelOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import AccountTreeOutlinedIcon from "@mui/icons-material/AccountTreeOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import PersonSearchOutlinedIcon from "@mui/icons-material/PersonSearchOutlined";
import PersonAddAltOutlinedIcon from "@mui/icons-material/PersonAddAltOutlined";
import CloseIcon from "@mui/icons-material/Close";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import { createCustomer, fetchCustomers } from "../api/customerApi";
import { createProject } from "../api/projectApi";
import { createProjectLog } from "../api/projectLogsApi";
import { createAlert } from "../api/alertApi";
import { fetchUsers } from "../api/userApi";

const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "app_token";

function getStoredUser() {
  const raw = localStorage.getItem(`${TOKEN_KEY}_user`);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

const fullMenuItems = [
  { label: "Dashboard", to: "/", icon: <DashboardIcon /> },
  { label: "Projects", to: "/projects", icon: <WorkOutlineIcon /> },
  { label: "Customer CRM", to: "/customer-crm", icon: <PeopleOutlineIcon /> },
  { label: "User Management", to: "/user-management", icon: <AdminPanelSettingsOutlinedIcon /> },
  { label: "Service", to: "/service", icon: <BuildOutlinedIcon /> },
  { label: "Remarks", to: "/contract", icon: <DescriptionOutlinedIcon /> },
  { label: "Contract", to: "/the-contracts", icon: <GavelOutlinedIcon /> },
  { label: "Payment Terms", to: "/payment-terms", icon: <PaymentsOutlinedIcon /> },
  { label: "Service Type", to: "/service-type", icon: <CategoryOutlinedIcon /> },
  { label: "Subsections", to: "/areas", icon: <AccountTreeOutlinedIcon /> },
  { label: "Payment ", to: "/payment-trail", icon: <ReceiptLongOutlinedIcon /> },
  { label: "Document", to: "/document-trail", icon: <DescriptionOutlinedIcon /> },
  { label: "Setting", to: "/setting", icon: <SettingsOutlinedIcon /> },
  { label: "Logout", to: "/logout", icon: <LogoutOutlinedIcon /> },
];

const agentMenuItems = [
  { label: "Dashboard", to: "/", icon: <DashboardIcon /> },
  { label: "Projects", to: "/projects", icon: <WorkOutlineIcon /> },
  { label: "Customer CRM", to: "/customer-crm", icon: <PeopleOutlineIcon /> },
  { label: "Payment Trail", to: "/payment-trail", icon: <ReceiptLongOutlinedIcon /> },
  { label: "Document Trail", to: "/document-trail", icon: <DescriptionOutlinedIcon /> },
  { label: "Setting", to: "/setting", icon: <SettingsOutlinedIcon /> },
  { label: "Logout", to: "/logout", icon: <LogoutOutlinedIcon /> },
];

function Menu() {
  const navigate = useNavigate();
  const [openProjectModal, setOpenProjectModal] = useState(false);
  const [projectStep, setProjectStep] = useState("select");
  const [customers, setCustomers] = useState([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [mode, setMode] = useState("existing");
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [projectError, setProjectError] = useState("");
  const [newCustomer, setNewCustomer] = useState({
    name: "",
    email: "",
    phone: "",
    nric: "",
    company: "",
    unit: "",
    addressInput: "",
    postcode: "",
    city: "",
    state: "",
    notes: "",
  });
  const user = getStoredUser();
  const roleValue =
    user?.UserRole || user?.userRole || user?.userrole || "";
  const normalizedRole = String(roleValue).toLowerCase();
  const isPrivileged =
    normalizedRole === "admin" || normalizedRole === "webmin";

  const menuItems = isPrivileged ? fullMenuItems : agentMenuItems;
  const mainItems = menuItems.filter(
    (item) => item.label !== "Setting" && item.label !== "Logout",
  );
  const bottomItems = menuItems.filter(
    (item) => item.label === "Setting" || item.label === "Logout",
  );

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(`${TOKEN_KEY}_user`);
    localStorage.removeItem(`${TOKEN_KEY}_expiry`);
    navigate("/login");
  };

  const toTitleCase = (value) =>
    String(value || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");

  const getCurrentSessionDisplayName = () =>
    toTitleCase(user?.name || user?.username || "User");

  const getCustomerInitials = (name) => {
    const parts = String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!parts.length) return "XX";
    if (parts.length === 1) {
      const initial = parts[0][0]?.toUpperCase() || "X";
      return `${initial}${initial}`;
    }
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  };

  const buildCustomerId = (name) => {
    const dateCode = getDateCode();
    const random = String(Math.floor(1000 + Math.random() * 9000));
    const initials = getCustomerInitials(name);
    return `${dateCode}${random}${initials}`;
  };

  const toAgentCode = (name) => {
    const parts = String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!parts.length) return "AA";
    const firstLetter = (parts[0][0] || "A").toUpperCase();
    if (parts.length === 1) return `${firstLetter}${firstLetter}`;
    return parts
      .slice(0, 2)
      .map((part) => (part[0] || "").toUpperCase())
      .join("");
  };

  const getDateCode = (date = new Date()) => {
    const dd = String(date.getDate()).padStart(2, "0");
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const yy = String(date.getFullYear()).slice(-2);
    return `${dd}${mm}${yy}`;
  };

  const getProjectDateCode = (date = new Date()) => {
    const yy = String(date.getFullYear()).slice(-2);
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const dd = String(date.getDate()).padStart(2, "0");
    return `${yy}${mm}${dd}`;
  };

  const buildProjectId = (userName) => {
    const agentCode = toAgentCode(userName);
    const random = String(Math.floor(1000 + Math.random() * 9000));
    return `${agentCode}-${getProjectDateCode()}${random}-V1`;
  };

  const buildAddressLines = (value) => {
    const lines = String(value || "")
      .split(",")
      .map((line) => line.trim())
      .filter(Boolean);
    return lines.reduce((acc, line, index) => {
      acc[`line${index + 1}`] = line;
      return acc;
    }, {});
  };

  const normalizeCustomers = (list) =>
    list.map((row) => {
      const attrs = row?.attributes || row || {};
      return {
        id: row?.id || attrs?.id || "",
        documentId: row?.documentId || attrs?.documentId || "",
        name: attrs?.name ?? row?.name ?? "",
        phone: attrs?.phone ?? row?.phone ?? "",
        customerID: attrs?.customerID ?? row?.customerID ?? "",
        sharedIds: (
          attrs?.users_permissions_users?.data ||
          attrs?.users_permissions_users ||
          row?.users_permissions_users?.data ||
          row?.users_permissions_users ||
          []
        )
          .map((userItem) => {
            const userAttrs = userItem?.attributes || userItem || {};
            return (
              userItem?.documentId ||
              userAttrs?.documentId ||
              userItem?.id ||
              userAttrs?.id ||
              null
            );
          })
          .filter(Boolean),
      };
    });

  const loadCustomers = async () => {
    setLoadingCustomers(true);
    setProjectError("");
    try {
      const res = await fetchCustomers({ populate: "*" });
      const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      const normalized = normalizeCustomers(list);
      const userId = user?.documentId || user?.id || null;
      const filtered = !isPrivileged && userId
        ? normalized.filter((item) =>
            item.sharedIds?.some((id) => String(id) === String(userId)),
          )
        : normalized;
      setCustomers(filtered);
      if (!filtered.length) {
        setMode("new");
      } else if (mode !== "new") {
        setMode("existing");
      }
    } catch (err) {
      setProjectError(err?.message || "Failed to load customers");
      setCustomers([]);
      setMode("new");
    } finally {
      setLoadingCustomers(false);
    }
  };

  const handleOpenNewProjectModal = async () => {
    console.log("Open Create New Project modal");
    setOpenProjectModal(true);
    setProjectStep("select");
    setSelectedCustomerId("");
    await loadCustomers();
  };

  const handleCloseProjectModal = () => {
    setOpenProjectModal(false);
    setProjectStep("select");
    setProjectError("");
  };

  const handleCreateProject = async () => {
    try {
      setProjectError("");
      let targetCustomer = null;

      if (mode === "existing") {
        if (!selectedCustomerId) return;
        targetCustomer =
          customers.find((item) => String(item.id) === String(selectedCustomerId)) || null;
      } else {
        const payload = {
          name: toTitleCase(newCustomer.name),
          email: String(newCustomer.email || "").trim() || null,
          phone: newCustomer.phone === "" ? null : Number(newCustomer.phone),
          nric: newCustomer.nric === "" ? null : Number(newCustomer.nric),
          customerID: buildCustomerId(newCustomer.name),
          users_permissions_users: [user?.documentId || user?.id].filter(Boolean),
          company: newCustomer.company,
          address: {
            city: newCustomer.city,
            unit: newCustomer.unit,
            state: newCustomer.state,
            address: buildAddressLines(newCustomer.addressInput),
            postcode: newCustomer.postcode,
          },
          created: new Date().toISOString(),
          notes: newCustomer.notes,
        };
        const res = await createCustomer(payload);
        const created = res?.data || res || {};
        const attrs = created?.attributes || created || {};
        targetCustomer = {
          id: created?.id || attrs?.id || "",
          documentId: created?.documentId || attrs?.documentId || "",
          name: attrs?.name || payload.name,
          phone: attrs?.phone || payload.phone,
          customerID: attrs?.customerID || payload.customerID || "",
        };
      }

      if (!targetCustomer) {
        throw new Error("Missing customer for project");
      }

      const currentName = getCurrentSessionDisplayName();
      const projectID = buildProjectId(currentName);
      console.log("Generated projectID:", projectID);

      const projectRes = await createProject({
        projectID,
        users_permissions_user: user?.documentId || user?.id,
        customer_crm: targetCustomer.documentId || targetCustomer.id,
        dateCreated: new Date().toISOString(),
        dateStarted: null,
        projectItem: [],
        projectStatus: "Created",
        discount: 0,
        actualCost: 0,
        targetCost: 0,
        quoteSubtotal: 0,
      });
      const createdProject = projectRes?.data || projectRes || {};
      const projectAttrs = createdProject?.attributes || createdProject || {};
      const projectNumericId = createdProject?.id || projectAttrs?.id || null;
      const projectDocId =
        createdProject?.documentId || projectAttrs?.documentId || null;
      if (projectNumericId || projectDocId) {
        const ownerName = "System Update";
        const displayName = getCurrentSessionDisplayName();
        const customerName = targetCustomer?.name || "Customer";
        const logMessage = `${displayName} has created a project for ${customerName}. (${projectID})`;
        try {
          await createProjectLog({
            owner: ownerName,
            message: logMessage,
            timestamp: new Date().toISOString(),
            project: projectDocId || projectNumericId,
          });
        } catch {
          // avoid blocking project creation if log fails
        }
      }

      try {
        const usersRes = await fetchUsers({ populate: "*", allowUnprivileged: true });
        const usersList = Array.isArray(usersRes) ? usersRes : usersRes?.data || [];
        const adminUsers = usersList.filter((user) => {
          const roleValue = user?.UserRole || user?.userRole || user?.userrole || "";
          const normalizedRole = String(roleValue).toLowerCase();
          return normalizedRole === "admin" || normalizedRole === "webmin";
        });
        const displayName = getCurrentSessionDisplayName();
        const customerName = targetCustomer?.name || "Customer";
        const alertMessage = `${displayName} has create a new project ${projectID} for ${customerName}.`;
        await Promise.all(
          adminUsers.map((user) =>
            createAlert({
              message: alertMessage,
              timestamp: new Date().toISOString(),
              users_permissions_user: user?.documentId || user?.id,
              notify: true,
            }),
          ),
        );
      } catch {
        // ignore alert failures
      }

      navigate(`/projects/details/${encodeURIComponent(projectID)}`);
      handleCloseProjectModal();
    } catch (err) {
      setProjectError(err?.message || "Failed to create project");
    }
  };

  const handleNextStep = () => {
    if (mode === "existing" && !customers.length) return;
    setProjectStep("details");
  };

  return (
    <aside className="menu" style={{ minWidth: "16rem", maxWidth: "16rem"}}>
      <button type="button" className="menu-new" onClick={handleOpenNewProjectModal}>
        New Project
      </button>

      <nav className="menu-list">
        <div className="menu-group">
          {mainItems.map((item) => (
            <NavLink
              key={item.label}
              to={item.to}
              className={({ isActive }) =>
                `menu-link${isActive ? " active" : ""}`
              }
            >
              <span className="menu-icon">{item.icon}</span>
              <span className="menu-text">{item.label}</span>
            </NavLink>
          ))}
        </div>

        <div className="menu-group menu-group-bottom">
          {bottomItems.map((item) =>
          item.label === "Logout" ? (
            <button
              key={item.label}
              type="button"
              className="menu-link menu-logout"
              onClick={handleLogout}
            >
              <span className="menu-icon">{item.icon}</span>
              <span className="menu-text">{item.label}</span>
            </button>
          ) : (
            <NavLink
              key={item.label}
              to={item.to}
              className={({ isActive }) =>
                `menu-link${isActive ? " active" : ""}`
              }
            >
              <span className="menu-icon">{item.icon}</span>
              <span className="menu-text">{item.label}</span>
            </NavLink>
            ),
          )}
        </div>
      </nav>
      <Dialog
        open={openProjectModal}
        onClose={handleCloseProjectModal}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 4, border: "1px solid #303030", background: "radial-gradient(circle at 100% 0%, rgba(159, 47, 47,.12), transparent 34%), linear-gradient(145deg,#1b1b1b,#0f0f0f)", overflow: "hidden", minHeight: { sm: 560 } } }}
      >
        <DialogTitle sx={{ px: 3, pt: 3, pb: 2 }}>
          <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 2 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              <Box sx={{ width: 46, height: 46, borderRadius: 2.5, display: "grid", placeItems: "center", color: "#9f2f2f", bgcolor: "rgba(159, 47, 47,.12)", border: "1px solid rgba(159, 47, 47,.18)" }}><WorkOutlineIcon /></Box>
              <Box><Typography variant="h6" sx={{ fontWeight: 700 }}>Create new project</Typography><Typography variant="body2" sx={{ color: "#8f8f8f", mt: .25 }}>Connect the project to a customer profile.</Typography></Box>
            </Box>
            <IconButton onClick={handleCloseProjectModal} size="small" sx={{ color: "#888", mt: -.5 }}><CloseIcon fontSize="small" /></IconButton>
          </Box>
          <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1, mt: 2.5 }}>
            {[{ key: "select", number: "01", label: "Customer type" }, { key: "details", number: "02", label: "Customer details" }].map((step, index) => {
              const activeIndex = projectStep === "select" ? 0 : 1;
              const isActive = index === activeIndex;
              const isDone = index < activeIndex;
              return <Box key={step.key} sx={{ display: "flex", alignItems: "center", gap: 1, pb: 1.25, borderBottom: "2px solid", borderColor: isActive || isDone ? "#9f2f2f" : "#303030", color: isActive || isDone ? "#9f2f2f" : "#777" }}><Box sx={{ width: 25, height: 25, borderRadius: "50%", display: "grid", placeItems: "center", bgcolor: isActive || isDone ? "rgba(159, 47, 47,.12)" : "rgba(255,255,255,.04)", fontSize: ".7rem", fontWeight: 700 }}>{isDone ? <CheckCircleRoundedIcon sx={{ fontSize: 17 }} /> : step.number}</Box><Typography variant="caption" sx={{ fontWeight: 600 }}>{step.label}</Typography></Box>;
            })}
          </Box>
        </DialogTitle>
        <DialogContent dividers sx={{ px: 3, py: 2.5, borderColor: "#2b2b2b", "& .MuiOutlinedInput-root": { borderRadius: 2.25, bgcolor: "rgba(255,255,255,.02)" }, "& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "#9f2f2f" }, "& .MuiInputLabel-root.Mui-focused": { color: "#9f2f2f" } }}>
          {projectStep === "select" ? (
            <Box sx={{ mt: 0.5 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Who is this project for?</Typography>
              <Typography variant="body2" sx={{ color: "#8d8d8d", mt: .4, mb: 2.5 }}>Choose an existing customer or create a profile as part of this flow.</Typography>
              <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.5, mb: 1 }}>
                <Button
                  variant={mode === "existing" ? "contained" : "outlined"}
                  disabled={!customers.length}
                  onClick={() => setMode("existing")}
                  sx={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 1,
                    py: 3,
                    px: 2.5,
                    textTransform: "none",
                    borderRadius: 3,
                    color: mode === "existing" ? "#111" : "#ddd",
                    bgcolor: mode === "existing" ? "#9f2f2f" : "rgba(255,255,255,.025)",
                    borderColor: mode === "existing" ? "#9f2f2f" : "#343434",
                    "&:hover": { bgcolor: mode === "existing" ? "#b84a46" : "rgba(159, 47, 47,.05)", borderColor: "#9f2f2f" },
                    "&.Mui-disabled": {
                      backgroundColor: "#4a4a4a",
                      color: "#b3b3b3",
                    },
                  }}
                >
                  <Box sx={{ width: 52, height: 52, borderRadius: "50%", display: "grid", placeItems: "center", bgcolor: mode === "existing" ? "rgba(0,0,0,.1)" : "rgba(159, 47, 47,.1)", color: mode === "existing" ? "#111" : "#9f2f2f" }}><PersonSearchOutlinedIcon sx={{ fontSize: 27 }} /></Box>
                  <Typography sx={{ fontWeight: 700 }}>Existing customer</Typography><Typography variant="caption" sx={{ opacity: .7 }}>Use a saved CRM profile</Typography>
                </Button>
                <Button
                  variant={mode === "new" ? "contained" : "outlined"}
                  onClick={() => setMode("new")}
                  sx={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 1,
                    py: 3,
                    px: 2.5,
                    textTransform: "none",
                    borderRadius: 3,
                    color: mode === "new" ? "#111" : "#ddd",
                    bgcolor: mode === "new" ? "#9f2f2f" : "rgba(255,255,255,.025)",
                    borderColor: mode === "new" ? "#9f2f2f" : "#343434",
                    "&:hover": { bgcolor: mode === "new" ? "#b84a46" : "rgba(159, 47, 47,.05)", borderColor: "#9f2f2f" },
                    "&.Mui-disabled": {
                      backgroundColor: "#4a4a4a",
                      color: "#b3b3b3",
                    },
                  }}
                >
                  <Box sx={{ width: 52, height: 52, borderRadius: "50%", display: "grid", placeItems: "center", bgcolor: mode === "new" ? "rgba(0,0,0,.1)" : "rgba(159, 47, 47,.1)", color: mode === "new" ? "#111" : "#9f2f2f" }}><PersonAddAltOutlinedIcon sx={{ fontSize: 27 }} /></Box>
                  <Typography sx={{ fontWeight: 700 }}>New customer</Typography><Typography variant="caption" sx={{ opacity: .7 }}>Create a new CRM profile</Typography>
                </Button>
              </Box>
              {!customers.length && (
                <Typography variant="caption" sx={{ display: "block", mt: 1.5, color: "#9f2f2f" }}>
                  You have no recorded customer. Please select new customer to proceed.
                </Typography>
              )}
            </Box>
          ) : null}

          {loadingCustomers && <Box sx={{ display: "flex", alignItems: "center", gap: 1, my: 1 }}><CircularProgress size={16} sx={{ color: "#9f2f2f" }} /><Typography variant="body2" sx={{ color: "#999" }}>Loading customers...</Typography></Box>}
          {projectError && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {projectError}
            </Alert>
          )}

          {projectStep === "details" && mode === "existing" ? (
            <Box><Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Select a customer</Typography><Typography variant="body2" sx={{ color: "#8d8d8d", mt: .4, mb: 2 }}>Search the list by opening the selector below.</Typography><Select
              fullWidth
              value={selectedCustomerId}
              onChange={(e) => setSelectedCustomerId(e.target.value)}
              displayEmpty
              disabled={!customers.length}
            >
              <MenuItem value="">
                Select existing customer
              </MenuItem>
              {customers.map((customer) => (
                <MenuItem key={customer.id || customer.documentId} value={customer.id}>
                  {`${customer.name || "-"} - ${customer.phone ? `+60${customer.phone}` : "-"}`}
                </MenuItem>
              ))}
            </Select></Box>
          ) : null}

          {projectStep === "details" && mode === "new" ? (
            <Box
              sx={{
                display: "grid",
                gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                gap: 2,
              }}
            >
              <Box sx={{ gridColumn: "1 / -1", mb: -.5 }}><Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Customer profile</Typography><Typography variant="body2" sx={{ color: "#8d8d8d", mt: .4 }}>Enter the contact and location information for the new customer.</Typography></Box>
              <TextField
                label="Name"
                value={newCustomer.name}
                onChange={(e) =>
                  setNewCustomer((prev) => ({ ...prev, name: e.target.value }))
                }
                fullWidth
              />
              <TextField
                label="Email (Optional)"
                type="email"
                value={newCustomer.email}
                onChange={(e) =>
                  setNewCustomer((prev) => ({ ...prev, email: e.target.value }))
                }
                fullWidth
              />
              <TextField
                label="Phone"
                type="number"
                value={newCustomer.phone}
                onChange={(e) =>
                  setNewCustomer((prev) => ({ ...prev, phone: e.target.value }))
                }
                fullWidth
                InputProps={{
                  startAdornment: <InputAdornment position="start">+60</InputAdornment>,
                }}
              />
              <TextField
                label="NRIC"
                value={newCustomer.nric}
                onChange={(e) =>
                  setNewCustomer((prev) => ({ ...prev, nric: e.target.value }))
                }
                fullWidth
              />
              <TextField
                label="Company"
                value={newCustomer.company}
                onChange={(e) =>
                  setNewCustomer((prev) => ({ ...prev, company: e.target.value }))
                }
                fullWidth
              />
              <TextField
                label="Unit Number"
                value={newCustomer.unit}
                onChange={(e) =>
                  setNewCustomer((prev) => ({ ...prev, unit: e.target.value }))
                }
                fullWidth
              />
              <TextField
                label="Address (split by comma)"
                multiline
                minRows={3}
                value={newCustomer.addressInput}
                onChange={(e) =>
                  setNewCustomer((prev) => ({ ...prev, addressInput: e.target.value }))
                }
                fullWidth
                sx={{
                  gridColumn: { xs: "1", sm: "1 / span 2" },
                  "& .MuiOutlinedInput-root": {
                    height: "auto",
                    alignItems: "flex-start",
                  },
                }}
              />
              <TextField
                label="Postcode"
                value={newCustomer.postcode}
                onChange={(e) =>
                  setNewCustomer((prev) => ({ ...prev, postcode: e.target.value }))
                }
                fullWidth
              />
              <TextField
                label="City"
                value={newCustomer.city}
                onChange={(e) =>
                  setNewCustomer((prev) => ({ ...prev, city: e.target.value }))
                }
                fullWidth
              />
              <TextField
                label="State"
                value={newCustomer.state}
                onChange={(e) =>
                  setNewCustomer((prev) => ({ ...prev, state: e.target.value }))
                }
                fullWidth
              />
              <TextField
                label="Notes"
                multiline
                minRows={3}
                value={newCustomer.notes}
                onChange={(e) =>
                  setNewCustomer((prev) => ({ ...prev, notes: e.target.value }))
                }
                fullWidth
                sx={{
                  gridColumn: { xs: "1", sm: "1 / span 2" },
                  "& .MuiOutlinedInput-root": {
                    height: "auto",
                    alignItems: "flex-start",
                  },
                }}
              />
            </Box>
          ) : null}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, justifyContent: "space-between" }}>
          <Button
            onClick={
              projectStep === "details"
                ? () => setProjectStep("select")
                : handleCloseProjectModal
            }
          >
            {projectStep === "details" ? <ArrowBackRoundedIcon sx={{ mr: .75, fontSize: 19 }} /> : null}
            {projectStep === "details" ? "Back" : "Cancel"}
          </Button>
          {projectStep === "select" ? (
            <Button
              variant="contained"
              endIcon={<ArrowForwardRoundedIcon />}
              onClick={handleNextStep}
              disabled={mode === "existing" && !customers.length}
              sx={{ bgcolor: "#9f2f2f", color: "#111", textTransform: "none", borderRadius: 2.25, px: 2.5, "&:hover": { bgcolor: "#b84a46" } }}>
              Next
            </Button>
          ) : (
            <Button
              variant="contained"
              endIcon={<ArrowForwardRoundedIcon />}
              onClick={handleCreateProject}
              disabled={mode === "existing" && !selectedCustomerId}
              sx={{ bgcolor: "#9f2f2f", color: "#111", textTransform: "none", borderRadius: 2.25, px: 2.5, "&:hover": { bgcolor: "#b84a46" } }}>
              Create Project
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </aside>
  );
}

export default Menu;

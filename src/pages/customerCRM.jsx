import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  InputAdornment,
} from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import PersonAddAltOutlinedIcon from "@mui/icons-material/PersonAddAltOutlined";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import BusinessOutlinedIcon from "@mui/icons-material/BusinessOutlined";
import NotesOutlinedIcon from "@mui/icons-material/NotesOutlined";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import Header from "../component/header";
import Menu from "../component/menu";
import EmptyState from "../component/emptyState";
import {
  createCustomer,
  deleteCustomer,
  fetchCustomers,
  updateCustomer,
} from "../api/customerApi";

const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "app_token";

function CustomerCRM() {
  const sessionUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem(`${TOKEN_KEY}_user`) || "null");
    } catch {
      return null;
    }
  }, []);
  const sessionUserId = sessionUser?.documentId || sessionUser?.id || null;
  const sessionUserDocId = sessionUser?.documentId || null;
  const sessionUserNumericId = sessionUser?.id || null;
  const roleValue =
    sessionUser?.UserRole || sessionUser?.userRole || sessionUser?.userrole || "";
  const normalizedRole = String(roleValue).toLowerCase();
  const canSeeAll = normalizedRole === "admin" || normalizedRole === "webmin";
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editRow, setEditRow] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [form, setForm] = useState({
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

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError("");
    fetchCustomers({ populate: "*" })
      .then((res) => {
        if (!isMounted) return;
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        setRows(list);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err?.message || "Failed to load customers");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const tableRows = useMemo(
    () =>
      rows.map((row) => {
        const attrs = row?.attributes || row || {};
        return {
          id: row?.id || "",
          documentId: row?.documentId || attrs?.documentId || "",
          name: attrs?.name ?? row?.name ?? "-",
          email: attrs?.email ?? row?.email ?? "-",
          phone: attrs?.phone ?? row?.phone ?? "-",
          nric: attrs?.nric ?? row?.nric ?? "-",
          company: attrs?.company ?? row?.company ?? "-",
          sharedIds: (
            attrs?.users_permissions_users?.data ||
            attrs?.users_permissions_users ||
            row?.users_permissions_users?.data ||
            row?.users_permissions_users ||
            []
          )
            .map((user) => {
              const userAttrs = user?.attributes || user || {};
              return (
                user?.documentId ||
                userAttrs?.documentId ||
                user?.id ||
                userAttrs?.id ||
                null
              );
            })
            .filter(Boolean),
          address: attrs?.address ?? row?.address ?? null,
          created: attrs?.created ?? row?.created ?? "",
          notes: attrs?.notes ?? row?.notes ?? "-",
        };
      }),
    [rows],
  );

  const visibleRows = useMemo(() => {
    if (canSeeAll) return tableRows;
    return tableRows.filter((row) => {
      if (!sessionUserId) return false;
      return row.sharedIds?.some(
        (id) =>
          String(id) === String(sessionUserId) ||
          (sessionUserDocId && String(id) === String(sessionUserDocId)) ||
          (sessionUserNumericId && String(id) === String(sessionUserNumericId)),
      );
    });
  }, [tableRows, canSeeAll, sessionUserId, sessionUserDocId, sessionUserNumericId]);

  const filteredRows = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return visibleRows;
    return visibleRows.filter((row) =>
      [row.name, row.email, row.phone, row.company, JSON.stringify(row.address || {})]
        .some((value) => String(value || "").toLowerCase().includes(query)),
    );
  }, [visibleRows, searchQuery]);

  const customerSummary = useMemo(
    () => ({
      total: visibleRows.length,
      companies: new Set(
        visibleRows
          .map((row) => String(row.company || "").trim().toLowerCase())
          .filter((value) => value && value !== "-"),
      ).size,
      notes: visibleRows.filter(
        (row) => row.notes && String(row.notes).trim() !== "-",
      ).length,
    }),
    [visibleRows],
  );

  const resetForm = () => {
    setForm({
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

  const toTitleCase = (value) => {
    const text = String(value || "").trim();
    if (!text) return "";
    return text
      .split(/\s+/)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(" ");
  };

  const getDateCode = () => {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, "0");
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const yy = String(now.getFullYear()).slice(-2);
    return `${dd}${mm}${yy}`;
  };

  const getInitials = (name) => {
    const words = String(name || "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    if (!words.length) return "XX";
    if (words.length === 1) {
      const initial = words[0].charAt(0).toUpperCase();
      return `${initial}${initial}`;
    }
    return `${words[0].charAt(0)}${words[1].charAt(0)}`.toUpperCase();
  };

  const buildCustomerId = (name) => {
    const dateCode = getDateCode();
    const random = String(Math.floor(1000 + Math.random() * 9000));
    const initials = getInitials(name);
    return `${dateCode}${random}${initials}`;
  };

  const openAdd = () => {
    resetForm();
    setAddOpen(true);
  };

  const openEdit = (row) => {
    setEditRow(row);
    setForm({
      name: row.name === "-" ? "" : row.name,
      email: row.email === "-" ? "" : row.email,
      phone: row.phone === "-" ? "" : String(row.phone),
      nric: row.nric === "-" ? "" : row.nric,
      company: row.company === "-" ? "" : row.company,
      unit: row.address?.unit || "",
      addressInput: Object.values(row.address?.address || {}).join(", "),
      postcode: row.address?.postcode || "",
      city: row.address?.city || "",
      state: row.address?.state || "",
      notes: row.notes === "-" ? "" : row.notes,
    });
    setEditOpen(true);
  };

  const buildPayload = ({ includeCreated = false } = {}) => ({
    name: toTitleCase(form.name),
    email: String(form.email || "").trim() || null,
    phone: form.phone === "" ? null : Number(form.phone),
    nric: form.nric === "" ? null : Number(form.nric),
    company: form.company,
    address: {
      city: form.city,
      unit: form.unit,
      state: form.state,
      address: buildAddressLines(form.addressInput),
      postcode: form.postcode,
    },
    ...(includeCreated ? { created: new Date().toISOString() } : {}),
    notes: form.notes,
  });

  const saveAdd = async () => {
    try {
    const res = await createCustomer({
      ...buildPayload({ includeCreated: true }),
      customerID: buildCustomerId(form.name),
      users_permissions_users: sessionUserId ? [sessionUserId] : [],
    });
    const created = res?.data || res;
    setRows((prev) => [...prev, created]);
      setAddOpen(false);
    } catch (err) {
      setError(err?.message || "Failed to create customer");
    }
  };

  const saveEdit = async () => {
    const identifier = editRow?.documentId || editRow?.id;
    if (!identifier) return;
    try {
      const res = await updateCustomer(identifier, buildPayload());
      const updated = res?.data || res || {};
      const attrs = updated?.attributes || updated;
      setRows((prev) =>
        prev.map((row) =>
          row?.id === editRow.id
            ? {
                ...row,
                ...(row?.attributes
                  ? { attributes: { ...row.attributes, ...attrs } }
                  : { ...attrs }),
              }
            : row,
        ),
      );
      setEditOpen(false);
    } catch (err) {
      setError(err?.message || "Failed to update customer");
    }
  };

  const handleDelete = async (row) => {
    const identifier = row?.documentId || row?.id;
    if (!identifier) return;
    try {
      if (canSeeAll) {
        await deleteCustomer(identifier);
        setRows((prev) => prev.filter((item) => item?.id !== row.id));
        return;
      }
      const remainingShared = (row.sharedIds || []).filter(
        (id) =>
          String(id) !== String(sessionUserId) &&
          String(id) !== String(sessionUserDocId) &&
          String(id) !== String(sessionUserNumericId),
      );
      await updateCustomer(identifier, {
        users_permissions_users: remainingShared,
      });
      setRows((prev) => prev.filter((item) => item?.id !== row.id));
    } catch (err) {
      setError(err?.message || "Failed to delete customer");
    }
  };

  const formatAddressPreview = (address) => {
    if (!address || typeof address !== "object") return "-";
    const lines = address?.address && typeof address.address === "object"
      ? Object.keys(address.address)
          .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
          .map((key) => address.address[key])
      : [];
    const parts = [
      address.unit,
      ...lines,
      address.postcode,
      address.city,
      address.state,
    ].filter((part) => part !== undefined && part !== null && String(part).trim() !== "");
    return parts.length ? parts.join(", ") : "-";
  };

  const formatPhonePreview = (phone) => {
    if (phone === undefined || phone === null || phone === "" || phone === "-") {
      return "-";
    }
    return `+60${String(phone)}`;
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
                    Relationship workspace
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 700, mt: -0.5 }}>
                    Customer CRM
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#999", mt: 0.5 }}>
                    Manage customer details, companies, addresses, and notes.
                  </Typography>
                </div>
                <Button
                  variant="contained"
                  onClick={openAdd}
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
                  Add Customer
                </Button>
              </div>
              <div
                style={{
                  display: "flex",
                  flex: 1,
                  flexDirection: "column",
                  padding: "0.75rem 1rem 1rem",
                  gap: "1rem",
                  minHeight: 0,
                  overflow: "auto",
                }}
              >
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                    gap: "1rem",
                  }}
                >
                  {[
                    { label: "Customers", value: customerSummary.total, icon: <GroupsOutlinedIcon />, color: "#9f2f2f" },
                    { label: "Companies", value: customerSummary.companies, icon: <BusinessOutlinedIcon />, color: "#9f2f2f" },
                    { label: "Customers with notes", value: customerSummary.notes, icon: <NotesOutlinedIcon />, color: "#9f2f2f" },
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
                          color: item.color,
                          backgroundColor: `${item.color}18`,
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
                </div>
                <div
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    minHeight: 520,
                    background: "linear-gradient(145deg, #181818, #111111)",
                    border: "1px solid #292929",
                    borderRadius: 20,
                    overflow: "hidden",
                  }}
                >
                  <Box
                    sx={{
                      p: 1.5,
                      borderBottom: "1px solid #292929",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 2,
                    }}
                  >
                    <Box>
                      <Typography variant="h6" sx={{ fontWeight: 650 }}>
                        Customer directory
                      </Typography>
                      <Typography variant="caption" sx={{ color: "#888" }}>
                        {filteredRows.length} record{filteredRows.length === 1 ? "" : "s"}
                      </Typography>
                    </Box>
                    <TextField
                      size="small"
                      placeholder="Search customers..."
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <SearchOutlinedIcon fontSize="small" />
                          </InputAdornment>
                        ),
                      }}
                      sx={{ width: 320 }}
                    />
                  </Box>
                  {loading ? (
                    <div style={{ display: "flex", justifyContent: "center", padding: "1rem" }}>
                      <CircularProgress size={24} />
                    </div>
                  ) : error ? (
                    <Alert severity="error">{error}</Alert>
                  ) : (
                    <TableContainer sx={{ flex: 1, overflow: "auto" }}>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>Name</TableCell>
                            <TableCell>Email</TableCell>
                            <TableCell>Phone</TableCell>
                            <TableCell>Company</TableCell>
                            <TableCell>Address</TableCell>
                            <TableCell>Notes</TableCell>
                            <TableCell align="right"></TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {filteredRows.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={7}>
                                <EmptyState minHeight={150} icon={<GroupsOutlinedIcon sx={{ fontSize: 38, opacity: 0.8 }} />}>
                                  No customers found
                                </EmptyState>
                              </TableCell>
                            </TableRow>
                          ) : (
                            filteredRows.map((row) => (
                              <TableRow key={String(row.id)} hover>
                                <TableCell>
                                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
                                    <Avatar
                                      sx={{
                                        width: 32,
                                        height: 32,
                                        fontSize: 12,
                                        fontWeight: 700,
                                        color: "#111",
                                        backgroundColor: "#9f2f2f",
                                      }}
                                    >
                                      {getInitials(row.name)}
                                    </Avatar>
                                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                      {row.name}
                                    </Typography>
                                  </Box>
                                </TableCell>
                                <TableCell>{row.email}</TableCell>
                                <TableCell>{formatPhonePreview(row.phone)}</TableCell>
                                <TableCell>{row.company}</TableCell>
                                <TableCell>{formatAddressPreview(row.address)}</TableCell>
                                <TableCell>{row.notes}</TableCell>
                                <TableCell align="right">
                                  <Tooltip title="Edit" arrow>
                                    <IconButton
                                      size="small"
                                      onClick={() => openEdit(row)}
                                    >
                                      <EditOutlinedIcon fontSize="small" />
                                    </IconButton>
                                  </Tooltip>
                                  <Tooltip title="Delete" arrow>
                                    <IconButton
                                      size="small"
                                      onClick={() => handleDelete(row)}
                                    >
                                      <DeleteOutlineIcon fontSize="small" />
                                    </IconButton>
                                  </Tooltip>
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Dialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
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
                Add Customer
              </Typography>
              <Typography variant="body2" sx={{ color: "#888", mt: 0.25 }}>
                Create a customer profile with contact and address information.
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
          <CustomerForm form={form} setForm={setForm} />
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
          <Button
            onClick={() => setAddOpen(false)}
            sx={{ textTransform: "none", color: "#bbb", borderRadius: 2 }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={saveAdd}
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
            Save
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Customer</DialogTitle>
        <DialogContent>
          <CustomerForm form={form} setForm={setForm} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={saveEdit}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

function CustomerForm({ form, setForm }) {
  const setField = (key, value) =>
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
        gap: 2,
        mt: 1,
        "& .MuiOutlinedInput-root": {
          borderRadius: 2,
          backgroundColor: "rgba(255,255,255,0.02)",
          "&:hover .MuiOutlinedInput-notchedOutline": {
            borderColor: "rgba(159, 47, 47, 0.45)",
          },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
            borderColor: "#9f2f2f",
          },
        },
      }}
    >
      <TextField
        label="Name"
        fullWidth
        value={form.name}
        onChange={(e) => setField("name", e.target.value)}
      />
      <TextField
        label="Email (Optional)"
        type="email"
        fullWidth
        value={form.email}
        onChange={(e) => setField("email", e.target.value)}
      />
      <TextField
        label="Phone"
        type="number"
        fullWidth
        value={form.phone}
        onChange={(e) => setField("phone", e.target.value)}
        InputProps={{
          startAdornment: <InputAdornment position="start">+60</InputAdornment>,
        }}
      />
      <TextField
        label="NRIC"
        fullWidth
        value={form.nric}
        onChange={(e) => setField("nric", e.target.value)}
      />
      <TextField
        label="Company"
        fullWidth
        value={form.company}
        onChange={(e) => setField("company", e.target.value)}
      />
      <TextField
        label="Unit Number"
        fullWidth
        value={form.unit}
        onChange={(e) => setField("unit", e.target.value)}
      />
      <TextField
        label="Address"
        fullWidth
        multiline
        minRows={3}
        value={form.addressInput}
        onChange={(e) => setField("addressInput", e.target.value)}
        sx={{
          "& .MuiOutlinedInput-root": {
            height: "auto",
            alignItems: "flex-start",
          },
          gridColumn: { xs: "1", sm: "1 / span 2" },
        }}
      />
      <TextField
        label="Postcode"
        fullWidth
        value={form.postcode}
        onChange={(e) => setField("postcode", e.target.value)}
      />
      <TextField
        label="City"
        fullWidth
        value={form.city}
        onChange={(e) => setField("city", e.target.value)}
      />
      <TextField
        label="State"
        fullWidth
        value={form.state}
        onChange={(e) => setField("state", e.target.value)}
      />
      <TextField
        label="Notes"
        fullWidth
        multiline
        minRows={3}
        value={form.notes}
        onChange={(e) => setField("notes", e.target.value)}
        sx={{
          "& .MuiOutlinedInput-root": {
            height: "auto",
            alignItems: "flex-start",
          },
          gridColumn: { xs: "1", sm: "1 / span 2" },
        }}
      />
    </Box>
  );
}

export default CustomerCRM;

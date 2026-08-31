import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Button,
  FormControlLabel,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import EmptyState from "../component/emptyState";
import Header from "../component/header";
import Menu from "../component/menu";
import {
  createPaymentTerm,
  deletePaymentTerm,
  fetchPaymentTerms,
  updatePaymentTerm,
} from "../api/paymentTermsApi";

function PaymentTerm() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [addTerm, setAddTerm] = useState("");
  const [addPercentage, setAddPercentage] = useState("");
  const [addIsDefault, setAddIsDefault] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editRow, setEditRow] = useState(null);
  const [editTerm, setEditTerm] = useState("");
  const [editPercentage, setEditPercentage] = useState("");
  const [editIsDefault, setEditIsDefault] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError("");

    fetchPaymentTerms()
      .then((res) => {
        if (!isMounted) return;
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        setRows(list);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err?.message || "Failed to load payment terms");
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
      rows
        .map((row) => {
          const attrs = row?.attributes || row || {};
          return {
            id: row?.id || "-",
            documentId: row?.documentId || attrs?.documentId || "",
            term: attrs?.term ?? row?.term ?? "-",
            percentage: attrs?.percentage ?? row?.percentage ?? "-",
            isDefault: Boolean(attrs?.isDefault ?? row?.isDefault ?? false),
            createdAt: attrs?.createdAt || row?.createdAt || "",
          };
        })
        .sort((a, b) => {
          if (a.isDefault && b.isDefault) {
            const aTime = new Date(a.createdAt || 0).getTime();
            const bTime = new Date(b.createdAt || 0).getTime();
            const aSafe = Number.isFinite(aTime) ? aTime : 0;
            const bSafe = Number.isFinite(bTime) ? bTime : 0;
            return aSafe - bSafe;
          }
          if (a.isDefault === b.isDefault) return 0;
          return a.isDefault ? 1 : -1;
        }),
    [rows],
  );

  const handleOpenEdit = (row) => {
    setEditRow(row);
    setEditTerm(String(row.term ?? ""));
    setEditPercentage(String(row.percentage ?? ""));
    setEditIsDefault(Boolean(row.isDefault));
    setEditOpen(true);
  };

  const handleSaveEdit = async () => {
    const identifier = editRow?.documentId || editRow?.id;
    if (!identifier) return;
    try {
      const payload = {
        term: editTerm,
        percentage:
          editIsDefault || editPercentage === "" ? null : Number(editPercentage),
        isDefault: editIsDefault,
      };
      const res = await updatePaymentTerm(identifier, payload);
      const updated = res?.data || res || {};
      const attrs = updated?.attributes || updated;
      setRows((prev) =>
        prev.map((row) =>
          row?.id === editRow.id
            ? {
                ...row,
                ...(row?.attributes
                  ? {
                      attributes: {
                        ...row.attributes,
                        term: attrs?.term,
                        percentage: attrs?.percentage,
                        isDefault: attrs?.isDefault,
                      },
                    }
                  : { term: attrs?.term, percentage: attrs?.percentage }),
              }
            : row,
        ),
      );
      setEditOpen(false);
    } catch (err) {
      setError(err?.message || "Failed to update payment term");
    }
  };

  const handleDelete = async (id, documentId) => {
    const identifier = documentId || id;
    try {
      await deletePaymentTerm(identifier);
      setRows((prev) => prev.filter((row) => row?.id !== id));
    } catch (err) {
      setError(err?.message || "Failed to delete payment term");
    }
  };

  const handleOpenAdd = () => {
    setAddTerm("");
    setAddPercentage("");
    setAddIsDefault(false);
    setAddOpen(true);
  };

  const handleSaveAdd = async () => {
    try {
      const payload = {
        term: addTerm,
        percentage: addIsDefault || addPercentage === "" ? null : Number(addPercentage),
        isDefault: addIsDefault,
      };
      const res = await createPaymentTerm(payload);
      const created = res?.data || res;
      setRows((prev) => [...prev, created]);
      setAddOpen(false);
    } catch (err) {
      setError(err?.message || "Failed to create payment term");
    }
  };

  const dialogPaperSx = {
    borderRadius: 4,
    border: "1px solid #303030",
    background: "radial-gradient(circle at 100% 0%, rgba(159, 47, 47, 0.12), transparent 36%), linear-gradient(145deg, #1b1b1b, #101010)",
    overflow: "hidden",
  };
  const fieldSx = {
    "& .MuiOutlinedInput-root": {
      "&.Mui-focused fieldset": { borderColor: "#9f2f2f" },
    },
    "& .MuiInputLabel-root.Mui-focused": { color: "#9f2f2f" },
  };
  const renderDialog = ({ open, onClose, title, subtitle, term, setTerm, percentage, setPercentage, isDefault, setIsDefault, onSave }) => (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth PaperProps={{ sx: dialogPaperSx }}>
      <DialogTitle sx={{ px: 3, pt: 3, pb: 2 }}>
        <Box sx={{ display: "flex", gap: 1.5, alignItems: "center" }}>
          <Box sx={{ width: 42, height: 42, borderRadius: 2.5, display: "grid", placeItems: "center", bgcolor: "rgba(159, 47, 47,.13)", color: "#9f2f2f" }}><PaymentsOutlinedIcon /></Box>
          <Box><Typography variant="h6" fontWeight={700}>{title}</Typography><Typography variant="body2" color="text.secondary">{subtitle}</Typography></Box>
        </Box>
      </DialogTitle>
      <DialogContent dividers sx={{ px: 3, py: 2, borderColor: "#2b2b2b" }}>
        <TextField margin="normal" label="Term" fullWidth multiline minRows={4} value={term} onChange={(e) => setTerm(e.target.value)} sx={{ ...fieldSx, "& .MuiOutlinedInput-root": { ...fieldSx["& .MuiOutlinedInput-root"], height: "auto", alignItems: "flex-start" } }} />
        <FormControlLabel control={<Switch checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} sx={{ "& .MuiSwitch-switchBase.Mui-checked": { color: "#9f2f2f" }, "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": { bgcolor: "#9f2f2f" } }} />} label="Set as default" />
        <TextField margin="normal" label="Percentage" type="number" fullWidth disabled={isDefault} value={percentage} onChange={(e) => setPercentage(e.target.value)} sx={fieldSx} />
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}><Button onClick={onClose} sx={{ color: "#bdbdbd", textTransform: "none" }}>Cancel</Button><Button variant="contained" onClick={onSave} sx={{ bgcolor: "#9f2f2f", color: "#0a0a0a", textTransform: "none", "&:hover": { bgcolor: "#b84a46" } }}>Save</Button></DialogActions>
    </Dialog>
  );

  return (
    <>
      <div className="mainPageLayout"><Header /><div style={{ display: "flex", flex: 1, minHeight: 0 }}><Menu />
        <div style={{ padding: "1rem", flex: 1, minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column" }}>
        <div className="mainPage" style={{ position: "relative", overflow: "hidden", background: "radial-gradient(circle at 90% -15%, rgba(159, 47, 47, 0.1), transparent 30%), #0a0a0a" }}>
          <Box sx={{ flex: "0 0 auto", px: 3, pt: 3, pb: 1.5, display: "flex", justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" }, gap: 2, flexDirection: { xs: "column", sm: "row" } }}>
            <Box><Typography variant="overline" sx={{ color: "#9f2f2f", letterSpacing: "0.16em" }}>Configuration</Typography><Typography variant="h4" sx={{ fontWeight: 700, mt: -0.5 }}>Payment Terms</Typography><Typography variant="body2" sx={{ color: "#999", mt: 0.5 }}>Manage contract payment stages and default terms.</Typography></Box>
            <Button variant="contained" startIcon={<AddCircleOutlineIcon />} onClick={handleOpenAdd} sx={{ mr: 2, bgcolor: "#9f2f2f", color: "#090909", textTransform: "none", borderRadius: 2.5, "&:hover": { bgcolor: "#b84a46" } }}>Add New Term</Button>
          </Box>
          <Box sx={{ m: "0.75rem 1rem 1rem", flex: 1, minHeight: 0, borderRadius: "20px", border: "1px solid #292929", background: "linear-gradient(145deg, #181818, #111)", overflow: "hidden", display: "flex", flexDirection: "column" }}>
            {loading ? <Box sx={{ flex: 1, display: "grid", placeItems: "center" }}><CircularProgress size={28} sx={{ color: "#9f2f2f" }} /></Box> : error ? <Alert severity="error" sx={{ m: 2 }}>{error}</Alert> :
              <TableContainer sx={{ flex: 1, overflow: "auto" }}><Table size="small"><TableHead><TableRow>{["Term", "Percentage", "Status", ""].map((label, index) => <TableCell key={index} align={index === 3 ? "right" : "left"}>{label}</TableCell>)}</TableRow></TableHead>
                <TableBody>{tableRows.length === 0 ? <TableRow><TableCell colSpan={4} sx={{ color: "text.secondary", border: 0 }}><EmptyState minHeight={150} icon={<PaymentsOutlinedIcon sx={{ fontSize: 38, opacity: 0.8 }} />}>No payment terms found</EmptyState></TableCell></TableRow> : tableRows.map((row) => <TableRow key={String(row.id)} hover sx={{ "& td": { borderColor: "#272727" } }}>
                  <TableCell><Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}><Box sx={{ width: 32, height: 32, flex: "0 0 auto", borderRadius: 2, display: "grid", placeItems: "center", bgcolor: "rgba(159, 47, 47,.1)", color: "#9f2f2f" }}><PaymentsOutlinedIcon sx={{ fontSize: 18 }} /></Box><Typography variant="body2" sx={{ fontWeight: 600 }}>{row.term}</Typography></Box></TableCell>
                  <TableCell sx={{ color: "#d6d6d6" }}>{row.percentage === "-" || row.percentage === null || row.percentage === "" ? "—" : `${row.percentage}%`}</TableCell>
                  <TableCell><Chip size="small" label={row.isDefault ? "Default" : "Standard"} sx={{ bgcolor: row.isDefault ? "rgba(159, 47, 47,.15)" : "rgba(255,255,255,.07)", color: row.isDefault ? "#9f2f2f" : "#bdbdbd", fontWeight: 700 }} /></TableCell>
                  <TableCell align="right"><Tooltip title="Edit" arrow><IconButton size="small" onClick={() => handleOpenEdit(row)} sx={{ color: "#9f2f2f" }}><EditOutlinedIcon fontSize="small" /></IconButton></Tooltip><Tooltip title="Delete" arrow><IconButton size="small" onClick={() => handleDelete(row.id, row.documentId)} sx={{ color: "#ef7770" }}><DeleteOutlineIcon fontSize="small" /></IconButton></Tooltip></TableCell>
                </TableRow>)}</TableBody></Table></TableContainer>}
          </Box>
        </div></div></div></div>
      {renderDialog({ open: addOpen, onClose: () => setAddOpen(false), title: "Add Payment Term", subtitle: "Create a new payment stage.", term: addTerm, setTerm: setAddTerm, percentage: addPercentage, setPercentage: setAddPercentage, isDefault: addIsDefault, setIsDefault: setAddIsDefault, onSave: handleSaveAdd })}
      {renderDialog({ open: editOpen, onClose: () => setEditOpen(false), title: "Edit Payment Term", subtitle: "Update this payment stage.", term: editTerm, setTerm: setEditTerm, percentage: editPercentage, setPercentage: setEditPercentage, isDefault: editIsDefault, setIsDefault: setEditIsDefault, onSave: handleSaveEdit })}
    </>
  );
}

export default PaymentTerm;

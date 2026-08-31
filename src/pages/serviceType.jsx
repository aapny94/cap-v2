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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Switch,
  Typography,
} from "@mui/material";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import DragIndicatorIcon from "@mui/icons-material/DragIndicator";
import Header from "../component/header";
import Menu from "../component/menu";
import EmptyState from "../component/emptyState";
import {
  createServiceType,
  deleteServiceType,
  fetchServiceTypes,
  updateServiceType,
} from "../api/serviceApi";

function ServiceType() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reordering, setReordering] = useState(false);
  const [draggingId, setDraggingId] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [addTypes, setAddTypes] = useState("");
  const [addComment, setAddComment] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [editRow, setEditRow] = useState(null);
  const [editTypes, setEditTypes] = useState("");
  const [editComment, setEditComment] = useState("");

  useEffect(() => {
    let isMounted = true;

    fetchServiceTypes({ populate: "*" })
      .then((res) => {
        if (!isMounted) return;
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        setRows(list);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err?.message || "Failed to load service types");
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
          id: row?.id || "-",
          documentId: row?.documentId || attrs?.documentId || "",
          types: attrs?.Types ?? row?.Types ?? "-",
          comment: attrs?.comment ?? row?.comment ?? "-",
          isAble: Boolean(attrs?.isAble ?? row?.isAble ?? false),
          position:
            attrs?.position ?? row?.position ?? null,
        };
      }),
    [rows],
  );

  const handleOpenAdd = () => {
    setAddTypes("");
    setAddComment("");
    setAddOpen(true);
  };

  const handleSaveAdd = async () => {
    try {
      const usedPositions = tableRows
        .map((row) => Number(row.position))
        .filter((value) => Number.isFinite(value) && value > 0);
      const nextPosition = usedPositions.length ? Math.max(...usedPositions) + 1 : 1;
      const payload = {
        Types: addTypes,
        comment: addComment,
        isAble: true,
        position: nextPosition,
      };
      const res = await createServiceType(payload);
      const created = res?.data || res;
      setRows((prev) => [...prev, created]);
      setAddOpen(false);
    } catch (err) {
      setError(err?.message || "Failed to create service type");
    }
  };

  const handleOpenEdit = (row) => {
    setEditRow(row);
    setEditTypes(String(row.types ?? ""));
    setEditComment(String(row.comment ?? ""));
    setEditOpen(true);
  };

  const handleSaveEdit = async () => {
    const identifier = editRow?.documentId || editRow?.id;
    if (!identifier) return;
    try {
      const payload = {
        Types: editTypes,
        comment: editComment,
      };
      const res = await updateServiceType(identifier, payload);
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
                        Types: attrs?.Types,
                        comment: attrs?.comment,
                        isAble: attrs?.isAble,
                      },
                    }
                  : {
                      Types: attrs?.Types,
                      comment: attrs?.comment,
                      isAble: attrs?.isAble,
                    }),
              }
            : row,
        ),
      );
      setEditOpen(false);
    } catch (err) {
      setError(err?.message || "Failed to update service type");
    }
  };

  const handleDelete = async (id, documentId) => {
    const identifier = documentId || id;
    const confirmed = window.confirm(
      "Delete this service type and all linked service list items?",
    );
    if (!confirmed) return;
    try {
      await deleteServiceType(identifier);
      setRows((prev) => prev.filter((row) => row?.id !== id));
    } catch (err) {
      setError(err?.message || "Failed to delete service type");
    }
  };

  const handleToggleEnabled = async (row, checked) => {
    const identifier = row.documentId || row.id;
    if (!identifier) return;
    try {
      await updateServiceType(identifier, { isAble: checked });
      setRows((prev) =>
        prev.map((item) =>
          item?.id === row.id
            ? {
                ...item,
                ...(item?.attributes
                  ? {
                      attributes: {
                        ...item.attributes,
                        isAble: checked,
                      },
                    }
                  : { isAble: checked }),
              }
            : item,
        ),
      );
    } catch (err) {
      setError(err?.message || "Failed to update service type");
    }
  };

  const reorderRows = (list, sourceId, targetId) => {
    const sourceIndex = list.findIndex((item) => String(item.id) === String(sourceId));
    const targetIndex = list.findIndex((item) => String(item.id) === String(targetId));
    if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return list;
    const next = [...list];
    const [moved] = next.splice(sourceIndex, 1);
    next.splice(targetIndex, 0, moved);
    return next;
  };

  const mapRowsWithNextPositions = (nextTableRows, currentRows) => {
    const byId = new Map(
      currentRows.map((item) => {
        const attrs = item?.attributes || item || {};
        const id = item?.id || attrs?.id;
        return [String(id), item];
      }),
    );

    return nextTableRows.map((item, index) => {
      const existing = byId.get(String(item.id));
      if (!existing) return existing;
      if (existing?.attributes) {
        return {
          ...existing,
          attributes: {
            ...existing.attributes,
            position: index + 1,
          },
        };
      }
      return {
        ...existing,
        position: index + 1,
      };
    }).filter(Boolean);
  };

  const handleDropRow = async (targetRowId) => {
    if (!draggingId || String(draggingId) === String(targetRowId)) {
      setDraggingId("");
      return;
    }

    const previousRows = rows;
    const nextTableRows = reorderRows(tableRows, draggingId, targetRowId);
    const rowsWithNextPositions = mapRowsWithNextPositions(nextTableRows, rows);
    const updates = nextTableRows.map((row, index) => ({
      identifier: row.documentId || row.id,
      position: index + 1,
    }));

    setRows(rowsWithNextPositions);
    setDraggingId("");
    setReordering(true);
    setError("");

    try {
      await Promise.all(
        updates.map((item) => updateServiceType(item.identifier, { position: item.position })),
      );
    } catch (err) {
      setRows(previousRows);
      setError(err?.message || "Failed to reorder service types");
    } finally {
      setReordering(false);
    }
  };

  const dialogPaperSx = { borderRadius: 4, border: "1px solid #303030", background: "radial-gradient(circle at 100% 0%, rgba(159, 47, 47, 0.12), transparent 36%), linear-gradient(145deg, #1b1b1b, #101010)", overflow: "hidden" };
  const fieldSx = { "& .MuiOutlinedInput-root": { "&.Mui-focused fieldset": { borderColor: "#9f2f2f" } }, "& .MuiInputLabel-root.Mui-focused": { color: "#9f2f2f" } };
  const renderDialog = ({ open, onClose, title, subtitle, type, setType, comment, setComment, onSave }) => (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth PaperProps={{ sx: dialogPaperSx }}>
      <DialogTitle sx={{ px: 3, pt: 3, pb: 2 }}><Box sx={{ display: "flex", gap: 1.5, alignItems: "center" }}><Box sx={{ width: 42, height: 42, borderRadius: 2.5, display: "grid", placeItems: "center", bgcolor: "rgba(159, 47, 47,.13)", color: "#9f2f2f" }}><CategoryOutlinedIcon /></Box><Box><Typography variant="h6" fontWeight={700}>{title}</Typography><Typography variant="body2" color="text.secondary">{subtitle}</Typography></Box></Box></DialogTitle>
      <DialogContent dividers sx={{ px: 3, py: 2, borderColor: "#2b2b2b" }}><TextField margin="normal" label="Type" fullWidth value={type} onChange={(e) => setType(e.target.value)} sx={fieldSx} /><TextField margin="normal" label="Comment" fullWidth multiline minRows={3} value={comment} onChange={(e) => setComment(e.target.value)} sx={{ ...fieldSx, "& .MuiOutlinedInput-root": { ...fieldSx["& .MuiOutlinedInput-root"], height: "auto", alignItems: "flex-start" } }} /></DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}><Button onClick={onClose} sx={{ color: "#bdbdbd", textTransform: "none" }}>Cancel</Button><Button variant="contained" onClick={onSave} sx={{ bgcolor: "#9f2f2f", color: "#090909", textTransform: "none", "&:hover": { bgcolor: "#b84a46" } }}>Save</Button></DialogActions>
    </Dialog>
  );

  return (
    <>
      <div className="mainPageLayout"><Header /><div style={{ display: "flex", flex: 1, minHeight: 0 }}><Menu />
        <div style={{ padding: "1rem", flex: 1, minWidth: 0, minHeight: 0, display: "flex", flexDirection: "column" }}>
        <div className="mainPage" style={{ position: "relative", overflow: "hidden", background: "radial-gradient(circle at 90% -15%, rgba(159, 47, 47, 0.1), transparent 30%), #0a0a0a" }}>
          <Box sx={{ flex: "0 0 auto", px: 3, pt: 3, pb: 1.5, display: "flex", justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" }, gap: 2, flexDirection: { xs: "column", sm: "row" } }}>
            <Box><Typography variant="overline" sx={{ color: "#9f2f2f", letterSpacing: "0.16em" }}>Configuration</Typography><Typography variant="h4" sx={{ fontWeight: 700, mt: -0.5 }}>Service Types</Typography><Typography variant="body2" sx={{ color: "#999", mt: 0.5 }}>Organize service categories, availability, and display order.</Typography></Box>
            <Button variant="contained" startIcon={<AddCircleOutlineIcon />} onClick={handleOpenAdd} disabled={reordering} sx={{ mr: 2, bgcolor: "#9f2f2f", color: "#090909", textTransform: "none", borderRadius: 2.5, "&:hover": { bgcolor: "#b84a46" } }}>Add New Type</Button>
          </Box>
          <Box sx={{ m: "0.75rem 1rem 1rem", flex: 1, minHeight: 0, borderRadius: "20px", border: "1px solid #292929", background: "linear-gradient(145deg, #181818, #111)", overflow: "hidden", display: "flex", flexDirection: "column" }}>
            {loading ? <Box sx={{ flex: 1, display: "grid", placeItems: "center" }}><CircularProgress size={28} sx={{ color: "#9f2f2f" }} /></Box> : error ? <Alert severity="error" sx={{ m: 2 }}>{error}</Alert> :
              <TableContainer sx={{ flex: 1, overflow: "auto" }}><Table size="small"><TableHead><TableRow>{["", "Type", "Comment", "Status", "Enabled", ""].map((label, index) => <TableCell key={index} align={index === 5 ? "right" : "left"} sx={{ width: index === 0 ? 52 : "auto" }}>{label}</TableCell>)}</TableRow></TableHead>
                <TableBody>{tableRows.length === 0 ? <TableRow><TableCell colSpan={6} sx={{ color: "text.secondary", border: 0 }}><EmptyState minHeight={150} icon={<CategoryOutlinedIcon sx={{ fontSize: 38, opacity: 0.8 }} />}>No service types found</EmptyState></TableCell></TableRow> : tableRows.map((row) => <TableRow key={String(row.id)} onDragOver={(event) => event.preventDefault()} onDrop={() => handleDropRow(String(row.id))} hover sx={{ opacity: draggingId && String(draggingId) === String(row.id) ? 0.6 : 1, "& td": { borderColor: "#272727" } }}>
                  <TableCell><IconButton size="small" disabled={reordering} draggable={!reordering} onDragStart={() => setDraggingId(String(row.id))} onDragEnd={() => setDraggingId("")} sx={{ cursor: reordering ? "progress" : "grab", color: "#777" }}><DragIndicatorIcon fontSize="small" /></IconButton></TableCell>
                  <TableCell><Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}><Box sx={{ width: 32, height: 32, flex: "0 0 auto", borderRadius: 2, display: "grid", placeItems: "center", bgcolor: "rgba(159, 47, 47,.1)", color: "#9f2f2f" }}><CategoryOutlinedIcon sx={{ fontSize: 18 }} /></Box><Typography variant="body2" sx={{ fontWeight: 600 }}>{row.types}</Typography></Box></TableCell>
                  <TableCell sx={{ color: "#aaa", maxWidth: 420 }}>{row.comment || "—"}</TableCell><TableCell><Chip size="small" label={row.isAble ? "Active" : "Inactive"} sx={{ bgcolor: row.isAble ? "rgba(86,190,140,.13)" : "rgba(255,255,255,.06)", color: row.isAble ? "#72d5a6" : "#999", fontWeight: 700 }} /></TableCell>
                  <TableCell><Switch checked={row.isAble} disabled={reordering} onChange={(e) => handleToggleEnabled(row, e.target.checked)} sx={{ "& .MuiSwitch-switchBase.Mui-checked": { color: "#9f2f2f" }, "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": { bgcolor: "#9f2f2f" } }} /></TableCell>
                  <TableCell align="right"><Tooltip title="Edit" arrow><IconButton size="small" disabled={reordering} onClick={() => handleOpenEdit(row)} sx={{ color: "#9f2f2f" }}><EditOutlinedIcon fontSize="small" /></IconButton></Tooltip><Tooltip title="Delete" arrow><IconButton size="small" disabled={reordering} onClick={() => handleDelete(row.id, row.documentId)} sx={{ color: "#ef7770" }}><DeleteOutlineIcon fontSize="small" /></IconButton></Tooltip></TableCell>
                </TableRow>)}</TableBody></Table></TableContainer>}
          </Box>
        </div></div></div></div>
      {renderDialog({ open: addOpen, onClose: () => setAddOpen(false), title: "Add Service Type", subtitle: "Create a category for your services.", type: addTypes, setType: setAddTypes, comment: addComment, setComment: setAddComment, onSave: handleSaveAdd })}
      {renderDialog({ open: editOpen, onClose: () => setEditOpen(false), title: "Edit Service Type", subtitle: "Update this service category.", type: editTypes, setType: setEditTypes, comment: editComment, setComment: setEditComment, onSave: handleSaveEdit })}
    </>
  );
}

export default ServiceType;

import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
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
  Typography,
} from "@mui/material";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import SubdirectoryArrowRightOutlinedIcon from "@mui/icons-material/SubdirectoryArrowRightOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import Header from "../component/header";
import Menu from "../component/menu";
import EmptyState from "../component/emptyState";
import {
  createArea,
  deleteArea,
  fetchAreas,
  updateArea,
} from "../api/areaApi";

function Area() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [addArea, setAddArea] = useState("");
  const [addNote, setAddNote] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [editRow, setEditRow] = useState(null);
  const [editArea, setEditArea] = useState("");
  const [editNote, setEditNote] = useState("");

  useEffect(() => {
    let isMounted = true;

    fetchAreas({ populate: "*" })
      .then((res) => {
        if (!isMounted) return;
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        setRows(list);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err?.message || "Failed to load subsections");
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
          area: attrs?.area ?? row?.area ?? "-",
          note: attrs?.note ?? row?.note ?? "-",
        };
      }),
    [rows],
  );

  const handleOpenAdd = () => {
    setAddArea("");
    setAddNote("");
    setAddOpen(true);
  };

  const handleSaveAdd = async () => {
    try {
      const payload = {
        area: addArea,
        note: addNote,
      };
      const res = await createArea(payload);
      const created = res?.data || res;
      setRows((prev) => [...prev, created]);
      setAddOpen(false);
    } catch (err) {
      setError(err?.message || "Failed to create subsection");
    }
  };

  const handleOpenEdit = (row) => {
    setEditRow(row);
    setEditArea(String(row.area ?? ""));
    setEditNote(String(row.note ?? ""));
    setEditOpen(true);
  };

  const handleSaveEdit = async () => {
    const identifier = editRow?.documentId || editRow?.id;
    if (!identifier) return;
    try {
      const payload = {
        area: editArea,
        note: editNote,
      };
      const res = await updateArea(identifier, payload);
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
                        area: attrs?.area,
                        note: attrs?.note,
                      },
                    }
                  : {
                      area: attrs?.area,
                      note: attrs?.note,
                    }),
              }
            : row,
        ),
      );
      setEditOpen(false);
    } catch (err) {
      setError(err?.message || "Failed to update subsection");
    }
  };

  const handleDelete = async (id, documentId) => {
    const identifier = documentId || id;
    const confirmed = window.confirm("Delete this subsection?");
    if (!confirmed) return;
    try {
      await deleteArea(identifier);
      setRows((prev) => prev.filter((row) => row?.id !== id));
    } catch (err) {
      setError(err?.message || "Failed to delete subsection");
    }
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
            <div className="mainPage standard-page">
              <div className="standard-page-header">
                <div><p className="standard-page-kicker">Configuration</p><Typography variant="h4" sx={{ fontWeight: 700, mt: -0.5 }}>Subsections</Typography><p className="standard-page-subtitle">Maintain the subsections used to organize project items.</p></div>
                <Button
                  variant="contained"
                  startIcon={<AddCircleOutlineIcon />}
                  onClick={handleOpenAdd}
                  sx={{ mr: 2, color: "#111", bgcolor: "#9f2f2f", textTransform: "none", borderRadius: 2.5, "&:hover": { bgcolor: "#b84a46" } }}
                >
                  Add New
                </Button>
              </div>
              <div className="standard-workspace">
                  {loading ? (
                    <div style={{ display: "flex", justifyContent: "center", padding: "1rem" }}>
                      <CircularProgress size={24} />
                    </div>
                  ) : error ? (
                    <Alert severity="error">{error}</Alert>
                  ) : (
                    <TableContainer>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>Subsection</TableCell>
                            <TableCell>Note</TableCell>
                            <TableCell align="right"></TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {tableRows.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={3}>
                                <EmptyState minHeight={150} icon={<SubdirectoryArrowRightOutlinedIcon sx={{ fontSize: 38, opacity: 0.8 }} />}>
                                  No subsections found
                                </EmptyState>
                              </TableCell>
                            </TableRow>
                          ) : (
                            tableRows.map((row) => (
                              <TableRow key={String(row.id)} hover>
                                <TableCell><Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}><Box sx={{ width: 32, height: 32, borderRadius: 2, display: "grid", placeItems: "center", color: "#9f2f2f", bgcolor: "rgba(159, 47, 47,.1)" }}><SubdirectoryArrowRightOutlinedIcon sx={{ fontSize: 18 }} /></Box><span>{row.area}</span></Box></TableCell>
                                <TableCell>{row.note}</TableCell>
                                <TableCell align="right">
                                  <Tooltip title="Edit" arrow>
                                    <IconButton
                                      size="small"
                                      onClick={() => handleOpenEdit(row)}
                                      sx={{ color: "#9f2f2f" }}>
                                      <EditOutlinedIcon fontSize="small" />
                                    </IconButton>
                                  </Tooltip>
                                  <Tooltip title="Delete" arrow>
                                    <IconButton
                                      size="small"
                                      onClick={() => handleDelete(row.id, row.documentId)}
                                      sx={{ color: "#ef7770" }}>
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
      <Dialog open={addOpen} onClose={() => setAddOpen(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 4, border: "1px solid #303030", background: "radial-gradient(circle at 100% 0%, rgba(159, 47, 47,.12), transparent 36%), linear-gradient(145deg,#1b1b1b,#101010)" } }}>
        <DialogTitle sx={{ px: 3, pt: 3, pb: 2 }}>Add Subsection</DialogTitle>
        <DialogContent dividers sx={{ px: 3, borderColor: "#2b2b2b" }}>
          <TextField
            margin="normal"
            label="Subsection"
            fullWidth
            value={addArea}
            onChange={(e) => setAddArea(e.target.value)}
          />
          <TextField
            margin="normal"
            label="Note"
            fullWidth
            multiline
            minRows={3}
            value={addNote}
            onChange={(e) => setAddNote(e.target.value)}
            sx={{
              "& .MuiOutlinedInput-root": {
                height: "auto",
                alignItems: "flex-start",
              },
            }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setAddOpen(false)} sx={{ color: "#bbb", textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveAdd} sx={{ bgcolor: "#9f2f2f", color: "#111", textTransform: "none", "&:hover": { bgcolor: "#b84a46" } }}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 4, border: "1px solid #303030", background: "radial-gradient(circle at 100% 0%, rgba(159, 47, 47,.12), transparent 36%), linear-gradient(145deg,#1b1b1b,#101010)" } }}>
        <DialogTitle sx={{ px: 3, pt: 3, pb: 2 }}>Edit Subsection</DialogTitle>
        <DialogContent dividers sx={{ px: 3, borderColor: "#2b2b2b" }}>
          <TextField
            margin="normal"
            label="Subsection"
            fullWidth
            value={editArea}
            onChange={(e) => setEditArea(e.target.value)}
          />
          <TextField
            margin="normal"
            label="Note"
            fullWidth
            multiline
            minRows={3}
            value={editNote}
            onChange={(e) => setEditNote(e.target.value)}
            sx={{
              "& .MuiOutlinedInput-root": {
                height: "auto",
                alignItems: "flex-start",
              },
            }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setEditOpen(false)} sx={{ color: "#bbb", textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveEdit} sx={{ bgcolor: "#9f2f2f", color: "#111", textTransform: "none", "&:hover": { bgcolor: "#b84a46" } }}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

export default Area;

import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Menu,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import Header from "../component/header";
import MenuNav from "../component/menu";
import EmptyState from "../component/emptyState";
import {
  deleteDocumentUpload,
  fetchDocumentUploads,
  updateDocumentUpload,
} from "../api/documentUploadApi";

const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "app_token";
const STRAPI_URL = import.meta.env.VITE_STRAPI_URL || "";

function formatDate(value) {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function toDateTimeLocal(value) {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, "0");
  const d = String(parsed.getDate()).padStart(2, "0");
  const hh = String(parsed.getHours()).padStart(2, "0");
  const mm = String(parsed.getMinutes()).padStart(2, "0");
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

function resolveDocumentFileUrl(row) {
  const attrs = row?.attributes || row || {};
  const rawUrl =
    attrs?.files?.url ||
    attrs?.files?.data?.attributes?.url ||
    attrs?.files?.data?.url ||
    attrs?.files?.[0]?.url ||
    attrs?.files?.data?.[0]?.attributes?.url ||
    attrs?.files?.data?.[0]?.url ||
    "";
  if (!rawUrl) return "";
  return /^https?:\/\//i.test(rawUrl) ? rawUrl : `${STRAPI_URL}${rawUrl}`;
}

function DocumentTrail() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [menuRow, setMenuRow] = useState(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editRow, setEditRow] = useState(null);
  const [editName, setEditName] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editComment, setEditComment] = useState("");

  const sessionUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem(`${TOKEN_KEY}_user`) || "null");
    } catch {
      return null;
    }
  }, []);
  const roleValue =
    sessionUser?.UserRole ||
    sessionUser?.userRole ||
    sessionUser?.userrole ||
    "";
  const normalizedRole = String(roleValue).toLowerCase();
  const canViewAll = normalizedRole === "admin" || normalizedRole === "webmin";
  const currentUserId = sessionUser?.id || sessionUser?.user?.id || null;
  const token = localStorage.getItem(TOKEN_KEY) || "";

  useEffect(() => {
    let isMounted = true;

    const searchParams = !canViewAll && currentUserId
      ? { "filters[users_permissions_user][id][$eq]": String(currentUserId) }
      : undefined;

    fetchDocumentUploads({ populate: "*", searchParams })
      .then((res) => {
        if (!isMounted) return;
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        if (canViewAll || !currentUserId) {
          setRows(list);
          return;
        }
        const filtered = list.filter((item) => {
          const attrs = item?.attributes || item || {};
          const relatedId =
            attrs?.users_permissions_user?.data?.id ||
            attrs?.users_permissions_user?.id ||
            attrs?.users_permissions_user?.data?.attributes?.id ||
            null;
          return String(relatedId || "") === String(currentUserId);
        });
        setRows(filtered);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err?.message || "Failed to load document uploads");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [canViewAll, currentUserId]);

  const tableRows = useMemo(
    () =>
      rows.map((row) => {
        const attrs = row?.attributes || row || {};
        return {
          id: row?.id || "-",
          documentId: row?.documentId || attrs?.documentId || "",
          documentName: attrs?.documentName || "-",
          dateUpload: attrs?.dateUpload || "",
          comments: attrs?.comments || "-",
          fileUrl: resolveDocumentFileUrl(row),
          userName:
            attrs?.users_permissions_user?.data?.attributes?.name ||
            attrs?.users_permissions_user?.data?.username ||
            attrs?.users_permissions_user?.name ||
            "-",
          projectLabel:
            attrs?.project?.projectID ||
            attrs?.project?.projectId ||
            attrs?.project?.data?.attributes?.projectID ||
            attrs?.project?.data?.attributes?.projectId ||
            attrs?.project?.data?.id ||
            attrs?.project?.id ||
            "-",
        };
      }),
    [rows],
  );

  const handleRowDownload = async (row) => {
    const fileUrl = row?.fileUrl;
    if (!fileUrl) return;
    try {
      const response = await fetch(fileUrl, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) {
        throw new Error("Failed to download document");
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = row?.documentName && row.documentName !== "-"
        ? row.documentName
        : "document";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      setError(err?.message || "Failed to download document");
    }
  };

  const handleOpenMenu = (event, row) => {
    event.stopPropagation();
    setMenuAnchor(event.currentTarget);
    setMenuRow(row);
  };

  const handleCloseMenu = () => {
    setMenuAnchor(null);
    setMenuRow(null);
  };

  const handleOpenEdit = () => {
    if (!menuRow) return;
    setEditRow(menuRow);
    setEditName(menuRow.documentName === "-" ? "" : String(menuRow.documentName));
    setEditDate(toDateTimeLocal(menuRow.dateUpload));
    setEditComment(menuRow.comments === "-" ? "" : String(menuRow.comments));
    setEditOpen(true);
    handleCloseMenu();
  };

  const handleSaveEdit = async () => {
    if (!editRow) return;
    const identifier = editRow.documentId || editRow.id;
    try {
      const payload = {
        documentName: editName,
        dateUpload: editDate ? new Date(editDate).toISOString() : null,
        comments: editComment,
      };
      const res = await updateDocumentUpload(identifier, payload);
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
                        documentName: attrs?.documentName,
                        dateUpload: attrs?.dateUpload,
                        comments: attrs?.comments,
                      },
                    }
                  : {
                      documentName: attrs?.documentName,
                      dateUpload: attrs?.dateUpload,
                      comments: attrs?.comments,
                    }),
              }
            : row,
        ),
      );
      setEditOpen(false);
    } catch (err) {
      setError(err?.message || "Failed to update document upload");
    }
  };

  const handleDelete = async () => {
    if (!menuRow) return;
    const identifier = menuRow.documentId || menuRow.id;
    try {
      await deleteDocumentUpload(identifier);
      setRows((prev) => prev.filter((row) => row?.id !== menuRow.id));
      handleCloseMenu();
    } catch (err) {
      setError(err?.message || "Failed to delete document upload");
    }
  };

  return (
    <>
      <div className="mainPageLayout">
        <Header />
        <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
          <MenuNav />
          <div
            style={{
              padding: "1rem",
              flex: 1,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div className="mainPage standard-page">
              <div className="standard-page-header"><div><p className="standard-page-kicker">Activity trail</p><Typography variant="h4" sx={{ fontWeight: 700, mt: -0.5 }}>Documents</Typography><p className="standard-page-subtitle">Browse uploaded project files and download their latest copies.</p></div></div>
              <div className="standard-workspace">
                {loading ? (
                  <div
                    style={{
                      padding: 16,
                      display: "flex",
                      justifyContent: "center",
                    }}
                  >
                    <CircularProgress size={24} />
                  </div>
                ) : error ? (
                  <Alert severity="error">{error}</Alert>
                ) : (
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Document Name</TableCell>
                          <TableCell>Date Upload</TableCell>
                          <TableCell>Project</TableCell>
                          <TableCell>User</TableCell>
                          <TableCell>Comments</TableCell>
                          <TableCell align="right" />
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {tableRows.length ? (
                          tableRows.map((row) => (
                            <TableRow
                              key={row.id}
                              hover
                              onClick={() => handleRowDownload(row)}
                              style={{ cursor: row.fileUrl ? "pointer" : "default" }}
                            >
                              <TableCell><Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}><Box sx={{ width: 32, height: 32, borderRadius: 2, display: "grid", placeItems: "center", color: "#9f2f2f", bgcolor: "rgba(159, 47, 47,.1)" }}><DescriptionOutlinedIcon sx={{ fontSize: 18 }} /></Box><Typography variant="body2" sx={{ fontWeight: 600 }}>{row.documentName}</Typography></Box></TableCell>
                              <TableCell>{formatDate(row.dateUpload)}</TableCell>
                              <TableCell>{row.projectLabel}</TableCell>
                              <TableCell>{row.userName}</TableCell>
                              <TableCell>{row.comments}</TableCell>
                              <TableCell align="right">
                                <IconButton
                                  size="small"
                                  onClick={(event) => handleOpenMenu(event, row)}
                                >
                                  <MoreVertIcon fontSize="small" />
                                </IconButton>
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell colSpan={6}>
                              <EmptyState minHeight={150} icon={<DescriptionOutlinedIcon sx={{ fontSize: 38, opacity: 0.8 }} />}>
                                No document uploads found
                              </EmptyState>
                            </TableCell>
                          </TableRow>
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
      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor)}
        onClose={handleCloseMenu}
      >
        <MenuItem onClick={handleOpenEdit}>
          <EditOutlinedIcon fontSize="small" style={{ marginRight: 8 }} />
          Edit
        </MenuItem>
        <MenuItem onClick={handleDelete}>
          <DeleteOutlineIcon fontSize="small" style={{ marginRight: 8 }} />
          Delete
        </MenuItem>
      </Menu>
      <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 4, border: "1px solid #303030", background: "radial-gradient(circle at 100% 0%, rgba(159, 47, 47,.12), transparent 36%), linear-gradient(145deg,#1b1b1b,#101010)" } }}>
        <DialogTitle sx={{ px: 3, pt: 3 }}>Edit Document Upload</DialogTitle>
        <DialogContent dividers sx={{ px: 3, borderColor: "#2b2b2b" }}>
          <TextField
            margin="normal"
            label="Document Name"
            fullWidth
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
          />
          <TextField
            margin="normal"
            label="Date Upload"
            type="datetime-local"
            fullWidth
            value={editDate}
            onChange={(e) => setEditDate(e.target.value)}
            InputLabelProps={{ shrink: true }}
          />
          <TextField
            margin="normal"
            label="Comments"
            fullWidth
            multiline
            minRows={4}
            value={editComment}
            onChange={(e) => setEditComment(e.target.value)}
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

export default DocumentTrail;

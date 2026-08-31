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
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import Header from "../component/header";
import MenuNav from "../component/menu";
import EmptyState from "../component/emptyState";
import {
  deletePaymentProof,
  fetchPaymentProofs,
  updatePaymentProof,
} from "../api/paymentProofApi";

const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "app_token";

function resolveReceiptUrl(proof, baseUrl) {
  const attrs = proof?.attributes || proof || {};
  const rawUrl =
    attrs?.receipt?.url ||
    attrs?.receipt?.data?.attributes?.url ||
    attrs?.receipt?.data?.url ||
    attrs?.receipt?.[0]?.url ||
    attrs?.receipt?.data?.[0]?.attributes?.url ||
    "";
  if (!rawUrl) return "";
  return /^https?:\/\//i.test(rawUrl) ? rawUrl : `${baseUrl}${rawUrl}`;
}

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

function formatRm(value) {
  if (value === undefined || value === null || value === "") return "-";
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "-";
  return `MYR ${numeric.toLocaleString("en-MY", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function PaymentTrail() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [activeReceiptUrl, setActiveReceiptUrl] = useState("");
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [menuRow, setMenuRow] = useState(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editRow, setEditRow] = useState(null);
  const [editName, setEditName] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editComment, setEditComment] = useState("");

  const baseUrl = import.meta.env.VITE_STRAPI_URL || "";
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

  useEffect(() => {
    let isMounted = true;

    const searchParams = !canViewAll && currentUserId
      ? { "filters[users_permissions_user][id][$eq]": String(currentUserId) }
      : undefined;

    fetchPaymentProofs({ populate: "*", searchParams })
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
        setError(err?.message || "Failed to load payment proofs");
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
          name: attrs?.name || "-",
          amount: attrs?.amount ?? "",
          amountDisplay: formatRm(attrs?.amount),
          comment: attrs?.comment || "-",
          timestamp: attrs?.timestamp || "-",
          receiptUrl: resolveReceiptUrl(row, baseUrl),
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
            attrs?.project?.data?.attributes?.projectID?.toString?.() ||
            attrs?.project?.data?.attributes?.projectId?.toString?.() ||
            attrs?.project?.data?.attributes?.projectID ||
            attrs?.project?.data?.id ||
            attrs?.project?.id ||
            "-",
        };
      }),
    [rows, baseUrl],
  );

  const handleOpenReceipt = (row) => {
    setActiveReceiptUrl(row.receiptUrl || "");
    setReceiptOpen(true);
  };

  const handleCloseReceipt = () => {
    setReceiptOpen(false);
    setActiveReceiptUrl("");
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
    setEditName(menuRow.name === "-" ? "" : String(menuRow.name));
    setEditAmount(menuRow.amount === "-" ? "" : String(menuRow.amount));
    setEditComment(menuRow.comment === "-" ? "" : String(menuRow.comment));
    setEditOpen(true);
    handleCloseMenu();
  };

  const handleSaveEdit = async () => {
    if (!editRow) return;
    const identifier = editRow.documentId || editRow.id;
    try {
      const payload = {
        name: editName,
        amount: editAmount === "" ? null : Number(editAmount),
        comment: editComment,
      };
      const res = await updatePaymentProof(identifier, payload);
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
                        name: attrs?.name,
                        amount: attrs?.amount,
                        comment: attrs?.comment,
                      },
                    }
                  : { name: attrs?.name, amount: attrs?.amount, comment: attrs?.comment }),
              }
            : row,
        ),
      );
      setEditOpen(false);
    } catch (err) {
      setError(err?.message || "Failed to update payment proof");
    }
  };

  const handleDelete = async () => {
    if (!menuRow) return;
    const identifier = menuRow.documentId || menuRow.id;
    try {
      await deletePaymentProof(identifier);
      setRows((prev) => prev.filter((row) => row?.id !== menuRow.id));
      handleCloseMenu();
    } catch (err) {
      setError(err?.message || "Failed to delete payment proof");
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
              <div className="standard-page-header"><div><p className="standard-page-kicker">Activity trail</p><Typography variant="h4" sx={{ fontWeight: 700, mt: -0.5 }}>Payments</Typography><p className="standard-page-subtitle">Review payment proofs, receipts, and their linked projects.</p></div></div>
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
                          <TableCell>Name</TableCell>
                          <TableCell>Amount</TableCell>
                          <TableCell>Timestamp</TableCell>
                          <TableCell>Project</TableCell>
                          <TableCell>User</TableCell>
                          <TableCell>Comment</TableCell>
                          <TableCell align="right" />
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {tableRows.length ? (
                          tableRows.map((row) => (
                            <TableRow
                              key={row.id}
                              hover
                              sx={{ cursor: "pointer" }}
                              onClick={() => handleOpenReceipt(row)}
                            >
                              <TableCell><Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}><Box sx={{ width: 32, height: 32, borderRadius: 2, display: "grid", placeItems: "center", color: "#9f2f2f", bgcolor: "rgba(159, 47, 47,.1)" }}><ReceiptLongOutlinedIcon sx={{ fontSize: 18 }} /></Box><Typography variant="body2" sx={{ fontWeight: 600 }}>{row.name}</Typography></Box></TableCell>
                              <TableCell sx={{ color: "#9f2f2f", fontWeight: 600 }}>{row.amountDisplay}</TableCell>
                              <TableCell>{formatDate(row.timestamp)}</TableCell>
                              <TableCell>{row.projectLabel}</TableCell>
                              <TableCell>{row.userName}</TableCell>
                              <TableCell>{row.comment}</TableCell>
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
                            <TableCell colSpan={7}>
                              <EmptyState minHeight={150} icon={<ReceiptLongOutlinedIcon sx={{ fontSize: 38, opacity: 0.8 }} />}>
                                No payment proofs found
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
      <Dialog open={receiptOpen} onClose={handleCloseReceipt} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: 4, border: "1px solid #303030", background: "linear-gradient(145deg,#1b1b1b,#101010)" } }}>
        <DialogTitle sx={{ px: 3, pt: 3 }}>Receipt Preview</DialogTitle>
        <DialogContent dividers sx={{ borderColor: "#2b2b2b" }}>
          {activeReceiptUrl ? (
            <img
              src={activeReceiptUrl}
              alt="Receipt"
              style={{ width: "100%", borderRadius: 8 }}
            />
          ) : (
            <Typography variant="body2">No receipt uploaded.</Typography>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={handleCloseReceipt} sx={{ color: "#bbb", textTransform: "none" }}>Close</Button>
        </DialogActions>
      </Dialog>
      <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 4, border: "1px solid #303030", background: "radial-gradient(circle at 100% 0%, rgba(159, 47, 47,.12), transparent 36%), linear-gradient(145deg,#1b1b1b,#101010)" } }}>
        <DialogTitle sx={{ px: 3, pt: 3 }}>Edit Payment Proof</DialogTitle>
        <DialogContent dividers sx={{ px: 3, borderColor: "#2b2b2b" }}>
          <TextField
            margin="normal"
            label="Name"
            fullWidth
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
          />
          <TextField
            margin="normal"
            label="Amount"
            type="number"
            fullWidth
            inputProps={{ step: "0.01" }}
            value={editAmount}
            onChange={(e) => setEditAmount(e.target.value)}
          />
          <TextField
            margin="normal"
            label="Comment"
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

export default PaymentTrail;

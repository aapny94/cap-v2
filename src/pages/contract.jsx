import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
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
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import Header from "../component/header";
import Menu from "../component/menu";
import EmptyState from "../component/emptyState";
import { createContract, deleteContract } from "../api/contractApi";
import {
  createContractList,
  deleteContractList,
  fetchContractLists,
  updateContractList,
} from "../api/contractListsApi";

function Contract() {
  const navigate = useNavigate();
  const [lists, setLists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [addName, setAddName] = useState("");
  const [addComment, setAddComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState("");
  const [editComment, setEditComment] = useState("");
  const [editRow, setEditRow] = useState(null);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError("");

    fetchContractLists({ populate: "*" })
      .then((res) => {
        if (!isMounted) return;
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        setLists(list);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err?.message || "Failed to load contract lists");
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
      lists.map((row) => {
        const attrs = row?.attributes || row || {};
        return {
          id: row?.id || "",
          documentId: row?.documentId || attrs?.documentId || "",
          name:
            attrs?.name ||
            attrs?.title ||
            attrs?.label ||
            `Contract ${row?.id || ""}`,
          comment: attrs?.comment || row?.comment || "",
          contractId:
            attrs?.contractItem?.data?.id ||
            attrs?.contractItem?.id ||
            attrs?.contract_list?.data?.id ||
            attrs?.contract_list?.id ||
            (typeof attrs?.contractItem === "number" ? attrs.contractItem : "") ||
            (typeof attrs?.contract_list === "number" ? attrs.contract_list : "") ||
            "",
          contractDocumentId:
            attrs?.contractItem?.data?.documentId ||
            attrs?.contractItem?.documentId ||
            attrs?.contract_list?.data?.documentId ||
            attrs?.contract_list?.documentId ||
            (typeof attrs?.contractItem === "string" ? attrs.contractItem : "") ||
            (typeof attrs?.contract_list === "string" ? attrs.contract_list : "") ||
            "",
          updatedAt: attrs?.updatedAt || row?.updatedAt || "",
        };
      }),
    [lists],
  );

  const handleOpenAdd = () => {
    setAddName("");
    setAddComment("");
    setAddOpen(true);
  };

  const handleCloseAdd = () => {
    setAddOpen(false);
    setAddName("");
    setAddComment("");
  };

  const handleSaveAdd = async () => {
    if (!addName.trim()) return;
    setSaving(true);
    setError("");
    try {
      const contractRes = await createContract({ content: [] });
      const contractData = contractRes?.data || contractRes || {};
      const contractId = contractData?.documentId || contractData?.id || "";

      const listRes = await createContractList({
        name: addName.trim(),
        comment: addComment.trim(),
        contractItem: contractId || undefined,
      });
      const created = listRes?.data || listRes || {};
      setLists((prev) => [...prev, created]);
      handleCloseAdd();
    } catch (err) {
      setError(err?.message || "Failed to create contract list");
    } finally {
      setSaving(false);
    }
  };

  const handleRowClick = (row) => {
    const listId = row.documentId || row.id;
    if (!listId) return;
    navigate(`/contract/${listId}`);
  };

  const handleOpenEdit = (row) => {
    setEditRow(row);
    setEditName(row.name || "");
    setEditComment(row.comment || "");
    setEditOpen(true);
  };

  const handleCloseEdit = () => {
    setEditOpen(false);
    setEditRow(null);
    setEditName("");
    setEditComment("");
  };

  const handleSaveEdit = async () => {
    if (!editRow || !editName.trim()) return;
    const identifier = editRow.documentId || editRow.id;
    if (!identifier) return;
    setSaving(true);
    setError("");
    try {
      const res = await updateContractList(identifier, {
        name: editName.trim(),
        comment: editComment.trim(),
      });
      const updated = res?.data || res || {};
      const attrs = updated?.attributes || updated;
      setLists((prev) =>
        prev.map((item) => {
          if (String(item?.id) !== String(editRow.id)) return item;
          if (item?.attributes) {
            return {
              ...item,
              attributes: {
                ...item.attributes,
                name: attrs?.name ?? item.attributes?.name,
                comment: attrs?.comment ?? item.attributes?.comment,
              },
            };
          }
          return {
            ...item,
            name: attrs?.name ?? item?.name,
            comment: attrs?.comment ?? item?.comment,
          };
        }),
      );
      handleCloseEdit();
    } catch (err) {
      setError(err?.message || "Failed to update contract list");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row) => {
    const identifier = row.documentId || row.id;
    if (!identifier) return;
    const confirmed = window.confirm("Delete this contract list?");
    if (!confirmed) return;
    setSaving(true);
    setError("");
    try {
      const contractIdentifier = row.contractDocumentId || row.contractId;
      if (contractIdentifier) {
        await deleteContract(contractIdentifier);
      }
      await deleteContractList(identifier);
      setLists((prev) => prev.filter((item) => item?.id !== row.id));
    } catch (err) {
      setError(err?.message || "Failed to delete contract list");
    } finally {
      setSaving(false);
    }
  };

  return (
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
                  Document library
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 700, mt: -0.5 }}>
                  Remarks
                </Typography>
                <Typography variant="body2" sx={{ color: "#999", mt: 0.5 }}>
                  Maintain reusable remarks and supporting comment content.
                </Typography>
              </div>
              <Button
                variant="contained"
                onClick={handleOpenAdd}
                startIcon={<AddCircleOutlineIcon />}
                sx={{
                  mr: 2,
                  color: "#111",
                  backgroundColor: "#9f2f2f",
                  textTransform: "none",
                  borderRadius: 2.5,
                  "&:hover": { backgroundColor: "#b84a46" },
                }}
              >
                Add Remark
              </Button>
            </div>
            <div
              style={{
                display: "flex",
                flex: 1,
                minHeight: 0,
                margin: "0.75rem 1rem 1rem",
                borderRadius: 20,
                border: "1px solid #292929",
                background: "linear-gradient(145deg, #181818, #111111)",
                overflow: "hidden",
              }}
            >
              {loading ? (
                <div
                  style={{
                    width: "100%",
                    display: "flex",
                    justifyContent: "center",
                    padding: "1rem",
                  }}
                >
                  <CircularProgress size={24} />
                </div>
              ) : error ? (
                <Alert severity="error" sx={{ width: "100%" }}>
                  {error}
                </Alert>
              ) : (
                <TableContainer sx={{ flex: 1, overflow: "auto" }}>
                  <Table size="small">
                    <TableHead>
                        <TableRow>
                          <TableCell>Remark</TableCell>
                          <TableCell>Comment</TableCell>
                          <TableCell align="right"></TableCell>
                        </TableRow>
                      </TableHead>
                    <TableBody>
                      {tableRows.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={3}>
                            <EmptyState minHeight={150} icon={<DescriptionOutlinedIcon sx={{ fontSize: 38, opacity: 0.8 }} />}>
                              No remarks found
                            </EmptyState>
                          </TableCell>
                        </TableRow>
                      ) : (
                        tableRows.map((row) => (
                          <TableRow
                            key={row.documentId || row.id}
                            hover
                            sx={{ cursor: "pointer" }}
                            onClick={() => handleRowClick(row)}
                          >
                            <TableCell>
                              <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
                                <Box
                                  sx={{
                                    width: 32,
                                    height: 32,
                                    borderRadius: 2,
                                    display: "grid",
                                    placeItems: "center",
                                    color: "#9f2f2f",
                                    backgroundColor: "rgba(159, 47, 47, 0.1)",
                                  }}
                                >
                                  <DescriptionOutlinedIcon sx={{ fontSize: 18 }} />
                                </Box>
                                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                  {row.name}
                                </Typography>
                              </Box>
                            </TableCell>
                            <TableCell>{row.comment || "-"}</TableCell>
                            <TableCell align="right" onClick={(event) => event.stopPropagation()}>
                              <Tooltip title="Edit" arrow>
                                <IconButton size="small" onClick={() => handleOpenEdit(row)}>
                                  <EditOutlinedIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Delete" arrow>
                                <IconButton size="small" onClick={() => handleDelete(row)}>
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
      <Dialog open={addOpen} onClose={handleCloseAdd} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 4, border: "1px solid #303030", background: "radial-gradient(circle at 100% 0%, rgba(159, 47, 47, 0.1), transparent 35%), linear-gradient(145deg, #1a1a1a, #101010)", overflow: "hidden" } }}>
        <DialogTitle sx={{ px: 3, pt: 3, pb: 2 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <Box sx={{ width: 42, height: 42, borderRadius: 2.5, display: "grid", placeItems: "center", color: "#9f2f2f", backgroundColor: "rgba(159, 47, 47, 0.1)" }}><DescriptionOutlinedIcon /></Box>
            <Box><Typography variant="h6" sx={{ fontWeight: 700 }}>Add Remark</Typography><Typography variant="body2" sx={{ color: "#888" }}>Create a reusable remark for project documents.</Typography></Box>
          </Box>
        </DialogTitle>
        <DialogContent dividers sx={{ px: 3, py: 2, borderColor: "#2b2b2b", "& .MuiOutlinedInput-root": { borderRadius: 2, backgroundColor: "rgba(255,255,255,0.02)" }, "& .Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "#9f2f2f" } }}>
          <TextField
            label="Name"
            margin="normal"
            fullWidth
            value={addName}
            onChange={(e) => setAddName(e.target.value)}
          />
          <TextField
            label="Comment"
            margin="normal"
            fullWidth
            multiline
            minRows={4}
            sx={{
              "& .MuiOutlinedInput-root": {
                height: "auto",
                alignItems: "flex-start",
              },
            }}
            value={addComment}
            onChange={(e) => setAddComment(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={handleCloseAdd} sx={{ color: "#bbb", textTransform: "none" }}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSaveAdd}
            disabled={saving || !addName.trim()}
            sx={{ color: "#111", backgroundColor: "#9f2f2f", textTransform: "none", "&:hover": { backgroundColor: "#b84a46" } }}
          >
            {saving ? "Saving..." : "Add"}
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog open={editOpen} onClose={handleCloseEdit} maxWidth="xs" fullWidth PaperProps={{ sx: { borderRadius: 4, border: "1px solid #303030", background: "radial-gradient(circle at 100% 0%, rgba(159, 47, 47, 0.1), transparent 35%), linear-gradient(145deg, #1a1a1a, #101010)", overflow: "hidden" } }}>
        <DialogTitle sx={{ px: 3, pt: 3, pb: 2 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <Box sx={{ width: 42, height: 42, borderRadius: 2.5, display: "grid", placeItems: "center", color: "#9f2f2f", backgroundColor: "rgba(159, 47, 47, 0.1)" }}><EditOutlinedIcon /></Box>
            <Box><Typography variant="h6" sx={{ fontWeight: 700 }}>Edit Remark</Typography><Typography variant="body2" sx={{ color: "#888" }}>Update the remark name and comment.</Typography></Box>
          </Box>
        </DialogTitle>
        <DialogContent dividers sx={{ px: 3, py: 2, borderColor: "#2b2b2b", "& .MuiOutlinedInput-root": { borderRadius: 2, backgroundColor: "rgba(255,255,255,0.02)" }, "& .Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "#9f2f2f" } }}>
          <TextField
            label="Name"
            margin="normal"
            fullWidth
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
          />
          <TextField
            label="Comment"
            margin="normal"
            fullWidth
            multiline
            minRows={4}
            sx={{
              "& .MuiOutlinedInput-root": {
                height: "auto",
                alignItems: "flex-start",
              },
            }}
            value={editComment}
            onChange={(e) => setEditComment(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={handleCloseEdit} sx={{ color: "#bbb", textTransform: "none" }}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSaveEdit}
            disabled={saving || !editName.trim()}
            sx={{ color: "#111", backgroundColor: "#9f2f2f", textTransform: "none", "&:hover": { backgroundColor: "#b84a46" } }}
          >
            {saving ? "Saving..." : "Save"}
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}

export default Contract;

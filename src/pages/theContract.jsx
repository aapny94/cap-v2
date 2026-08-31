import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import GavelOutlinedIcon from "@mui/icons-material/GavelOutlined";
import Header from "../component/header";
import Menu from "../component/menu";
import EmptyState from "../component/emptyState";
import {
  deleteTheContract,
  fetchTheContracts,
  updateTheContract,
} from "../api/theContractApi";

function formatDateTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString();
}

function TheContract() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    fetchTheContracts({
      populate: "*",
      searchParams: { "sort[0]": "version:desc" },
    })
      .then((res) => {
        if (!isMounted) return;
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        setRows(list);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err?.message || "Failed to load contracts");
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
          id: row?.id || attrs?.id || "",
          documentId: row?.documentId || attrs?.documentId || "",
          version: attrs?.version || row?.version || "",
          isActive: Boolean(attrs?.isActive ?? row?.isActive ?? false),
        };
      }),
    [rows],
  );

  const handleDelete = async (row) => {
    const identifier = row.documentId || row.id;
    if (!identifier) return;
    const confirmed = window.confirm("Delete this contract version?");
    if (!confirmed) return;
    try {
      await deleteTheContract(identifier);
      setRows((prev) => prev.filter((item) => String(item?.id) !== String(row.id)));
    } catch (err) {
      setError(err?.message || "Failed to delete contract");
    }
  };

  const handleToggleActive = async (row, checked) => {
    const identifier = row.documentId || row.id;
    if (!identifier) return;
    try {
      await updateTheContract(identifier, { isActive: checked });

      if (checked) {
        const deactivateTasks = tableRows
          .filter((item) => item.isActive && String(item.id) !== String(row.id))
          .map((item) =>
            updateTheContract(item.documentId || item.id, { isActive: false }),
          );
        await Promise.all(deactivateTasks);
      }

      setRows((prev) =>
        prev.map((item) => {
          const attrs = item?.attributes || item || {};
          const itemId = item?.id || attrs?.id || "";
          const nextActive =
            String(itemId) === String(row.id) ? checked : checked ? false : attrs?.isActive;
          if (item?.attributes) {
            return {
              ...item,
              attributes: {
                ...item.attributes,
                isActive: Boolean(nextActive),
              },
            };
          }
          return { ...item, isActive: Boolean(nextActive) };
        }),
      );
    } catch (err) {
      setError(err?.message || "Failed to update active status");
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
                  Contract library
                </Typography>
                <Typography variant="h4" sx={{ fontWeight: 700, mt: -0.5 }}>
                  Contract
                </Typography>
                <Typography variant="body2" sx={{ color: "#999", mt: 0.5 }}>
                  Maintain contract versions and select the active document.
                </Typography>
              </div>
              <Button
                variant="contained"
                onClick={() => navigate("/the-contracts/new")}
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
                Add Version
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
                        <TableCell>Version</TableCell>
                        <TableCell>Active</TableCell>
                        <TableCell align="right"></TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {tableRows.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={3}>
                            <EmptyState minHeight={150} icon={<GavelOutlinedIcon sx={{ fontSize: 38, opacity: 0.8 }} />}>
                              No contract version found
                            </EmptyState>
                          </TableCell>
                        </TableRow>
                      ) : (
                        tableRows.map((row) => (
                          <TableRow
                            key={row.documentId || row.id}
                            hover
                            sx={{ cursor: "pointer" }}
                            onClick={() =>
                              navigate(
                                `/the-contracts/${encodeURIComponent(
                                  row.documentId || row.id,
                                )}`,
                              )
                            }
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
                                  <GavelOutlinedIcon sx={{ fontSize: 18 }} />
                                </Box>
                                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                                  {formatDateTime(row.version)}
                                </Typography>
                              </Box>
                            </TableCell>
                            <TableCell onClick={(event) => event.stopPropagation()}>
                              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                                <Switch
                                  checked={row.isActive}
                                  onChange={(event) =>
                                    handleToggleActive(row, event.target.checked)
                                  }
                                />
                                <Chip
                                  size="small"
                                  label={row.isActive ? "Active" : "Inactive"}
                                  sx={{
                                    color: row.isActive ? "#9f2f2f" : "#999",
                                    backgroundColor: row.isActive
                                      ? "rgba(159, 47, 47, 0.1)"
                                      : "rgba(255,255,255,0.05)",
                                  }}
                                />
                              </Box>
                            </TableCell>
                            <TableCell
                              align="right"
                              onClick={(event) => event.stopPropagation()}
                            >
                              <Tooltip title="Edit" arrow>
                                <IconButton
                                  size="small"
                                  onClick={() =>
                                    navigate(
                                      `/the-contracts/${encodeURIComponent(
                                        row.documentId || row.id,
                                      )}/edit`,
                                    )
                                  }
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
  );
}

export default TheContract;

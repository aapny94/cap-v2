import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Tooltip,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  MenuItem,
  Paper,
  Typography,
} from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import DesignServicesOutlinedIcon from "@mui/icons-material/DesignServicesOutlined";
import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import TrendingUpOutlinedIcon from "@mui/icons-material/TrendingUpOutlined";
import { useNavigate } from "react-router-dom";
import Header from "../component/header";
import Menu from "../component/menu";
import EmptyState from "../component/emptyState";
import {
  createServiceList,
  deleteServiceList,
  fetchServiceListsByServiceType,
  fetchServiceTypes,
  updateServiceList,
} from "../api/serviceApi";

const toTitleCase = (value) =>
  String(value || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");

const COMMON_UNIT_OPTIONS = ["Svc", "Set", "Proj"];
const GENERAL_UNIT_OPTIONS = [...COMMON_UNIT_OPTIONS, "Pkg", "Hr", "Day", "Mth"];

const getUnitOptions = (serviceType) => {
  const type = String(serviceType || "").toLowerCase();

  if (type.includes("website")) {
    return [...COMMON_UNIT_OPTIONS, "Pg", "LP", "Hr", "Day", "Mth"];
  }
  if (type.includes("software") || type.includes("softward")) {
    return [...COMMON_UNIT_OPTIONS, "Ftr", "Mod", "Scrn", "Hr", "Day", "Mth"];
  }
  if (type.includes("photo")) {
    return [...COMMON_UNIT_OPTIONS, "Sess", "Hr", "Day", "Photo", "Edit", "Pkg"];
  }
  if (type.includes("video")) {
    return [...COMMON_UNIT_OPTIONS, "Sess", "Hr", "Day", "Video", "Min", "Pkg"];
  }
  if (type.includes("creative")) {
    return [...COMMON_UNIT_OPTIONS, "Dsgn", "Asset", "Cpt", "Rev", "Hr", "Day", "Pkg"];
  }

  return GENERAL_UNIT_OPTIONS;
};

function Services() {
  const navigate = useNavigate();
  const [serviceTypes, setServiceTypes] = useState([]);
  const [serviceLists, setServiceLists] = useState([]);
  const [selectedType, setSelectedType] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingRow, setEditingRow] = useState(null);
  const [service, setService] = useState("");
  const [unit, setUnit] = useState("");
  const [price, setPrice] = useState("");
  const [cost, setCost] = useState("");

  useEffect(() => {
    let isMounted = true;

    fetchServiceTypes({
      populate: "*",
      searchParams: {
        "pagination[pageSize]": 500,
      },
    })
      .then((typesRes) => {
        if (!isMounted) return;
        const types = Array.isArray(typesRes?.data)
          ? typesRes.data
          : Array.isArray(typesRes)
            ? typesRes
            : [];
        setServiceTypes(types);

        const firstEnabledType = types.find((type) => {
          const attrs = type?.attributes || type || {};
          return Boolean(attrs?.isAble ?? type?.isAble ?? false);
        });
        if (firstEnabledType) {
          const attrs = firstEnabledType?.attributes || firstEnabledType || {};
          const key =
            firstEnabledType?.documentId ||
            attrs?.documentId ||
            String(firstEnabledType?.id || "");
          setSelectedType(key);
        } else {
          setSelectedType("");
          setServiceLists([]);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err?.message || "Failed to load service data");
        setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const tabItems = useMemo(
    () =>
      serviceTypes.map((type) => {
        const attrs = type?.attributes || type || {};
        const isAble = Boolean(attrs?.isAble ?? type?.isAble ?? false);
        if (!isAble) return null;
        return {
          key: type?.documentId || attrs?.documentId || String(type?.id || ""),
          id: type?.id || attrs?.id || "",
          label: toTitleCase(attrs?.Types ?? type?.Types ?? "Untitled"),
        };
      }).filter(Boolean),
    [serviceTypes],
  );

  const tableRows = useMemo(
    () =>
      serviceLists
        .map((item) => {
          const attrs = item?.attributes || item || {};
          const rawServiceType =
            attrs?.service_type ?? item?.service_type ?? null;
          const relation =
            attrs?.service_type?.data ||
            attrs?.service_type ||
            item?.service_type?.data ||
            item?.service_type ||
            null;
          const relationAttrs = relation?.attributes || relation || {};
          const serviceTypeKey =
            (typeof rawServiceType === "string" ? rawServiceType : "") ||
            (typeof rawServiceType === "number" ? String(rawServiceType) : "") ||
            relation?.documentId ||
            relationAttrs?.documentId ||
            (relation?.id ? String(relation.id) : "");

          return {
            id: item?.id || "",
            documentId: item?.documentId || attrs?.documentId || "",
            service: attrs?.Service ?? attrs?.service ?? item?.Service ?? item?.service ?? "-",
            unit: attrs?.unit ?? item?.unit ?? "-",
            price: attrs?.price ?? item?.price ?? "-",
            cost: attrs?.cost ?? item?.cost ?? "-",
            serviceTypeKey,
          };
        })
        .filter((row) => (selectedType && row.serviceTypeKey ? row.serviceTypeKey === selectedType : true)),
    [serviceLists, selectedType],
  );

  const activeTabLabel = useMemo(
    () => tabItems.find((tab) => tab.key === selectedType)?.label || "",
    [tabItems, selectedType],
  );

  const unitOptions = useMemo(
    () => getUnitOptions(activeTabLabel),
    [activeTabLabel],
  );

  const editUnitOptions = useMemo(
    () => (unit && !unitOptions.includes(unit) ? [unit, ...unitOptions] : unitOptions),
    [unit, unitOptions],
  );

  const serviceSummary = useMemo(() => {
    const margins = tableRows
      .map((row) => {
        const priceValue = Number(row.price);
        const costValue = Number(row.cost);
        if (!Number.isFinite(priceValue) || !Number.isFinite(costValue) || priceValue <= 0) {
          return null;
        }
        return ((priceValue - costValue) / priceValue) * 100;
      })
      .filter((value) => value !== null);
    return {
      services: tableRows.length,
      types: tabItems.length,
      averageMargin: margins.length
        ? `${(margins.reduce((sum, value) => sum + value, 0) / margins.length).toFixed(2)}%`
        : "-",
    };
  }, [tableRows, tabItems]);

  useEffect(() => {
    if (!selectedType) {
      return;
    }

    let isMounted = true;
    const activeTab = tabItems.find((tab) => tab.key === selectedType);

    fetchServiceListsByServiceType(selectedType, {
      pageSize: 500,
      numericId: activeTab?.id,
    })
      .then((lists) => {
        if (!isMounted) return;
        setServiceLists(Array.isArray(lists) ? lists : []);
      })
      .catch((err) => {
        if (!isMounted) return;
        setServiceLists([]);
        setError(err?.message || "Failed to load service list");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedType, tabItems]);

  const handleSelectType = (_, nextType) => {
    setLoading(true);
    setError("");
    setSelectedType(nextType);
  };

  const handleOpenAdd = () => {
    setService("");
    setUnit("");
    setPrice("");
    setCost("");
    setAddOpen(true);
  };

  const handleOpenEdit = (row) => {
    setEditingRow(row);
    setService(row.service === "-" ? "" : row.service);
    setUnit(row.unit === "-" ? "" : row.unit);
    setPrice(
      row.price === "-" || row.price === null || row.price === ""
        ? ""
        : String(row.price),
    );
    setCost(
      row.cost === "-" || row.cost === null || row.cost === ""
        ? ""
        : String(row.cost),
    );
    setEditOpen(true);
  };

  const handleCloseEdit = () => {
    setEditOpen(false);
    setEditingRow(null);
  };

  const handleSaveAdd = async () => {
    if (!selectedType) return;
    try {
      const payload = {
        Service: service,
        unit,
        price:
          price === "" || Number.isNaN(Number(price))
            ? null
            : Number(Number(price).toFixed(2)),
        cost:
          cost === "" || Number.isNaN(Number(cost))
            ? null
            : Number(Number(cost).toFixed(2)),
        service_type: selectedType,
      };
      const res = await createServiceList(payload);
      const created = res?.data || res;
      const createdAttrs = created?.attributes || created || {};
      const mergedCreated = created?.attributes
        ? {
            ...created,
            attributes: {
              ...created.attributes,
              Service: createdAttrs?.Service ?? service,
              unit: createdAttrs?.unit ?? unit,
              price: createdAttrs?.price ?? (price === "" ? null : Number(price)),
              cost: createdAttrs?.cost ?? (cost === "" ? null : Number(cost)),
              // Ensure new row appears instantly under the active tab even
              // when backend response does not include populated relation.
              service_type:
                createdAttrs?.service_type ||
                createdAttrs?.serviceType || {
                  data: { documentId: selectedType },
                },
            },
          }
        : {
            ...created,
            Service: createdAttrs?.Service ?? service,
            unit: createdAttrs?.unit ?? unit,
            price: createdAttrs?.price ?? (price === "" ? null : Number(price)),
            cost: createdAttrs?.cost ?? (cost === "" ? null : Number(cost)),
            service_type:
              createdAttrs?.service_type ||
              createdAttrs?.serviceType ||
              selectedType,
          };
      setServiceLists((prev) => [...prev, mergedCreated]);
      setAddOpen(false);
    } catch (err) {
      setError(err?.message || "Failed to create service list");
    }
  };

  const handleSaveEdit = async () => {
    if (!editingRow) return;
    const identifier = editingRow.documentId || editingRow.id;
    if (!identifier) return;
    try {
      const payload = {
        Service: service,
        unit,
        price:
          price === "" || Number.isNaN(Number(price))
            ? null
            : Number(Number(price).toFixed(2)),
        cost:
          cost === "" || Number.isNaN(Number(cost))
            ? null
            : Number(Number(cost).toFixed(2)),
        service_type: selectedType,
      };
      const res = await updateServiceList(identifier, payload);
      const updated = res?.data || res || {};
      const updatedAttrs = updated?.attributes || updated || {};
      setServiceLists((prev) =>
        prev.map((item) =>
          String(item?.id) === String(editingRow.id)
            ? item?.attributes
              ? {
                  ...item,
                  attributes: {
                    ...item.attributes,
                    Service: updatedAttrs?.Service ?? service,
                    unit: updatedAttrs?.unit ?? unit,
                    price:
                      updatedAttrs?.price ??
                      (price === "" ? null : Number(Number(price).toFixed(2))),
                    cost:
                      updatedAttrs?.cost ??
                      (cost === "" ? null : Number(Number(cost).toFixed(2))),
                  },
                }
              : {
                  ...item,
                  Service: updatedAttrs?.Service ?? service,
                  unit: updatedAttrs?.unit ?? unit,
                  price:
                    updatedAttrs?.price ??
                    (price === "" ? null : Number(Number(price).toFixed(2))),
                  cost:
                    updatedAttrs?.cost ??
                    (cost === "" ? null : Number(Number(cost).toFixed(2))),
                }
            : item,
        ),
      );
      handleCloseEdit();
    } catch (err) {
      setError(err?.message || "Failed to update service list");
    }
  };

  const handleDelete = async (row) => {
    const identifier = row.documentId || row.id;
    if (!identifier) return;
    try {
      await deleteServiceList(identifier);
      setServiceLists((prev) =>
        prev.filter((item) => String(item?.id) !== String(row.id)),
      );
    } catch (err) {
      setError(err?.message || "Failed to delete service list");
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
              minHeight: 0,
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
                    Pricing catalogue
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 700, mt: -0.5 }}>
                    Service List
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#999", mt: 0.5 }}>
                    Manage service pricing, costs, units, and target margins.
                  </Typography>
                </div>
                <Button
                  variant="contained"
                  startIcon={<AddCircleOutlineIcon />}
                  sx={{
                    mr: 2,
                    color: "#111",
                    backgroundColor: "#9f2f2f",
                    textTransform: "none",
                    borderRadius: 2.5,
                    "&:hover": { backgroundColor: "#b84a46" },
                  }}
                  onClick={handleOpenAdd}
                  disabled={!selectedType}
                >
                  Add
                </Button>
              </div>
              <div
                style={{
                  display: "flex",
                  flex: "1 1 0",
                  flexDirection: "column",
                  minHeight: 0,
                  overflow: "auto",
                  padding: "0.75rem 1rem 1rem",
                  gap: "1rem",
                }}
              >
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                    gap: 2,
                  }}
                >
                  {[
                    { label: "Services in category", value: serviceSummary.services, icon: <DesignServicesOutlinedIcon /> },
                    { label: "Enabled categories", value: serviceSummary.types, icon: <CategoryOutlinedIcon /> },
                    { label: "Average margin", value: serviceSummary.averageMargin, icon: <TrendingUpOutlinedIcon /> },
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
                <div
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    minHeight: 0,
                    background: "linear-gradient(145deg, #181818, #111111)",
                    border: "1px solid #292929",
                    borderRadius: 20,
                    overflow: "hidden",
                  }}
                >
                  {loading ? (
                    <div style={{ display: "flex", justifyContent: "center", padding: "1rem" }}>
                      <CircularProgress size={24} />
                    </div>
                  ) : error ? (
                    <Alert severity="error">{error}</Alert>
                  ) : (
                    <>
                      {tabItems.length === 0 ? (
                        <EmptyState
                          minHeight={240}
                          icon={<CategoryOutlinedIcon sx={{ fontSize: 42, opacity: 0.8 }} />}
                          action={<Button variant="contained" size="small" onClick={() => navigate("/service-type")}>Please click here</Button>}
                        >
                          Please add service type first in the service type page.
                        </EmptyState>
                      ) : (
                        <div
                          style={{
                            display: "flex",
                            flex: 1,
                            flexDirection: "column",
                            minHeight: 0,
                          }}
                        >
                          <Tabs
                            value={selectedType}
                            onChange={handleSelectType}
                            variant="scrollable"
                            scrollButtons="auto"
                            sx={{
                              px: 1,
                              pt: 0.75,
                              borderBottom: "1px solid #292929",
                              "& .MuiTabs-indicator": { backgroundColor: "#9f2f2f" },
                            }}
                          >
                            {tabItems.map((tab) => (
                              <Tab
                                key={tab.key}
                                label={tab.label}
                                value={tab.key}
                                sx={{ textTransform: "none" }}
                              />
                            ))}
                          </Tabs>

                          <TableContainer
                            sx={{
                              flex: "1 1 0",
                              minHeight: 0,
                              maxHeight: "100%",
                              overflowY: "auto",
                              overflowX: "auto",
                            }}
                          >
                            <Table size="small">
                              <TableHead>
                                <TableRow>
                                  <TableCell>Service</TableCell>
                                  <TableCell>Unit</TableCell>
                                  <TableCell>Price</TableCell>
                                  <TableCell>Cost</TableCell>
                                  <TableCell>Margin %</TableCell>
                                  <TableCell align="right"></TableCell>
                                </TableRow>
                              </TableHead>
                              <TableBody>
                                {tableRows.length === 0 ? (
                                  <TableRow>
                                    <TableCell colSpan={6}>
                                      <EmptyState minHeight={150} icon={<DesignServicesOutlinedIcon sx={{ fontSize: 38, opacity: 0.8 }} />}>
                                        No service list found for this type
                                      </EmptyState>
                                    </TableCell>
                                  </TableRow>
                                ) : (
                                  tableRows.map((row, index) => (
                                    <TableRow key={String(row.id) + String(index)} hover>
                                      <TableCell>{row.service}</TableCell>
                                      <TableCell>{row.unit}</TableCell>
                                      <TableCell>
                                        {row.price === "-" || row.price === null || row.price === ""
                                          ? "-"
                                          : `MYR ${Number(row.price).toFixed(2)}`}
                                      </TableCell>
                                      <TableCell>
                                        {row.cost === "-" || row.cost === null || row.cost === ""
                                          ? "-"
                                          : `MYR ${Number(row.cost).toFixed(2)}`}
                                      </TableCell>
                                      <TableCell>
                                        {(() => {
                                          const priceValue = Number(row.price);
                                          const costValue = Number(row.cost);
                                          if (
                                            !Number.isFinite(priceValue) ||
                                            !Number.isFinite(costValue) ||
                                            priceValue <= 0
                                          ) {
                                            return "-";
                                          }
                                          const marginPct =
                                            ((priceValue - costValue) / priceValue) * 100;
                                          return (
                                            <Chip
                                              size="small"
                                              label={`${marginPct.toFixed(2)}%`}
                                              sx={{
                                                color: marginPct >= 0 ? "#9f2f2f" : "#ff8a80",
                                                backgroundColor:
                                                  marginPct >= 0
                                                    ? "rgba(159, 47, 47, 0.1)"
                                                    : "rgba(255, 138, 128, 0.1)",
                                              }}
                                            />
                                          );
                                        })()}
                                      </TableCell>
                                      <TableCell align="right">
                                        <Tooltip title="Edit" arrow>
                                          <IconButton
                                            size="small"
                                            onClick={() => handleOpenEdit(row)}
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
                        </div>
                      )}
                    </>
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
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 4, border: "1px solid #303030", background: "radial-gradient(circle at 100% 0%, rgba(159, 47, 47, 0.1), transparent 35%), linear-gradient(145deg, #1a1a1a, #101010)", overflow: "hidden" } }}
      >
        <DialogTitle sx={{ px: 3, pt: 3, pb: 2 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <Box sx={{ width: 42, height: 42, borderRadius: 2.5, display: "grid", placeItems: "center", color: "#9f2f2f", backgroundColor: "rgba(159, 47, 47, 0.1)" }}>
              <DesignServicesOutlinedIcon />
            </Box>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                {activeTabLabel ? `Add Service For ${activeTabLabel}` : "Add Service List"}
              </Typography>
              <Typography variant="body2" sx={{ color: "#888" }}>
                Add pricing and cost information to this category.
              </Typography>
            </Box>
          </Box>
        </DialogTitle>
        <DialogContent dividers sx={{ px: 3, py: 2, borderColor: "#2b2b2b", "& .MuiOutlinedInput-root": { borderRadius: 2, backgroundColor: "rgba(255,255,255,0.02)" }, "& .Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "#9f2f2f" } }}>
          <TextField
            margin="normal"
            label="Service"
            fullWidth
            multiline
            minRows={3}
            value={service}
            onChange={(e) => setService(e.target.value)}
            sx={{
              "& .MuiOutlinedInput-root": {
                height: "auto",
                alignItems: "flex-start",
              },
            }}
          />
          <TextField
            margin="normal"
            label="Unit"
            select
            fullWidth
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
          >
            {unitOptions.map((option) => (
              <MenuItem key={option} value={option}>
                {option}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            margin="normal"
            label="Price"
            type="number"
            fullWidth
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
          <TextField
            margin="normal"
            label="Cost"
            type="number"
            fullWidth
            value={cost}
            onChange={(e) => setCost(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={() => setAddOpen(false)} sx={{ color: "#bbb", textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveAdd} sx={{ color: "#111", backgroundColor: "#9f2f2f", textTransform: "none", "&:hover": { backgroundColor: "#b84a46" } }}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={editOpen}
        onClose={handleCloseEdit}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 4, border: "1px solid #303030", background: "radial-gradient(circle at 100% 0%, rgba(159, 47, 47, 0.1), transparent 35%), linear-gradient(145deg, #1a1a1a, #101010)", overflow: "hidden" } }}
      >
        <DialogTitle sx={{ px: 3, pt: 3, pb: 2 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <Box sx={{ width: 42, height: 42, borderRadius: 2.5, display: "grid", placeItems: "center", color: "#9f2f2f", backgroundColor: "rgba(159, 47, 47, 0.1)" }}>
              <EditOutlinedIcon />
            </Box>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                {activeTabLabel ? `Edit Service For ${activeTabLabel}` : "Edit Service List"}
              </Typography>
              <Typography variant="body2" sx={{ color: "#888" }}>
                Update this service's unit, pricing, and cost.
              </Typography>
            </Box>
          </Box>
        </DialogTitle>
        <DialogContent dividers sx={{ px: 3, py: 2, borderColor: "#2b2b2b", "& .MuiOutlinedInput-root": { borderRadius: 2, backgroundColor: "rgba(255,255,255,0.02)" }, "& .Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: "#9f2f2f" } }}>
          <TextField
            margin="normal"
            label="Service"
            fullWidth
            multiline
            minRows={3}
            value={service}
            onChange={(e) => setService(e.target.value)}
            sx={{
              "& .MuiOutlinedInput-root": {
                height: "auto",
                alignItems: "flex-start",
              },
            }}
          />
          <TextField
            margin="normal"
            label="Unit"
            select
            fullWidth
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
          >
            {editUnitOptions.map((option) => (
              <MenuItem key={option} value={option}>
                {option}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            margin="normal"
            label="Price"
            type="number"
            fullWidth
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
          <TextField
            margin="normal"
            label="Cost"
            type="number"
            fullWidth
            value={cost}
            onChange={(e) => setCost(e.target.value)}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={handleCloseEdit} sx={{ color: "#bbb", textTransform: "none" }}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveEdit} sx={{ color: "#111", backgroundColor: "#9f2f2f", textTransform: "none", "&:hover": { backgroundColor: "#b84a46" } }}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

export default Services;

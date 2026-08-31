import { Fragment, useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  Autocomplete,
  Alert,
  Button,
  Chip,
  Checkbox,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  InputAdornment,
  LinearProgress,
  Menu as MuiMenu,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import ArrowBackOutlinedIcon from "@mui/icons-material/ArrowBackOutlined";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import ArrowDropDownIcon from "@mui/icons-material/ArrowDropDown";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import PrintOutlinedIcon from "@mui/icons-material/PrintOutlined";
import NotesOutlinedIcon from "@mui/icons-material/NotesOutlined";
import Header from "../component/header";
import Menu from "../component/menu";
import { fetchProjects, updateProject } from "../api/projectApi";
import { fetchServiceLists, fetchServiceTypes } from "../api/serviceApi";
import { fetchAreas } from "../api/areaApi";
import { fetchOrganizations } from "../api/companyApi";

const ADD_NEW_VALUE = "__new__";
const AUTO_SAVE_DELAY_MS = 5 * 60 * 1000;
const ROW_HIGHLIGHT_COLORS = [
  "#fff7cc",
  "#dff4ff",
  "#e4f7df",
  "#f1e4ff",
  "#ffe4ef",
];

function toNumber(value) {
  if (value === undefined || value === null || value === "") return 0;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatRm(value) {
  return `RM ${toNumber(value).toLocaleString("en-MY", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function hasFilledValue(value) {
  return value !== undefined && value !== null && String(value).trim() !== "";
}

function toBoolean(value) {
  return value === true || String(value).toLowerCase() === "true";
}

function toTitleCase(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function hasNewCostValue(row) {
  return hasFilledValue(row?.newCost ?? row?.new_cost);
}

function isLsRow(row) {
  return toBoolean(row?.ls ?? row?.LS);
}

function isTbcRow(row) {
  return toBoolean(row?.tbc ?? row?.TBC);
}

function isCancelledRow(row) {
  return toBoolean(row?.cancel ?? row?.Cancel ?? row?.cancelled ?? row?.Cancelled);
}

function isHighlightedRow(row) {
  return toBoolean(row?.highlight ?? row?.HL);
}

function getRowHighlightColor(row) {
  const color = String(row?.highlightColor || "");
  return ROW_HIGHLIGHT_COLORS.includes(color) ? color : ROW_HIGHLIGHT_COLORS[0];
}

function formatOrganizationAddress(address) {
  if (!address) return "";
  const lines =
    address?.address && typeof address.address === "object"
      ? Object.keys(address.address)
          .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
          .map((key) => address.address[key])
      : [];
  return [address.unit, ...lines, address.city, address.state, address.postcode]
    .filter((part) => part !== undefined && part !== null && String(part).trim())
    .join(", ");
}

function resolveOrganizationLogo(org, baseUrl) {
  const rawUrl =
    org?.doc_logo?.url ||
    org?.doc_logo?.[0]?.url ||
    org?.doc_logo?.data?.url ||
    org?.doc_logo?.data?.attributes?.url ||
    org?.doc_logo?.data?.[0]?.url ||
    org?.doc_logo?.data?.[0]?.attributes?.url ||
    "";
  if (!rawUrl) return "";
  return /^https?:\/\//i.test(rawUrl) ? rawUrl : `${baseUrl}${rawUrl}`;
}

function isHiddenRow(row) {
  return toBoolean(row?.hide ?? row?.Hide);
}

function resolveRowAmount(row) {
  if (isLsRow(row) && hasFilledValue(row?.amount)) {
    return toNumber(row.amount);
  }
  if (isHiddenRow(row) || isTbcRow(row) || isCancelledRow(row)) return 0;
  const quantity = toNumber(row?.qty ?? row?.quantity);
  const newCostRaw = row?.newCost ?? row?.new_cost;
  const unitPriceRaw = row?.unitPrice ?? row?.unit_price;
  const unitPrice = toNumber(unitPriceRaw);
  const hasNewCost = hasFilledValue(newCostRaw);
  const newCost = toNumber(newCostRaw);
  if (hasNewCost) {
    return quantity * newCost;
  }
  return quantity * unitPrice;
}

function resolveBaseCost(row) {
  if (isHiddenRow(row) || isTbcRow(row) || isCancelledRow(row)) return 0;
  const quantity = toNumber(row?.qty ?? row?.quantity);
  const newCostRaw = row?.newCost ?? row?.new_cost;
  const unitCostRaw = row?.unitCost ?? row?.unit_cost;
  const unitPriceRaw = row?.unitPrice ?? row?.unit_price;
  if (hasFilledValue(newCostRaw)) return quantity * toNumber(newCostRaw);
  const unitCost = toNumber(unitCostRaw);
  if (unitCost > 0) return quantity * unitCost;
  // Fallback baseline when cost is unavailable.
  return quantity * toNumber(unitPriceRaw);
}

function resolveMarginPercent(row) {
  if (isHiddenRow(row) || isTbcRow(row) || isCancelledRow(row)) return 0;
  const unitPrice = toNumber(row?.unitPrice ?? row?.unit_price);
  const unitCost = toNumber(row?.unitCost ?? row?.unit_cost);
  const quantity = toNumber(row?.qty ?? row?.quantity);
  const baseCost = resolveBaseCost(row);
  if (baseCost <= 0) return 0;
  if (hasNewCostValue(row)) {
    const serviceListCostAmount = quantity * unitCost;
    const newActualCostAmount = quantity * toNumber(row?.newCost ?? row?.new_cost);
    if (serviceListCostAmount <= 0) return 0;
    if (newActualCostAmount >= serviceListCostAmount) return 0;
    return (
      ((newActualCostAmount - serviceListCostAmount) / serviceListCostAmount) *
      100
    );
  }
  if (hasFilledValue(row?.margin)) return toNumber(row.margin);
  if (unitPrice > 0 && unitCost > 0) {
    return ((unitPrice - unitCost) / unitPrice) * 100;
  }
  return 30;
}

function formatMarginByRule(row) {
  if (isHiddenRow(row) || isTbcRow(row) || isCancelledRow(row)) return "-";
  const quantityRaw = row?.qty ?? row?.quantity;
  const unitPriceRaw = row?.unitPrice ?? row?.unit_price;
  if (!hasFilledValue(quantityRaw) || !hasFilledValue(unitPriceRaw)) return "-";
  return `${resolveMarginPercent(row).toFixed(2)}%`;
}

function formatAmountByRule(row) {
  if (isLsRow(row) && hasFilledValue(row?.amount)) {
    return toNumber(row.amount).toFixed(2);
  }
  if (hasFilledValue(row?.amountInput)) return String(row.amountInput);
  const quantityRaw = row?.qty ?? row?.quantity;
  const newCostRaw = row?.newCost ?? row?.new_cost;
  const unitPriceRaw = row?.unitPrice ?? row?.unit_price;
  if (!hasFilledValue(quantityRaw)) return "-";
  if (!hasFilledValue(newCostRaw) && !hasFilledValue(unitPriceRaw)) return "-";
  const unitPrice = hasFilledValue(newCostRaw)
    ? toNumber(newCostRaw)
    : toNumber(unitPriceRaw);
  return (toNumber(quantityRaw) * unitPrice).toFixed(2);
}

function normalizeProjectItems(raw) {
  if (!raw) return [];

  if (Array.isArray(raw)) {
    if (!raw.length) return [];
    const first = raw[0] || {};
    if (
      typeof first === "object" &&
      (Array.isArray(first.items) ||
        Array.isArray(first.rows) ||
        first.label ||
        first.name ||
        first.tab ||
        first.title)
    ) {
      return raw.map((section, index) => ({
        label: toTitleCase(
          section?.label ||
            section?.name ||
            section?.tab ||
            section?.title ||
            `Section ${index + 1}`,
        ),
        serviceTypeKey:
          section?.serviceTypeKey ||
          section?.service_type ||
          section?.serviceType ||
          "",
        serviceTypeId: section?.serviceTypeId || section?.service_type_id || "",
        rows: Array.isArray(section?.items)
          ? section.items
          : Array.isArray(section?.rows)
            ? section.rows
            : [],
      }));
    }
    return [{ label: toTitleCase("Items"), rows: raw }];
  }

  if (typeof raw === "object") {
    if (Array.isArray(raw.sections)) {
      return raw.sections.map((section, index) => ({
        label: toTitleCase(
          section?.label ||
            section?.name ||
            section?.tab ||
            section?.title ||
            `Section ${index + 1}`,
        ),
        serviceTypeKey:
          section?.serviceTypeKey ||
          section?.service_type ||
          section?.serviceType ||
          "",
        serviceTypeId: section?.serviceTypeId || section?.service_type_id || "",
        rows: Array.isArray(section?.items)
          ? section.items
          : Array.isArray(section?.rows)
            ? section.rows
            : [],
      }));
    }
    const keys = Object.keys(raw).filter((key) => Array.isArray(raw[key]));
    if (keys.length) {
      return keys.map((key) => ({
        label: toTitleCase(key),
        rows: raw[key],
      }));
    }
  }

  return [];
}

function ProjectItemsEditor() {
  const { projectId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [project, setProject] = useState(null);
  const [sections, setSections] = useState([]);
  const [discountPercent, setDiscountPercent] = useState("");
  const [serviceTypes, setServiceTypes] = useState([]);
  const [areaOptions, setAreaOptions] = useState([]);
  const [addSectionOpen, setAddSectionOpen] = useState(false);
  const [selectedServiceTypeKey, setSelectedServiceTypeKey] = useState("");
  const [addServiceListOpen, setAddServiceListOpen] = useState(false);
  const [activeSectionIndex, setActiveSectionIndex] = useState(-1);
  const [serviceListOptions, setServiceListOptions] = useState([]);
  const [serviceListOptionsBySection, setServiceListOptionsBySection] = useState({});
  const [selectedServiceListKey, setSelectedServiceListKey] = useState("");
  const [openDescriptionEditors, setOpenDescriptionEditors] = useState(
    () => new Set(),
  );
  const [rowOptionsAnchorEl, setRowOptionsAnchorEl] = useState(null);
  const [rowOptionsTarget, setRowOptionsTarget] = useState({
    sectionIndex: -1,
    rowIndex: -1,
  });
  const [highlightDuplicateToken, setHighlightDuplicateToken] = useState("");
  const [autoSaving, setAutoSaving] = useState(false);
  const [hasPendingChanges, setHasPendingChanges] = useState(false);
  const [lastEditedAt, setLastEditedAt] = useState(null);
  const [autoSaveNotice, setAutoSaveNotice] = useState("All changes saved");
  const [autoSaveCountdownMs, setAutoSaveCountdownMs] = useState(
    AUTO_SAVE_DELAY_MS,
  );
  const [bqSelectionMode, setBqSelectionMode] = useState(false);
  const [bqSelectedRows, setBqSelectedRows] = useState(() => new Set());
  const [bqPrinting, setBqPrinting] = useState(false);
  const projectIdentifierFromQuery = useMemo(() => {
    const query = new URLSearchParams(location.search || "");
    return query.get("pid") || "";
  }, [location.search]);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError("");

    const loadProject = async () => {
      // Always resolve by projectID first so table data is tied to current route project id.
      let row = null;
      const byProjectIdRes = await fetchProjects({
        populate: "*",
        searchParams: { "filters[projectID][$eq]": projectId },
      });
      const byProjectIdList = Array.isArray(byProjectIdRes?.data)
        ? byProjectIdRes.data
        : Array.isArray(byProjectIdRes)
          ? byProjectIdRes
          : [];
      row = byProjectIdList[0] || null;

      // Fallback only when projectID record is not found.
      if (!row && projectIdentifierFromQuery) {
        const fallbackParams = /^\d+$/.test(String(projectIdentifierFromQuery))
          ? { "filters[id][$eq]": projectIdentifierFromQuery }
          : { "filters[documentId][$eq]": projectIdentifierFromQuery };
        const fallbackRes = await fetchProjects({
          populate: "*",
          searchParams: fallbackParams,
        });
        const fallbackList = Array.isArray(fallbackRes?.data)
          ? fallbackRes.data
          : Array.isArray(fallbackRes)
            ? fallbackRes
            : [];
        row = fallbackList[0] || null;
      }

      if (!isMounted) return;
      setProject(row);
      const attrs = row?.attributes || row || {};
      const rawItems = attrs?.projectItem ?? row?.projectItem;
      const parsedSections = normalizeProjectItems(rawItems);
      setSections(parsedSections);
      if (
        rawItems &&
        typeof rawItems === "object" &&
        !Array.isArray(rawItems)
      ) {
        setDiscountPercent(
          hasFilledValue(rawItems.discountPercent)
            ? String(rawItems.discountPercent)
            : "",
        );
      }
      setHasPendingChanges(false);
      setLastEditedAt(null);
      setAutoSaveCountdownMs(AUTO_SAVE_DELAY_MS);
      setAutoSaveNotice("All changes saved");
    };

    loadProject()
      .catch((err) => {
        if (!isMounted) return;
        setError(err?.message || "Failed to load project items");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [projectId, projectIdentifierFromQuery]);

  useEffect(() => {
    let isMounted = true;
    fetchServiceTypes({ populate: "*" })
      .then((res) => {
        if (!isMounted) return;
        const list = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res)
            ? res
            : [];
        setServiceTypes(list);
      })
      .catch(() => {
        if (!isMounted) return;
        setServiceTypes([]);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    fetchAreas({ populate: "*" })
      .then((res) => {
        if (!isMounted) return;
        const list = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res)
            ? res
            : [];
        const options = list
          .map((item) => {
            const attrs = item?.attributes || item || {};
            return attrs?.area ?? item?.area ?? "";
          })
          .filter((value) => String(value || "").trim() !== "");
        setAreaOptions(Array.from(new Set(options)));
      })
      .catch(() => {
        if (!isMounted) return;
        setAreaOptions([]);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const attrs = project?.attributes || project || {};
  const customerName =
    attrs?.customer_crm?.name ||
    attrs?.customer_crm?.data?.attributes?.name ||
    attrs?.customer_crm?.data?.name ||
    "Customer Name";
  const projectIdentifier =
    project?.documentId ||
    attrs?.documentId ||
    project?.id ||
    attrs?.id ||
    null;

  const rows = useMemo(
    () =>
      sections.flatMap((section, sectionIndex) => [
        {
          _type: "section",
          label: section.label,
          key: `s-${sectionIndex}`,
          sectionIndex,
        },
        ...section.rows.map((row, rowIndex) => ({
          _type: "row",
          key: `r-${sectionIndex}-${rowIndex}`,
          sectionIndex,
          rowIndex,
          row,
        })),
      ]),
    [sections],
  );

  const subtotalAmount = useMemo(
    () =>
      sections.reduce(
        (sum, section) =>
          sum +
          section.rows.reduce(
            (inner, row) => inner + resolveRowAmount(row || {}),
            0,
          ),
        0,
      ),
    [sections],
  );
  const targetCostAmount = useMemo(
    () =>
      sections.reduce(
        (sum, section) =>
          sum +
          section.rows.reduce((inner, row) => {
            if (isHiddenRow(row) || isTbcRow(row) || isCancelledRow(row)) return inner;
            const quantity = toNumber(row?.qty ?? row?.quantity);
            const newCostRaw = row?.newCost ?? row?.new_cost;
            const unitCostRaw = row?.unitCost ?? row?.unit_cost;
            const unitPriceRaw = row?.unitPrice ?? row?.unit_price;
            const unitCost = hasFilledValue(newCostRaw)
              ? toNumber(newCostRaw)
              : hasFilledValue(unitCostRaw)
                ? toNumber(unitCostRaw)
                : toNumber(unitPriceRaw);
            return inner + quantity * unitCost;
          }, 0),
        0,
      ),
    [sections],
  );
  const rawActualCostFromDb = attrs?.actualCost ?? project?.actualCost;
  const hasActualCostFromDb = hasFilledValue(rawActualCostFromDb);
  const actualCostAmount = hasActualCostFromDb
    ? toNumber(rawActualCostFromDb)
    : targetCostAmount;
  const marginDataPayload = useMemo(
    () =>
      sections.map((section, index) => {
        const rows = Array.isArray(section?.rows) ? section.rows : [];
        const actualCost = rows.reduce((sum, row) => {
          if (isHiddenRow(row) || isTbcRow(row) || isCancelledRow(row)) return sum;
          const quantity = toNumber(row?.qty ?? row?.quantity);
          const newCostRaw = row?.newCost ?? row?.new_cost;
          const unitCostRaw = row?.unitCost ?? row?.unit_cost;
          const unitPriceRaw = row?.unitPrice ?? row?.unit_price;
          const unitCost = hasFilledValue(newCostRaw)
            ? toNumber(newCostRaw)
            : hasFilledValue(unitCostRaw)
              ? toNumber(unitCostRaw)
              : toNumber(unitPriceRaw);
          return sum + quantity * unitCost;
        }, 0);
        return {
          category: section?.label || `Section ${index + 1}`,
          actualCost,
        };
      }),
    [sections],
  );
  const discountValue = toNumber(discountPercent);
  const totalAmount = Math.max(
    subtotalAmount - subtotalAmount * (discountValue / 100),
    0,
  );
  const discountText = `${discountValue.toFixed(2)}%`;
  const quoteSubtotal = formatRm(subtotalAmount);
  const targetCost = formatRm(targetCostAmount);
  const actualCost = formatRm(actualCostAmount);
  const marginText = useMemo(() => {
    if (!totalAmount) return "0.00%";
    const margin = ((totalAmount - actualCostAmount) / totalAmount) * 100;
    return `${margin.toFixed(2)}%`;
  }, [totalAmount, actualCostAmount]);

  const serviceTypeOptions = useMemo(
    () =>
      serviceTypes
        .map((item) => {
          const attrs = item?.attributes || item || {};
          const isAble = Boolean(attrs?.isAble ?? item?.isAble ?? false);
          if (!isAble) return null;
          return {
            key:
              item?.documentId || attrs?.documentId || String(item?.id || ""),
            id: item?.id || attrs?.id || "",
            label: attrs?.Types ?? item?.Types ?? "Untitled",
            position: attrs?.position ?? item?.position ?? null,
          };
        })
        .filter(Boolean),
    [serviceTypes],
  );

  const selectableServiceTypeOptions = useMemo(() => {
    const usedKeys = new Set(
      sections
        .map((section) => section?.serviceTypeKey || "")
        .filter((key) => String(key).trim() !== ""),
    );
    return serviceTypeOptions.filter((option) => !usedKeys.has(option.key));
  }, [sections, serviceTypeOptions]);

  const sortSectionsByServiceTypePosition = useCallback((inputSections) => {
    const getSortMeta = (section) => {
      const matched =
        serviceTypeOptions.find((option) => option.key === section?.serviceTypeKey) ||
        serviceTypeOptions.find(
          (option) =>
            String(option.label).trim().toLowerCase() ===
            String(section?.label).trim().toLowerCase(),
        ) ||
        null;
      const positionRaw = matched?.position;
      const position = Number(positionRaw);
      const hasPosition = Number.isFinite(position);
      return {
        hasPosition,
        position: hasPosition ? position : Number.POSITIVE_INFINITY,
        label: String(section?.label || "").toLowerCase(),
      };
    };

    return [...inputSections].sort((a, b) => {
      const metaA = getSortMeta(a);
      const metaB = getSortMeta(b);
      if (metaA.position !== metaB.position) return metaA.position - metaB.position;
      return metaA.label.localeCompare(metaB.label);
    });
  }, [serviceTypeOptions]);

  const sectionsForOptionLoad = useMemo(
    () =>
      sections.map((section, index) => ({
        index,
        serviceTypeKey: section?.serviceTypeKey || "",
        label: section?.label || "",
      })),
    [sections],
  );

  const loadServiceListOptionsForType = async (matchedType) => {
    if (!matchedType) return [];

    let list = [];
    const byDocumentId = await fetchServiceLists({
      populate: "*",
      searchParams: {
        "filters[service_type][documentId][$eq]": matchedType.key,
      },
    });
    list = Array.isArray(byDocumentId?.data)
      ? byDocumentId.data
      : Array.isArray(byDocumentId)
        ? byDocumentId
        : [];

    if (!list.length && matchedType.id) {
      const byId = await fetchServiceLists({
        populate: "*",
        searchParams: {
          "filters[service_type][id][$eq]": String(matchedType.id),
        },
      });
      list = Array.isArray(byId?.data)
        ? byId.data
        : Array.isArray(byId)
          ? byId
          : [];
    }

    return list.map((item) => {
      const attrs = item?.attributes || item || {};
      const key =
        item?.documentId || attrs?.documentId || String(item?.id || "");
      const service =
        attrs?.Service ??
        attrs?.service ??
        item?.Service ??
        item?.service ??
        "-";
      const unit = attrs?.unit ?? item?.unit ?? "";
      const price = attrs?.price ?? item?.price ?? "";
      const cost = attrs?.cost ?? item?.cost ?? "";
      const priceValue = toNumber(price);
      const costValue = toNumber(cost);
      const initialMargin =
        priceValue > 0 && costValue > 0
          ? ((priceValue - costValue) / priceValue) * 100
          : 0;

      return {
        key,
        service,
        unit,
        priceValue: Number(priceValue.toFixed(2)),
        costValue: Number(costValue.toFixed(2)),
        marginValue: Number(initialMargin.toFixed(2)),
        row: {
          jobOrder: service,
          area: "",
          newCost: "",
          unitPrice: Number(priceValue.toFixed(2)),
          unitCost: Number(costValue.toFixed(2)),
          margin: Number(initialMargin.toFixed(2)),
          quantity: "",
          unit,
          ls: false,
          tbc: false,
          cancel: false,
          highlight: false,
          highlightColor: ROW_HIGHLIGHT_COLORS[0],
          hide: false,
          amount: "",
        },
        label: `${service}${unit ? ` (${unit})` : ""}${
          price !== "" ? ` - MYR ${Number(price).toFixed(2)}` : ""
        }`,
      };
    });
  };

  useEffect(() => {
    let isMounted = true;
    const loadAllSectionOptions = async () => {
      const entries = await Promise.all(
        sectionsForOptionLoad.map(async (sectionMeta) => {
          const matchedType =
            serviceTypeOptions.find((option) => option.key === sectionMeta.serviceTypeKey) ||
            serviceTypeOptions.find(
              (option) =>
                String(option.label).trim().toLowerCase() ===
                String(sectionMeta.label).trim().toLowerCase(),
            ) ||
            null;
          if (!matchedType) return [sectionMeta.index, []];
          try {
            const options = await loadServiceListOptionsForType(matchedType);
            return [sectionMeta.index, options];
          } catch {
            return [sectionMeta.index, []];
          }
        }),
      );
      if (!isMounted) return;
      setServiceListOptionsBySection(
        entries.reduce((acc, [index, options]) => {
          acc[index] = options;
          return acc;
        }, {}),
      );
    };

    loadAllSectionOptions().catch(() => {
      if (!isMounted) return;
      setServiceListOptionsBySection({});
    });
    return () => {
      isMounted = false;
    };
  }, [sectionsForOptionLoad, serviceTypeOptions]);

  useEffect(() => {
    if (!serviceTypeOptions.length) return;
    setSections((prev) => sortSectionsByServiceTypePosition(prev));
  }, [serviceTypeOptions, sortSectionsByServiceTypePosition]);

  useEffect(() => {
    if (!Object.keys(serviceListOptionsBySection).length) return;
    setSections((prev) => {
      let hasChanges = false;
      const next = prev.map((section, sectionIndex) => {
        const options = serviceListOptionsBySection[sectionIndex] || [];
        if (!options.length) return section;
        const currentRows = Array.isArray(section.rows) ? section.rows : [];
        const nextRows = currentRows.map((row) => {
          const hasUnitCost = hasFilledValue(row?.unitCost ?? row?.unit_cost);
          if (hasUnitCost) return row;
          const jobOrder =
            row?.jobOrder || row?.job_order || row?.description || row?.item || "";
          const match = options.find(
            (item) =>
              String(item?.service || "").trim().toLowerCase() ===
              String(jobOrder || "").trim().toLowerCase(),
          );
          if (!match) return row;
          hasChanges = true;
          return {
            ...row,
            unitCost: Number(match.costValue || 0).toFixed(2),
          };
        });
        if (!hasChanges) return section;
        return { ...section, rows: nextRows };
      });
      return hasChanges ? next : prev;
    });
  }, [serviceListOptionsBySection]);


  const itemInputSx = {
    "& .MuiInputBase-root": {
      height: 36,
      alignItems: "center",
    },
    "& .MuiInputBase-input": {
      py: 0,
    },
    "& .MuiInputAdornment-root": {
      alignSelf: "center",
      mt: 0,
    },
  };

  const markEdited = useCallback(() => {
    setHasPendingChanges(true);
    setLastEditedAt(Date.now());
    setAutoSaveCountdownMs(AUTO_SAVE_DELAY_MS);
    setAutoSaveNotice("Pending changes");
  }, []);

  const handleDiscountChange = (value) => {
    setDiscountPercent(value);
    markEdited();
  };

  const handleOpenAddSection = () => {
    setSelectedServiceTypeKey(
      selectableServiceTypeOptions[0]?.key || ADD_NEW_VALUE,
    );
    setAddSectionOpen(true);
  };

  const handleCloseAddSection = () => {
    setAddSectionOpen(false);
    setSelectedServiceTypeKey("");
  };

  const handleConfirmAddSection = () => {
    if (selectedServiceTypeKey === ADD_NEW_VALUE) {
      setSections((prev) => [
        ...prev,
        {
          label: "",
          serviceTypeKey: "",
          serviceTypeId: "",
          rows: [],
        },
      ]);
      markEdited();
      handleCloseAddSection();
      return;
    }

    const selectedOption = serviceTypeOptions.find(
      (item) => item.key === selectedServiceTypeKey,
    );
    if (!selectedOption) return;

    setSections((prev) => {
      const next = [...prev];
      next.push({
        label: toTitleCase(selectedOption.label),
        serviceTypeKey: selectedOption.key,
        serviceTypeId: selectedOption.id,
        rows: [],
      });
      return sortSectionsByServiceTypePosition(next);
    });
    markEdited();
    handleCloseAddSection();
  };

  const handleOpenAddServiceList = async (sectionIndex) => {
    const section = sections[sectionIndex];
    if (!section) return;

    const matchedType =
      serviceTypeOptions.find(
        (option) => option.key === section.serviceTypeKey,
      ) ||
      serviceTypeOptions.find(
        (option) =>
          String(option.label).trim().toLowerCase() ===
          String(section.label).trim().toLowerCase(),
      ) ||
      null;

    setError("");
    setActiveSectionIndex(sectionIndex);

    try {
      if (!matchedType) {
        setServiceListOptions([]);
        setSelectedServiceListKey(ADD_NEW_VALUE);
        setAddServiceListOpen(true);
        return;
      }
      const options = await loadServiceListOptionsForType(matchedType);

      setServiceListOptions(options);
      setSelectedServiceListKey(options[0]?.key || ADD_NEW_VALUE);
      setAddServiceListOpen(true);
    } catch (err) {
      setError(err?.message || "Failed to load service list options");
    }
  };

  const handleCloseAddServiceList = () => {
    setAddServiceListOpen(false);
    setActiveSectionIndex(-1);
    setServiceListOptions([]);
    setSelectedServiceListKey("");
  };

  const handleConfirmAddServiceList = () => {
    if (activeSectionIndex < 0 || !selectedServiceListKey) return;
    if (selectedServiceListKey === ADD_NEW_VALUE) {
      setSections((prev) =>
        prev.map((section, index) =>
          index === activeSectionIndex
            ? {
                ...section,
                rows: [
                  ...(Array.isArray(section.rows) ? section.rows : []),
                  {
                    jobOrder: "",
                    area: "",
                    newCost: "",
                    unitPrice: "",
                    quantity: "",
                    unit: "",
                    ls: false,
                    tbc: false,
                    cancel: false,
                    highlight: false,
                    highlightColor: ROW_HIGHLIGHT_COLORS[0],
                    hide: false,
                  },
                ],
              }
            : section,
        ),
      );
      markEdited();
      handleCloseAddServiceList();
      return;
    }

    const selectedOption = serviceListOptions.find(
      (option) => option.key === selectedServiceListKey,
    );
    if (!selectedOption) return;

    setSections((prev) =>
      prev.map((section, index) =>
        index === activeSectionIndex
          ? {
              ...section,
              rows: [
                ...(Array.isArray(section.rows) ? section.rows : []),
                selectedOption.row,
              ],
            }
          : section,
      ),
    );
    markEdited();
    handleCloseAddServiceList();
  };

  const handleRowFieldChange = (sectionIndex, rowIndex, field, value) => {
    setSections((prev) =>
      prev.map((section, sIdx) => {
        if (sIdx !== sectionIndex) return section;
        const currentRows = Array.isArray(section.rows) ? section.rows : [];
        return {
          ...section,
          rows: currentRows.map((row, rIdx) =>
            rIdx === rowIndex ? { ...row, [field]: value } : row,
          ),
        };
      }),
    );
    markEdited();
  };

  const handleRowPatch = (sectionIndex, rowIndex, patch = {}) => {
    setSections((prev) =>
      prev.map((section, sIdx) => {
        if (sIdx !== sectionIndex) return section;
        const currentRows = Array.isArray(section.rows) ? section.rows : [];
        return {
          ...section,
          rows: currentRows.map((row, rIdx) =>
            rIdx === rowIndex ? { ...row, ...patch } : row,
          ),
        };
      }),
    );
    markEdited();
  };

  const handleAmountDraftChange = (sectionIndex, rowIndex, value) => {
    handleRowPatch(sectionIndex, rowIndex, { amountInput: value });
  };

  const handleAmountCommit = (sectionIndex, rowIndex) => {
    setSections((prev) =>
      prev.map((section, sIdx) => {
        if (sIdx !== sectionIndex) return section;
        const currentRows = Array.isArray(section.rows) ? section.rows : [];
        return {
          ...section,
          rows: currentRows.map((row, rIdx) => {
            if (rIdx !== rowIndex) return row;
            if (!hasFilledValue(row?.amountInput)) {
              return row;
            }
            if (isTbcRow(row) || isCancelledRow(row) || isHiddenRow(row)) {
              return { ...row, amountInput: "" };
            }
            if (hasNewCostValue(row)) {
              return { ...row, amountInput: "" };
            }
            const enteredAmount = toNumber(row?.amountInput);
            const baseCost = resolveBaseCost(row);
            const quantity = toNumber(row?.qty ?? row?.quantity);
            const marginValue =
              enteredAmount > 0 && baseCost > 0
                ? ((enteredAmount - baseCost) / enteredAmount) * 100
                : 0;
            const patch = {
              amountInput: "",
              margin: marginValue.toFixed(2),
              ...(quantity > 0
                ? { unitPrice: (enteredAmount / quantity).toFixed(2) }
                : {}),
            };
            return { ...row, ...patch };
          }),
        };
      }),
    );
  };

  const handleJobOrderChange = (sectionIndex, rowIndex, value) => {
    const nextValue = String(value || "");
    const options = serviceListOptionsBySection[sectionIndex] || [];
    const selected =
      options.find(
        (item) => String(item.service).trim().toLowerCase() === nextValue.trim().toLowerCase(),
      ) || null;

    if (selected) {
      handleRowPatch(sectionIndex, rowIndex, {
        jobOrder: selected.service,
        unitPrice: selected.priceValue.toFixed(2),
        unitCost: selected.costValue.toFixed(2),
        margin: String(selected.marginValue.toFixed(2)),
        unit: selected.unit || "",
      });
      return;
    }

    // Custom service entry: reset pricing/margin defaults.
    handleRowPatch(sectionIndex, rowIndex, {
      jobOrder: nextValue,
      unitPrice: "0.00",
      unitCost: "0.00",
      margin: "0",
    });
  };

  const handleMarginChange = (sectionIndex, rowIndex, value) => {
    const marginValue = toNumber(value);
    const row = sections?.[sectionIndex]?.rows?.[rowIndex] || {};
    if (hasNewCostValue(row) || isTbcRow(row) || isCancelledRow(row) || isHiddenRow(row)) return;
    const unitCost = toNumber(row?.unitCost ?? row?.unit_cost);
    const unitPrice = toNumber(row?.unitPrice ?? row?.unit_price);
    const baseCost = unitCost > 0 ? unitCost : unitPrice;
    let nextUnitPrice = unitPrice;
    if (baseCost > 0 && marginValue < 100) {
      // Standard margin% based on sell price: margin = (sell - cost) / sell
      nextUnitPrice = baseCost / (1 - marginValue / 100);
    }
    handleRowPatch(sectionIndex, rowIndex, {
      margin: value,
      amountInput: "",
      unitPrice: nextUnitPrice.toFixed(2),
    });
  };

  const handleOpenRowOptions = (event, sectionIndex, rowIndex) => {
    setRowOptionsAnchorEl(event.currentTarget);
    setRowOptionsTarget({ sectionIndex, rowIndex });
  };

  const handleCloseRowOptions = () => {
    setRowOptionsAnchorEl(null);
  };

  const handleToggleRowOption = (field) => {
    const { sectionIndex, rowIndex } = rowOptionsTarget;
    if (sectionIndex < 0 || rowIndex < 0) return;
    const currentRow = sections?.[sectionIndex]?.rows?.[rowIndex] || {};
    const currentValue = toBoolean(currentRow?.[field]);
    const nextValue = !currentValue;
    if (field === "highlight") {
      handleRowPatch(sectionIndex, rowIndex, {
        highlight: nextValue,
        highlightColor:
          currentRow?.highlightColor || ROW_HIGHLIGHT_COLORS[0],
      });
      return;
    }
    if (field === "ls" && nextValue) {
      const frozenAmount = formatAmountByRule(currentRow);
      const previousQty = hasFilledValue(currentRow?.quantity)
        ? currentRow.quantity
        : currentRow?.qty ?? "";
      handleRowPatch(sectionIndex, rowIndex, {
        ls: true,
        quantity: "1",
        qty: undefined,
        amountInput: "",
        _lsPreviousQty: String(previousQty),
        lsPreviousQty: String(previousQty),
        ...(frozenAmount !== "-" && frozenAmount !== "TBC"
          ? { amount: toNumber(frozenAmount).toFixed(2) }
          : {}),
      });
      return;
    }
    if (field === "ls" && !nextValue) {
      const savedPreviousQty =
        currentRow?.lsPreviousQty ?? currentRow?._lsPreviousQty ?? "";
      let restoredQty = savedPreviousQty;
      if (!hasFilledValue(restoredQty)) {
        const unitPrice = toNumber(currentRow?.unitPrice ?? currentRow?.unit_price);
        const amount = toNumber(currentRow?.amount);
        restoredQty = unitPrice > 0 && amount > 0 ? String(amount / unitPrice) : "";
      }
      handleRowPatch(sectionIndex, rowIndex, {
        ls: false,
        quantity: restoredQty,
        qty: undefined,
        amount: "",
        amountInput: "",
        _lsPreviousQty: "",
        lsPreviousQty: "",
      });
      return;
    }
    handleRowPatch(sectionIndex, rowIndex, {
      [field]: nextValue,
      ...(field === "tbc" && nextValue ? { cancel: false } : {}),
      ...(field === "cancel" && nextValue ? { tbc: false } : {}),
    });
  };

  const handleRowHighlightColorChange = (color) => {
    const { sectionIndex, rowIndex } = rowOptionsTarget;
    if (sectionIndex < 0 || rowIndex < 0) return;
    if (!ROW_HIGHLIGHT_COLORS.includes(color)) return;
    handleRowPatch(sectionIndex, rowIndex, {
      highlight: true,
      highlightColor: color,
    });
  };

  const handleRowEditBlocked = (row) => {
    if (isHiddenRow(row)) {
      window.alert("This row is hidden. Please switch off Hide first to edit.");
      return;
    }
    if (isLsRow(row)) {
      window.alert("This row is locked by LS. Please switch off LS first to edit.");
    }
  };

  const getRowOptionValue = (field) => {
    const { sectionIndex, rowIndex } = rowOptionsTarget;
    if (sectionIndex < 0 || rowIndex < 0) return false;
    return toBoolean(sections?.[sectionIndex]?.rows?.[rowIndex]?.[field]);
  };

  const isJobOrderFromServiceList = (sectionIndex, row) => {
    const options = serviceListOptionsBySection[sectionIndex] || [];
    const jobOrder =
      row?.jobOrder || row?.job_order || row?.description || row?.item || "";
    const normalized = String(jobOrder).trim().toLowerCase();
    if (!normalized) return false;
    return options.some(
      (item) => String(item?.service || "").trim().toLowerCase() === normalized,
    );
  };

  const handleSectionLabelChange = (sectionIndex, value) => {
    setSections((prev) =>
      prev.map((section, idx) =>
        idx === sectionIndex
          ? { ...section, label: toTitleCase(value) }
          : section,
      ),
    );
    markEdited();
  };

  const handleSectionNameSelect = (sectionIndex, value) => {
    const nextLabel = String(value || "");
    const matchedType = serviceTypeOptions.find(
      (option) =>
        String(option?.label || "").trim().toLowerCase() ===
        nextLabel.trim().toLowerCase(),
    );
    setSections((prev) =>
      prev.map((section, idx) =>
        idx === sectionIndex
          ? {
              ...section,
              label: toTitleCase(nextLabel),
              serviceTypeKey: matchedType?.key || "",
              serviceTypeId: matchedType?.id || "",
            }
          : section,
      ),
    );
    markEdited();
  };

  const normalizeRowForSave = (row) => {
    const {
      _duplicateToken,
      amountInput: _amountInput,
      ...persistedRow
    } = row || {};
    const marginValue = hasNewCostValue(row)
      ? resolveMarginPercent(row).toFixed(2)
      : hasFilledValue(row?.margin)
        ? row.margin
        : "30";
    const amountValue = formatAmountByRule(row);
    return {
      ...persistedRow,
      ls: toBoolean(row?.ls ?? row?.LS),
      tbc: toBoolean(row?.tbc ?? row?.TBC),
      cancel: toBoolean(row?.cancel ?? row?.Cancel ?? row?.cancelled ?? row?.Cancelled),
      highlight: toBoolean(row?.highlight ?? row?.HL),
      highlightColor: getRowHighlightColor(row),
      hide: toBoolean(row?.hide ?? row?.Hide),
      margin: marginValue,
      amount: amountValue === "-" ? "" : amountValue,
    };
  };

  const handleDeleteSection = (sectionIndex) => {
    setSections((prev) => prev.filter((_, index) => index !== sectionIndex));
    markEdited();
  };

  const handleDuplicateSection = (sectionIndex) => {
    setSections((prev) => {
      const source = prev[sectionIndex];
      if (!source) return prev;
      const duplicate = {
        ...source,
        rows: (Array.isArray(source.rows) ? source.rows : []).map((row) => ({
          ...row,
        })),
      };
      const next = [...prev];
      next.splice(sectionIndex + 1, 0, duplicate);
      return next;
    });
    markEdited();
  };

  const handleDuplicateItem = (sectionIndex, rowIndex) => {
    const duplicateToken = `${Date.now()}-${sectionIndex}-${rowIndex}`;
    setSections((prev) =>
      prev.map((section, sIdx) => {
        if (sIdx !== sectionIndex) return section;
        const source = section?.rows?.[rowIndex];
        if (!source) return section;
        const currentRows = Array.isArray(section.rows) ? section.rows : [];
        const nextRows = [...currentRows];
        nextRows.splice(rowIndex + 1, 0, {
          ...source,
          _duplicateToken: duplicateToken,
        });
        return { ...section, rows: nextRows };
      }),
    );
    setHighlightDuplicateToken(duplicateToken);
    markEdited();
  };

  const handleDeleteItem = (sectionIndex, rowIndex) => {
    setSections((prev) =>
      prev.map((section, sIdx) => {
        if (sIdx !== sectionIndex) return section;
        const currentRows = Array.isArray(section.rows) ? section.rows : [];
        return {
          ...section,
          rows: currentRows.filter((_, rIdx) => rIdx !== rowIndex),
        };
      }),
    );
    markEdited();
  };

  const toggleDescriptionEditor = (sectionIndex, rowIndex) => {
    const key = `${sectionIndex}-${rowIndex}`;
    setOpenDescriptionEditors((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const persistProject = useCallback(async ({ navigateAfter = false, auto = false } = {}) => {
    if (!projectIdentifier) return;
    if (auto) {
      setAutoSaving(true);
      setAutoSaveNotice("Autosaving...");
    } else {
      setSaving(true);
      setAutoSaveNotice("Saving...");
    }
    setError("");
    try {
      await updateProject(projectIdentifier, {
        projectItem: {
          discountPercent: discountPercent,
          sections: sections.map((section) => ({
            label: section.label,
            serviceTypeKey: section.serviceTypeKey || "",
            serviceTypeId: section.serviceTypeId || "",
            items: Array.isArray(section.rows)
              ? section.rows.map((row) => normalizeRowForSave(row || {}))
              : [],
          })),
        },
        quoteSubtotal: subtotalAmount,
        discount: discountValue,
        targetCost: targetCostAmount,
        actualCost: targetCostAmount,
        marginData: marginDataPayload,
      });
      setHasPendingChanges(false);
      setLastEditedAt(null);
      setAutoSaveCountdownMs(AUTO_SAVE_DELAY_MS);
      setHighlightDuplicateToken("");
      const savedAt = new Date().toLocaleTimeString();
      setAutoSaveNotice(auto ? `Autosaved at ${savedAt}` : "Saved");
      if (navigateAfter) {
        navigate(`/projects/details/${encodeURIComponent(projectId)}`);
      }
    } catch (err) {
      setError(err?.message || "Failed to save project items");
      setAutoSaveNotice(auto ? "Autosave failed" : "Save failed");
    } finally {
      if (auto) {
        setAutoSaving(false);
      } else {
        setSaving(false);
      }
    }
  }, [
    discountPercent,
    discountValue,
    navigate,
    projectId,
    projectIdentifier,
    sections,
    subtotalAmount,
    targetCostAmount,
    marginDataPayload,
  ]);

  const handleSave = async () => {
    await persistProject({ navigateAfter: true, auto: false });
  };

  const getBqRowKey = (sectionIndex, rowIndex) =>
    `${sectionIndex}:${rowIndex}`;

  const handleBqButtonClick = async () => {
    if (!bqSelectionMode) {
      setBqSelectedRows(
        new Set(
          sections.flatMap((section, sectionIndex) =>
            (section?.rows || []).map((_, rowIndex) =>
              getBqRowKey(sectionIndex, rowIndex),
            ),
          ),
        ),
      );
      setBqSelectionMode(true);
      return;
    }

    const selectedSections = sections
      .map((section, sectionIndex) => ({
        ...section,
        rows: (section?.rows || []).filter((_, rowIndex) =>
          bqSelectedRows.has(getBqRowKey(sectionIndex, rowIndex)),
        ),
      }))
      .filter((section) => section.rows.length > 0);
    if (!selectedSections.length) {
      setError("Select at least one item before printing the BQ.");
      return;
    }

    setBqPrinting(true);
    setError("");
    try {
      const [{ pdf }, { default: BqPdf }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("../pdf/BqPdf"),
      ]);
      const response = await fetchOrganizations({
        populate: "*",
        searchParams: {
          "sort[0]": "id:asc",
          "pagination[limit]": 1,
        },
      });
      const organization = response?.data?.[0] || response?.[0] || {};
      const org = organization?.attributes || organization;
      const baseUrl = import.meta.env.VITE_STRAPI_URL || "";
      const blob = await pdf(
        <BqPdf
          sections={selectedSections}
          company={{
            name:
              org?.company_name ||
              org?.name ||
              org?.official_name ||
              org?.officialName ||
              "-",
            ssm: org?.ssm || org?.SSM || "",
            address: formatOrganizationAddress(org?.address),
            docLogoUrl: resolveOrganizationLogo(org, baseUrl),
          }}
        />,
      ).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      setError(err?.message || "Failed to generate BQ PDF");
    } finally {
      setBqPrinting(false);
    }
  };

  const handleBqSectionToggle = (sectionIndex) => {
    const keys = (sections?.[sectionIndex]?.rows || []).map((_, rowIndex) =>
      getBqRowKey(sectionIndex, rowIndex),
    );
    setBqSelectedRows((current) => {
      const next = new Set(current);
      const allSelected = keys.length > 0 && keys.every((key) => next.has(key));
      keys.forEach((key) => (allSelected ? next.delete(key) : next.add(key)));
      return next;
    });
  };

  const handleBqRowToggle = (sectionIndex, rowIndex) => {
    const key = getBqRowKey(sectionIndex, rowIndex);
    setBqSelectedRows((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleCancelBqSelection = () => {
    setBqSelectionMode(false);
    setBqSelectedRows(new Set());
    setError("");
  };

  useEffect(() => {
    if (!hasPendingChanges || !lastEditedAt || saving || autoSaving) return;
    const interval = setInterval(() => {
      const elapsed = Date.now() - lastEditedAt;
      const remaining = Math.max(AUTO_SAVE_DELAY_MS - elapsed, 0);
      setAutoSaveCountdownMs(remaining);
      if (remaining <= 0) {
        persistProject({ navigateAfter: false, auto: true });
        return;
      }
      const remainingSeconds = Math.ceil(remaining / 1000);
      setAutoSaveNotice(`Autosave in ${remainingSeconds}s`);
    }, 1000);
    return () => clearInterval(interval);
  }, [autoSaving, hasPendingChanges, lastEditedAt, persistProject, saving]);

  const autoSaveProgress = useMemo(() => {
    if (autoSaving) return 100;
    if (!hasPendingChanges) return 0;
    const elapsed = AUTO_SAVE_DELAY_MS - autoSaveCountdownMs;
    return Math.max(0, Math.min(100, (elapsed / AUTO_SAVE_DELAY_MS) * 100));
  }, [autoSaveCountdownMs, autoSaving, hasPendingChanges]);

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
          <div className="mainPage" style={{ gap: "0.75rem" }}>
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
              <div
                style={{
                  borderRadius: 16,
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  flex: 1,
                  minHeight: 0,
                }}
              >
                <div
                  style={{
                    padding: 16,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    position: "relative",
                  }}
                >
                  <div>
                    <Typography variant="h5" sx={{ mb: 1 }}>
                      Project: {projectId} - {customerName}
                    </Typography>
                    <div style={{ display: "flex", gap: 24 }}>
                      <div>
                        <Typography variant="caption">
                          Total Discount:
                        </Typography>
                        <Typography variant="h5">{discountText}</Typography>
                      </div>
                      <div>
                        <Typography variant="caption">
                          Quote Subtotal:
                        </Typography>
                        <Typography variant="h5">{quoteSubtotal}</Typography>
                      </div>
                      <div>
                        <Typography variant="caption">Target Cost:</Typography>
                        <Typography variant="h5">{targetCost}</Typography>
                      </div>
                      <div>
                        <Typography variant="caption">Actual Cost:</Typography>
                        <Typography variant="h5">{actualCost}</Typography>
                      </div>
                      <div>
                        <Typography variant="caption">
                          Project Margin
                        </Typography>
                        <Typography variant="h5">{marginText}</Typography>
                      </div>
                    </div>
                  </div>
                  <div
                    style={{
                      position: "absolute",
                      left: "50%",
                      top: 8,
                      transform: "translateX(-50%)",
                      minWidth: 180,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 4,
                      pointerEvents: "none",
                    }}
                  >
                    <Typography variant="caption" sx={{ opacity: 0.9 }}>
                      {autoSaveNotice}
                    </Typography>
                    {(autoSaving || hasPendingChanges) && (
                      <div style={{ width: "100%" }}>
                        <LinearProgress
                          variant={autoSaving ? "indeterminate" : "determinate"}
                          value={autoSaveProgress}
                        />
                      </div>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <Button
                      variant="text"
                      onClick={() => navigate(`/projects/details/${encodeURIComponent(projectId)}`)}
                      sx={{ textTransform: "none", color: "#fff" }}
                      startIcon={<ArrowBackOutlinedIcon />}
                    >
                      Back
                    </Button>
                    <Button
                      variant={bqSelectionMode ? "contained" : "text"}
                      onClick={handleBqButtonClick}
                      disabled={bqPrinting}
                      sx={{
                        textTransform: "none",
                        color: bqSelectionMode ? "#111" : "#fff",
                      }}
                      startIcon={
                        bqPrinting ? (
                          <CircularProgress size={16} color="inherit" />
                        ) : (
                          <PrintOutlinedIcon />
                        )
                      }
                    >
                      {bqPrinting
                        ? "Preparing..."
                        : bqSelectionMode
                          ? "Print Now"
                          : "Print BQ"}
                    </Button>
                    {bqSelectionMode ? (
                      <Button
                        variant="text"
                        onClick={handleCancelBqSelection}
                        disabled={bqPrinting}
                        sx={{ textTransform: "none", color: "#fff" }}
                      >
                        Cancel
                      </Button>
                    ) : null}
                    <Button
                      variant="text"
                      onClick={handleSave}
                      disabled={saving || autoSaving}
                      sx={{ textTransform: "none", color: "#fff" }}
                      startIcon={<SaveOutlinedIcon />}
                    >
                      {saving || autoSaving ? "Saving..." : "Save"}
                    </Button>
                  </div>
                </div>

                <div
                  style={{
                    flex: 1,
                    minHeight: 0,
                    display: "flex",
                    flexDirection: "column",
                  }}
                >
                  <div style={{ flex: 1, minHeight: 0, overflow: "auto" }}>
                    <Table
                      stickyHeader
                      size="small"
                      sx={{ tableLayout: "fixed", width: "100%" }}
                    >
                      <TableHead
                        sx={{
                          "& .MuiTableCell-head": {
                            paddingLeft: "16px !important",
                            textAlign: "center !important",
                          },
                          "& .MuiTableCell-head:first-of-type": {
                            paddingLeft: "40px !important",
                          },
                        }}
                      >
                              <TableRow
                                sx={{
                                  "& .MuiTableCell-root": {
                                    py: 0.5,
                                    verticalAlign: "middle",
                                  },
                                }}
                              >
                          <TableCell sx={{ width: "27%" }}>Job Order</TableCell>
                          <TableCell sx={{ width: "9%" }}>Subsection</TableCell>
                          <TableCell sx={{ width: "9%" }}>New Cost</TableCell>
                          <TableCell sx={{ width: "9%" }}>Unit Price</TableCell>
                          <TableCell sx={{ width: "8%" }}>Qty</TableCell>
                          <TableCell sx={{ width: "8%" }}>Unit</TableCell>
                          <TableCell sx={{ width: "8%" }}>Amount</TableCell>
                          <TableCell align="right" sx={{ width: "8%" }}>
                            Margin
                          </TableCell>
                          <TableCell
                            align="right"
                            sx={{ width: "13%", minWidth: 180 }}
                          ></TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {rows.map((entry) =>
                          entry._type === "section" ? (
                            <Fragment key={entry.key}>
                              <TableRow
                                sx={{
                                  height: "28px !important",
                                  "& .MuiTableCell-root": {
                                    py: "0 !important",
                                    height: "28px !important",
                                    lineHeight: 1.1,
                                    position: "sticky",
                                    top: "34px",
                                    zIndex: 2,
                                  },
                                }}
                              >
                                <TableCell
                                  colSpan={8}
                                  align="center"
                                  sx={{
                                    opacity: 0.85,
                                    backgroundColor: "#4c4c4c",
                                    height: "28px !important",
                                    py: "0 !important",
                                    zIndex: 3,
                                    position: "relative",
                                  }}
                                >
                                  {bqSelectionMode ? (
                                    <Checkbox
                                      size="small"
                                      checked={
                                        (sections?.[entry.sectionIndex]?.rows || [])
                                          .length > 0 &&
                                        (sections?.[entry.sectionIndex]?.rows || []).every(
                                          (_, rowIndex) =>
                                            bqSelectedRows.has(
                                              getBqRowKey(entry.sectionIndex, rowIndex),
                                            ),
                                        )
                                      }
                                      indeterminate={
                                        (sections?.[entry.sectionIndex]?.rows || []).some(
                                          (_, rowIndex) =>
                                            bqSelectedRows.has(
                                              getBqRowKey(entry.sectionIndex, rowIndex),
                                            ),
                                        ) &&
                                        !(sections?.[entry.sectionIndex]?.rows || []).every(
                                          (_, rowIndex) =>
                                            bqSelectedRows.has(
                                              getBqRowKey(entry.sectionIndex, rowIndex),
                                            ),
                                        )
                                      }
                                      onChange={() =>
                                        handleBqSectionToggle(entry.sectionIndex)
                                      }
                                      sx={{
                                        position: "absolute",
                                        left: 2,
                                        top: "50%",
                                        zIndex: 4,
                                        p: 0.25,
                                        color: "#fff",
                                        transform: "translateY(-50%)",
                                      }}
                                    />
                                  ) : null}
                                  <div
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: 8,
                                      minHeight: 24,
                                    }}
                                  >
                                    <Tooltip title={entry.label || ""} arrow>
                                      <Autocomplete
                                        freeSolo
                                        disableClearable
                                        forcePopupIcon
                                        options={serviceTypeOptions
                                          .map((option) => option?.label)
                                          .filter(Boolean)}
                                        value={entry.label}
                                        onInputChange={(_, newInputValue) =>
                                          handleSectionLabelChange(
                                            entry.sectionIndex,
                                            newInputValue,
                                          )
                                        }
                                        onChange={(_, newValue) =>
                                          handleSectionNameSelect(
                                            entry.sectionIndex,
                                            typeof newValue === "string"
                                              ? newValue
                                              : "",
                                          )
                                        }
                                        sx={{
                                          width: 230,
                                          "& .MuiFilledInput-root": {
                                            height: 20,
                                            minHeight: 20,
                                            py: "0 !important",
                                            pr: "24px !important",
                                          },
                                          "& .MuiAutocomplete-input": {
                                            textAlign: "center",
                                            overflow: "hidden",
                                            textOverflow: "ellipsis",
                                            whiteSpace: "nowrap",
                                            py: "0 !important",
                                            height: "20px !important",
                                            lineHeight: "20px !important",
                                            fontSize: 14,
                                          },
                                          "& .MuiAutocomplete-endAdornment": {
                                            top: "50%",
                                            right: 2,
                                            transform: "translateY(-50%)",
                                          },
                                          "& .MuiAutocomplete-popupIndicator": {
                                            p: 0,
                                          },
                                          "& .MuiSvgIcon-root": {
                                            fontSize: 17,
                                          },
                                        }}
                                        renderInput={(params) => (
                                          <TextField
                                            {...params}
                                            size="small"
                                            variant="filled"
                                            placeholder="Select or type"
                                            InputProps={{
                                              ...params.InputProps,
                                              disableUnderline: true,
                                            }}
                                          />
                                        )}
                                      />
                                    </Tooltip>
                                    <IconButton
                                      size="small"
                                      sx={{ p: 0, width: 20, height: 20 }}
                                      onClick={() =>
                                        handleOpenAddServiceList(
                                          entry.sectionIndex,
                                        )
                                      }
                                    >
                                      <AddIcon sx={{ fontSize: 16 }} />
                                    </IconButton>
                                  </div>
                                </TableCell>
                                <TableCell
                                  align="right"
                                  sx={{
                                    opacity: 0.85,
                                    backgroundColor: "#4c4c4c",
                                    zIndex: 3,
                                  }}
                                >
                                  <Tooltip title="Duplicate section" arrow>
                                    <IconButton
                                      size="small"
                                      sx={{ p: 0, width: 20, height: 20 }}
                                      onClick={() =>
                                        handleDuplicateSection(entry.sectionIndex)
                                      }
                                    >
                                      <ContentCopyOutlinedIcon sx={{ fontSize: 15 }} />
                                    </IconButton>
                                  </Tooltip>
                                  <IconButton
                                    size="small"
                                    sx={{ p: 0, width: 20, height: 20 }}
                                    onClick={() =>
                                      handleDeleteSection(entry.sectionIndex)
                                    }
                                  >
                                    <DeleteOutlineIcon sx={{ fontSize: 16 }} />
                                  </IconButton>
                                </TableCell>
                              </TableRow>
                            </Fragment>
                          ) : (
                            <Fragment key={entry.key}>
                              {(() => {
                                const rowIsHidden = isHiddenRow(entry.row || {});
                                const rowIsLs = isLsRow(entry.row || {});
                                const rowIsTbc = isTbcRow(entry.row || {});
                                const rowIsCancelled = isCancelledRow(entry.row || {});
                                const rowIsHighlighted = isHighlightedRow(entry.row || {});
                                const rowHighlightColor = getRowHighlightColor(entry.row || {});
                                const rowReadOnly = rowIsHidden || rowIsLs;
                                const amountDisplay = formatAmountByRule(entry.row || {});
                                const descriptionKey = `${entry.sectionIndex}-${entry.rowIndex}`;
                                const itemDescription = String(
                                  entry.row?.itemDescription || "",
                                );
                                const descriptionOpen =
                                  openDescriptionEditors.has(descriptionKey) ||
                                  Boolean(itemDescription);
                                return (
                              <TableRow
                                onClick={(event) => {
                                  if (!rowReadOnly) return;
                                  const target = event.target;
                                  if (
                                    target?.closest &&
                                    target.closest(
                                      "button, [role='button'], input, textarea, .MuiIconButton-root, .MuiSwitch-root",
                                    )
                                  ) {
                                    return;
                                  }
                                  handleRowEditBlocked(entry.row || {});
                                }}
                                sx={{
                                  height: descriptionOpen
                                    ? "auto !important"
                                    : "48px !important",
                                  "& .MuiTableCell-root": {
                                    py: descriptionOpen
                                      ? "6px !important"
                                      : "0 !important",
                                    height: descriptionOpen
                                      ? "auto !important"
                                      : "48px !important",
                                    lineHeight: 1.1,
                                    textAlign: "center",
                                    alignItems: "center",
                                    verticalAlign: descriptionOpen
                                      ? "top"
                                      : "middle",
                                    ...(rowIsHidden
                                      ? {
                                          backgroundColor: "rgba(255, 77, 79, 0.18)",
                                          opacity: 0.6,
                                          color: "#ff6b6b",
                                        }
                                      : {}),
                                    ...(rowIsLs
                                      ? {
                                          color: "#9f2f2f",
                                        }
                                      : {}),
                                    ...(rowIsHighlighted && !rowIsHidden
                                      ? {
                                          backgroundColor: `${rowHighlightColor}33`,
                                        }
                                      : {}),
                                    ...(rowIsTbc && !rowIsHidden
                                      ? {
                                          backgroundColor: "rgba(159, 47, 47, 0.22)",
                                          boxShadow:
                                            "inset 0 1px 0 rgba(159, 47, 47, 0.55), inset 0 -1px 0 rgba(159, 47, 47, 0.55)",
                                        }
                                      : {}),
                                    ...(rowIsCancelled && !rowIsHidden
                                      ? {
                                          backgroundColor: "rgba(159, 47, 47, 0.22)",
                                          boxShadow:
                                            "inset 0 1px 0 rgba(159, 47, 47, 0.55), inset 0 -1px 0 rgba(159, 47, 47, 0.55)",
                                        }
                                      : {}),
                                  },
                                  ...(rowIsHidden
                                    ? {
                                        "& .MuiInputBase-input, & .MuiSvgIcon-root, & .MuiInputAdornment-root": {
                                          color: "#ff6b6b !important",
                                        },
                                        "& .MuiInputBase-input.Mui-disabled": {
                                          WebkitTextFillColor: "#ff6b6b !important",
                                          color: "#ff6b6b !important",
                                        },
                                      }
                                    : {}),
                                  ...(rowIsLs
                                    ? {
                                        "& .MuiInputBase-input, & .MuiSvgIcon-root, & .MuiInputAdornment-root": {
                                          color: "#9f2f2f !important",
                                        },
                                        "& .MuiInputBase-input.Mui-disabled": {
                                          WebkitTextFillColor: "#9f2f2f !important",
                                          color: "#9f2f2f !important",
                                        },
                                      }
                                    : {}),
                                  ...(entry.row?._duplicateToken ===
                                  highlightDuplicateToken
                                    ? {
                                        "& .MuiTableCell-root": {
                                          py: "0 !important",
                                          height: "28px !important",
                                          lineHeight: 1.1,
                                          textAlign: "center",
                                          alignItems: "center",
                                          backgroundColor:
                                            "rgba(255, 214, 10, 0.14)",
                                          boxShadow:
                                            "inset 0 0 0 1px rgba(255, 214, 10, 0.14)",
                                        },
                                      }
                                    : {}),
                                }}
                              >
                                <TableCell
                                  sx={{
                                    position: "relative",
                                    overflow: "visible",
                                    pl: bqSelectionMode
                                      ? "34px !important"
                                      : undefined,
                                  }}
                                >
                                  {bqSelectionMode ? (
                                    <Checkbox
                                      size="small"
                                      checked={bqSelectedRows.has(
                                        getBqRowKey(
                                          entry.sectionIndex,
                                          entry.rowIndex,
                                        ),
                                      )}
                                      onChange={() =>
                                        handleBqRowToggle(
                                          entry.sectionIndex,
                                          entry.rowIndex,
                                        )
                                      }
                                      onClick={(event) => event.stopPropagation()}
                                      sx={{
                                        position: "absolute",
                                        left: 2,
                                        top: "50%",
                                        zIndex: 2,
                                        p: 0.25,
                                        transform: "translateY(-50%)",
                                      }}
                                    />
                                  ) : null}
                                  {rowIsTbc || rowIsCancelled ? (
                                    <Chip
                                      label={rowIsCancelled ? "CANCEL" : "TBC"}
                                      size="small"
                                      sx={{
                                        position: "absolute",
                                        top: 0,
                                        left: "10px",
                                        zIndex: 1,
                                        height: 18,
                                        transform: "translateY(-50%)",
                                        backgroundColor: "#9f2f2f",
                                        color: "#332800",
                                        fontSize: 10,
                                        fontWeight: 700,
                                        "& .MuiChip-label": {
                                          px: 1,
                                        },
                                      }}
                                    />
                                  ) : null}
                                  <Tooltip
                                    title={
                                      entry.row?.jobOrder ||
                                      entry.row?.job_order ||
                                      entry.row?.description ||
                                      entry.row?.item ||
                                      ""
                                    }
                                    arrow
                                  >
                                    <Autocomplete
                                      freeSolo
                                      disableClearable
                                      disabled={rowReadOnly}
                                      forcePopupIcon
                                      popupIcon={<ArrowDropDownIcon />}
                                      options={(serviceListOptionsBySection[entry.sectionIndex] || [])
                                        .map((item) => item.service)
                                        .filter(Boolean)}
                                      value={
                                        entry.row?.jobOrder ||
                                        entry.row?.job_order ||
                                        entry.row?.description ||
                                        entry.row?.item ||
                                        ""
                                      }
                                      onInputChange={(_, newInputValue) =>
                                        handleJobOrderChange(
                                          entry.sectionIndex,
                                          entry.rowIndex,
                                          newInputValue,
                                        )
                                      }
                                      onChange={(_, newValue) =>
                                        handleJobOrderChange(
                                          entry.sectionIndex,
                                          entry.rowIndex,
                                          typeof newValue === "string" ? newValue : "",
                                        )
                                      }
                                      sx={{
                                        "& .MuiFilledInput-root": {
                                          height: 36,
                                          minHeight: 36,
                                          display: "flex",
                                          alignItems: "center",
                                          pr: "4px !important",
                                          pt: "0 !important",
                                          pb: "0 !important",
                                        },
                                        "& .MuiFilledInput-input": {
                                          paddingTop: "0 !important",
                                          paddingBottom: "0 !important",
                                          height: "36px",
                                          lineHeight: "36px",
                                          overflow: "hidden",
                                          textOverflow: "ellipsis",
                                          whiteSpace: "nowrap",
                                        },
                                        "& .MuiAutocomplete-input": {
                                          paddingTop: "0 !important",
                                          paddingBottom: "0 !important",
                                          height: "36px !important",
                                          lineHeight: "36px !important",
                                        },
                                        "& .MuiAutocomplete-endAdornment": {
                                          right: 4,
                                          top: "50%",
                                          transform: "translateY(-50%)",
                                        },
                                        "& .MuiAutocomplete-popupIndicator": {
                                          p: "2px",
                                        },
                                        "& .MuiAutocomplete-popupIndicator .MuiSvgIcon-root": {
                                          fontSize: 18,
                                        },
                                      }}
                                      renderInput={(params) => (
                                        <TextField
                                          {...params}
                                          size="small"
                                          variant="filled"
                                          fullWidth
                                          placeholder="Select or type"
                                          sx={itemInputSx}
                                        />
                                      )}
                                    />
                                  </Tooltip>
                                  {descriptionOpen ? (
                                    <TextField
                                      size="small"
                                      variant="standard"
                                      fullWidth
                                      multiline
                                      minRows={1}
                                      disabled={rowReadOnly}
                                      placeholder="Add item description..."
                                      value={itemDescription}
                                      onChange={(event) =>
                                        handleRowFieldChange(
                                          entry.sectionIndex,
                                          entry.rowIndex,
                                          "itemDescription",
                                          event.target.value,
                                        )
                                      }
                                      sx={{
                                        mt: -0.5,
                                        ml: 1.5,
                                        width: "calc(100% - 12px)",
                                        "& .MuiInputBase-root": {
                                          fontSize: 11,
                                          lineHeight: 1.25,
                                        },
                                        "& .MuiInputBase-input": {
                                          py: 0.25,
                                          color: "#9e9e9e",
                                        },
                                      }}
                                    />
                                  ) : null}
                                </TableCell>
                                <TableCell>
                                  <Autocomplete
                                    freeSolo
                                    disableClearable
                                    disabled={rowReadOnly}
                                    options={areaOptions}
                                    forcePopupIcon
                                    popupIcon={<ArrowDropDownIcon />}
                                    sx={{
                                      minWidth: 150,
                                      "& .MuiFilledInput-root": {
                                        height: 36,
                                        minHeight: 36,
                                        display: "flex",
                                        alignItems: "center",
                                        pr: "4px !important",
                                        pt: "0 !important",
                                        pb: "0 !important",
                                      },
                                      "& .MuiFilledInput-input": {
                                        paddingTop: "0 !important",
                                        paddingBottom: "0 !important",
                                        height: "36px",
                                        lineHeight: "36px",
                                      },
                                      "& .MuiAutocomplete-input": {
                                        paddingTop: "0 !important",
                                        paddingBottom: "0 !important",
                                        height: "36px !important",
                                        lineHeight: "36px !important",
                                      },
                                      "& .MuiAutocomplete-endAdornment": {
                                        right: 4,
                                        top: "50%",
                                        transform: "translateY(-50%)",
                                      },
                                      "& .MuiAutocomplete-popupIndicator": {
                                        p: "2px",
                                      },
                                      "& .MuiAutocomplete-popupIndicator .MuiSvgIcon-root": {
                                        fontSize: 18,
                                      },
                                    }}
                                    value={entry.row?.area ?? ""}
                                    onInputChange={(_, newInputValue) =>
                                      handleRowFieldChange(
                                        entry.sectionIndex,
                                        entry.rowIndex,
                                        "area",
                                        newInputValue,
                                      )
                                    }
                                    onChange={(_, newValue) =>
                                      handleRowFieldChange(
                                        entry.sectionIndex,
                                        entry.rowIndex,
                                        "area",
                                        typeof newValue === "string" ? newValue : "",
                                      )
                                    }
                                    renderInput={(params) => (
                                      <TextField
                                        {...params}
                                        size="small"
                                        variant="filled"
                                        fullWidth
                                        placeholder="Please state"
                                        sx={{
                                          ...itemInputSx,
                                          "& .MuiInputBase-input": {
                                            ...itemInputSx["& .MuiInputBase-input"],
                                            overflow: "hidden",
                                            textOverflow: "ellipsis",
                                            whiteSpace: "nowrap",
                                          },
                                        }}
                                      />
                                    )}
                                  />
                                </TableCell>
                                <TableCell>
                                  <TextField
                                    size="small"
                                    variant="filled"
                                    type="number"
                                    disabled={rowReadOnly}
                                    inputProps={{ step: "0.01" }}
                                    fullWidth
                                    value={
                                      hasFilledValue(
                                        entry.row?.newCost ?? entry.row?.new_cost,
                                      )
                                        ? toNumber(
                                            entry.row?.newCost ?? entry.row?.new_cost,
                                          ).toFixed(2)
                                        : ""
                                    }
                                    onChange={(e) =>
                                      handleRowFieldChange(
                                        entry.sectionIndex,
                                        entry.rowIndex,
                                        "newCost",
                                        e.target.value,
                                      )
                                    }
                                    onBlur={(e) => {
                                      if (!hasFilledValue(e.target.value))
                                        return;
                                      handleRowFieldChange(
                                        entry.sectionIndex,
                                        entry.rowIndex,
                                        "newCost",
                                        toNumber(e.target.value).toFixed(2),
                                      );
                                    }}
                                    InputProps={{
                                      startAdornment: null,
                                    }}
                                    sx={{
                                      ...itemInputSx,
                                      "& .MuiInputBase-input": {
                                        ...itemInputSx["& .MuiInputBase-input"],
                                        textAlign: "center",
                                      },
                                    }}
                                  />
                                </TableCell>
                                <TableCell>
                                  {(() => {
                                    const unitPriceLocked = isJobOrderFromServiceList(
                                      entry.sectionIndex,
                                      entry.row || {},
                                    );
                                    return (
                                  <TextField
                                    size="small"
                                    variant="filled"
                                    type="number"
                                    disabled={rowReadOnly}
                                    inputProps={{
                                      step: "0.01",
                                      readOnly: unitPriceLocked || rowReadOnly,
                                    }}
                                    fullWidth
                                    value={
                                      hasFilledValue(
                                        entry.row?.unitPrice ?? entry.row?.unit_price,
                                      )
                                        ? toNumber(
                                            entry.row?.unitPrice ?? entry.row?.unit_price,
                                          ).toFixed(2)
                                        : ""
                                    }
                                    onChange={(e) => {
                                      if (unitPriceLocked) return;
                                      if (rowReadOnly) return;
                                      handleRowFieldChange(
                                        entry.sectionIndex,
                                        entry.rowIndex,
                                        "unitPrice",
                                        e.target.value,
                                      );
                                    }}
                                    onBlur={(e) => {
                                      if (unitPriceLocked) return;
                                      if (rowReadOnly) return;
                                      if (!hasFilledValue(e.target.value)) return;
                                      handleRowFieldChange(
                                        entry.sectionIndex,
                                        entry.rowIndex,
                                        "unitPrice",
                                        toNumber(e.target.value).toFixed(2),
                                      );
                                    }}
                                    InputProps={{
                                      startAdornment: null,
                                    }}
                                    sx={{
                                      ...itemInputSx,
                                      "& .MuiInputBase-input": {
                                        ...(unitPriceLocked
                                          ? {
                                              color: "#a9a9a9",
                                            }
                                          : {}),
                                        textAlign: "center",
                                      },
                                      ...(unitPriceLocked
                                        ? {}
                                        : {}),
                                    }}
                                  />
                                    );
                                  })()}
                                </TableCell>
                                <TableCell>
                                  <TextField
                                    size="small"
                                    variant="filled"
                                    type="number"
                                    disabled={rowReadOnly}
                                    inputProps={{ step: "1", min: "0" }}
                                    fullWidth
                                    value={
                                      hasFilledValue(entry.row?.quantity)
                                        ? entry.row.quantity
                                        : (entry.row?.qty ?? "")
                                    }
                                    onChange={(e) =>
                                      handleRowPatch(
                                        entry.sectionIndex,
                                        entry.rowIndex,
                                        {
                                          quantity: e.target.value,
                                          qty: undefined,
                                        },
                                      )
                                    }
                                    sx={{
                                      ...itemInputSx,
                                      "& .MuiInputBase-input": {
                                        ...itemInputSx["& .MuiInputBase-input"],
                                        textAlign: "center",
                                      },
                                    }}
                                  />
                                </TableCell>
                                <TableCell>
                                  <Tooltip title={entry.row?.unit ?? ""} arrow>
                                    <TextField
                                      size="small"
                                      variant="filled"
                                      disabled={rowReadOnly}
                                      fullWidth
                                      placeholder="Please state"
                                      value={entry.row?.unit ?? ""}
                                      onChange={(e) =>
                                        handleRowFieldChange(
                                          entry.sectionIndex,
                                          entry.rowIndex,
                                          "unit",
                                          e.target.value,
                                        )
                                      }
                                      sx={{
                                        ...itemInputSx,
                                        "& .MuiInputBase-input": {
                                          ...itemInputSx["& .MuiInputBase-input"],
                                          textAlign: "center",
                                          overflow: "hidden",
                                          textOverflow: "ellipsis",
                                          whiteSpace: "nowrap",
                                        },
                                      }}
                                    />
                                  </Tooltip>
                                </TableCell>
                                <TableCell>
                                  <TextField
                                    size="small"
                                    variant="filled"
                                    type="number"
                                    disabled={rowReadOnly || rowIsTbc || rowIsCancelled}
                                    inputProps={{ step: "0.01" }}
                                    fullWidth
                                    value={amountDisplay === "-"
                                      ? ""
                                      : amountDisplay}
                                    onChange={(e) =>
                                      handleAmountDraftChange(
                                        entry.sectionIndex,
                                        entry.rowIndex,
                                        e.target.value,
                                      )
                                    }
                                    onBlur={() =>
                                      handleAmountCommit(
                                        entry.sectionIndex,
                                        entry.rowIndex,
                                      )
                                    }
                                    InputProps={{
                                      startAdornment: null,
                                    }}
                                    sx={{
                                      ...itemInputSx,
                                      "& .MuiInputBase-input": {
                                        ...itemInputSx["& .MuiInputBase-input"],
                                        textAlign: "center",
                                      },
                                    }}
                                  />
                                </TableCell>
                                <TableCell align="right">
                                  {(() => {
                                    const marginText = formatMarginByRule(
                                      entry.row || {},
                                    );
                                    if (marginText === "-") return "-";
                                    const marginValue = resolveMarginPercent(
                                      entry.row || {},
                                    );
                                    const rowHasNewCost = hasNewCostValue(
                                      entry.row || {},
                                    );
                                    if (!rowHasNewCost && !rowReadOnly && !rowIsTbc && !rowIsCancelled) {
                                      return (
                                        <TextField
                                          size="small"
                                          variant="filled"
                                          type="number"
                                          inputProps={{ step: "0.01" }}
                                          fullWidth
                                          value={
                                            hasFilledValue(entry.row?.margin)
                                              ? entry.row.margin
                                              : "30"
                                          }
                                          onChange={(e) =>
                                            handleMarginChange(
                                              entry.sectionIndex,
                                              entry.rowIndex,
                                              e.target.value,
                                            )
                                          }
                                          InputProps={{
                                            endAdornment: (
                                              <InputAdornment position="end">
                                                %
                                              </InputAdornment>
                                            ),
                                          }}
                                          sx={{
                                            ...itemInputSx,
                                            "& .MuiInputBase-input": {
                                              ...itemInputSx["& .MuiInputBase-input"],
                                              textAlign: "right",
                                              color:
                                                marginValue >= 0
                                                  ? "#3ddc84"
                                                  : "#ff4d4f",
                                            },
                                            "& .MuiInputAdornment-root": {
                                              color:
                                                marginValue >= 0
                                                  ? "#3ddc84"
                                                  : "#ff4d4f",
                                            },
                                          }}
                                        />
                                      );
                                    }
                                    return (
                                      <span
                                        onClick={() =>
                                          window.alert(
                                            "Margin is locked when New Cost is filled. Clear New Cost to edit margin.",
                                          )
                                        }
                                        style={{
                                          color:
                                            marginValue >= 0
                                              ? "#3ddc84"
                                              : "#ff4d4f",
                                          cursor: "pointer",
                                        }}
                                      >
                                        {rowIsTbc || rowIsCancelled ? "-" : marginText}
                                      </span>
                                    );
                                  })()}
                                </TableCell>
                                <TableCell align="right">
                                  <Tooltip
                                    title={
                                      descriptionOpen
                                        ? "Edit item description"
                                        : "Add item description"
                                    }
                                    arrow
                                  >
                                    <IconButton
                                      size="small"
                                      disabled={rowReadOnly}
                                      onClick={() =>
                                        toggleDescriptionEditor(
                                          entry.sectionIndex,
                                          entry.rowIndex,
                                        )
                                      }
                                      sx={{
                                        color: itemDescription
                                          ? "#9f2f2f"
                                          : "inherit",
                                      }}
                                    >
                                      <NotesOutlinedIcon sx={{ fontSize: 18 }} />
                                    </IconButton>
                                  </Tooltip>
                                  <IconButton
                                    size="small"
                                    onClick={() =>
                                      handleDuplicateItem(
                                        entry.sectionIndex,
                                        entry.rowIndex,
                                      )
                                    }
                                  >
                                    <ContentCopyOutlinedIcon sx={{ fontSize: 18 }} />
                                  </IconButton>
                                  <IconButton
                                    size="small"
                                    onClick={() =>
                                      handleDeleteItem(
                                        entry.sectionIndex,
                                        entry.rowIndex,
                                      )
                                    }
                                  >
                                    <DeleteOutlineIcon sx={{ fontSize: 21 }} />
                                  </IconButton>
                                  <IconButton
                                    size="small"
                                    onClick={(event) => {
                                      event.stopPropagation();
                                      handleOpenRowOptions(
                                        event,
                                        entry.sectionIndex,
                                        entry.rowIndex,
                                      );
                                    }}
                                  >
                                    <MoreVertIcon sx={{ fontSize: 21 }} />
                                  </IconButton>
                                </TableCell>
                              </TableRow>
                                );
                              })()}
                            </Fragment>
                          ),
                        )}
                        <TableRow>
                          <TableCell
                            colSpan={9}
                            align="center"
                            sx={{ borderBottom: "none", py: 1 }}
                          >
                            <IconButton onClick={handleOpenAddSection}>
                              <AddIcon />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                </div>
                <MuiMenu
                  anchorEl={rowOptionsAnchorEl}
                  open={Boolean(rowOptionsAnchorEl)}
                  onClose={handleCloseRowOptions}
                >
                  <MenuItem>
                    <Typography
                      sx={{
                        flex: 1,
                        color: getRowOptionValue("ls") ? "#9f2f2f" : "inherit",
                        fontWeight: getRowOptionValue("ls") ? 700 : 400,
                      }}
                    >
                      LS
                    </Typography>
                    <Switch
                      size="small"
                      checked={getRowOptionValue("ls")}
                      onClick={(event) => event.stopPropagation()}
                      onChange={() => handleToggleRowOption("ls")}
                    />
                  </MenuItem>
                  <MenuItem>
                    <Typography
                      sx={{
                        flex: 1,
                        color: getRowOptionValue("tbc") ? "#49b0ff" : "inherit",
                        fontWeight: getRowOptionValue("tbc") ? 700 : 400,
                      }}
                    >
                      TBC
                    </Typography>
                    <Switch
                      size="small"
                      checked={getRowOptionValue("tbc")}
                      onClick={(event) => event.stopPropagation()}
                      onChange={() => handleToggleRowOption("tbc")}
                    />
                  </MenuItem>
                  <MenuItem>
                    <Typography
                      sx={{
                        flex: 1,
                        color: getRowOptionValue("cancel") ? "#ff8a8a" : "inherit",
                        fontWeight: getRowOptionValue("cancel") ? 700 : 400,
                      }}
                    >
                      Cancel
                    </Typography>
                    <Switch
                      size="small"
                      checked={getRowOptionValue("cancel")}
                      onClick={(event) => event.stopPropagation()}
                      onChange={() => handleToggleRowOption("cancel")}
                    />
                  </MenuItem>
                  <MenuItem>
                    <Typography
                      sx={{
                        flex: 1,
                        color: getRowOptionValue("highlight")
                          ? "#9f2f2f"
                          : "inherit",
                        fontWeight: getRowOptionValue("highlight") ? 700 : 400,
                      }}
                    >
                      HL
                    </Typography>
                    <Switch
                      size="small"
                      checked={getRowOptionValue("highlight")}
                      onClick={(event) => event.stopPropagation()}
                      onChange={() => handleToggleRowOption("highlight")}
                    />
                  </MenuItem>
                  {getRowOptionValue("highlight") ? (
                    <MenuItem
                      onClick={(event) => event.stopPropagation()}
                      sx={{ gap: 0.75, justifyContent: "center" }}
                    >
                      {ROW_HIGHLIGHT_COLORS.map((color) => {
                        const selectedRow =
                          sections?.[rowOptionsTarget.sectionIndex]?.rows?.[
                            rowOptionsTarget.rowIndex
                          ] || {};
                        const selected = getRowHighlightColor(selectedRow) === color;
                        return (
                          <IconButton
                            key={color}
                            size="small"
                            aria-label={`Select highlight ${color}`}
                            onClick={() => handleRowHighlightColorChange(color)}
                            sx={{
                              width: 25,
                              height: 25,
                              backgroundColor: color,
                              border: selected
                                ? "2px solid #ffffff"
                                : "1px solid rgba(255,255,255,0.35)",
                              boxShadow: selected
                                ? "0 0 0 1px #1976d2"
                                : "none",
                              "&:hover": { backgroundColor: color },
                            }}
                          />
                        );
                      })}
                    </MenuItem>
                  ) : null}
                  <MenuItem>
                    <Typography
                      sx={{
                        flex: 1,
                        color: getRowOptionValue("hide") ? "#ff6b6b" : "inherit",
                        fontWeight: getRowOptionValue("hide") ? 700 : 400,
                      }}
                    >
                      Hide
                    </Typography>
                    <Switch
                      size="small"
                      checked={getRowOptionValue("hide")}
                      onClick={(event) => event.stopPropagation()}
                      onChange={() => handleToggleRowOption("hide")}
                    />
                  </MenuItem>
                </MuiMenu>

                <div
                  style={{
                    borderTop: "1px solid #2f2f2f",
                    padding: 16,
                    display: "flex",
                    justifyContent: "flex-end",
                    gap: 20,
                    alignItems: "flex-end",
                  }}
                >
                  <div style={{ textAlign: "right" }}>
                    <Typography variant="body2">Subtotal:</Typography>
                    <Typography variant="h7">{formatRm(subtotalAmount)}</Typography>
                  </div>
                  <div style={{ minWidth: 160 }}>
                    <TextField
                      size="small"
                      variant="outlined"
                      type="number"
                      label="Discount"
                      inputProps={{ step: "0.01", min: "0", max: "100" }}
                      value={discountPercent}
                      onChange={(e) => handleDiscountChange(e.target.value)}
                      InputProps={{
                        endAdornment: (
                          <InputAdornment position="end">%</InputAdornment>
                        ),
                      }}
                    />
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <Typography variant="body2">Total Cost:</Typography>
                    <Typography variant="h5">
                      {formatRm(totalAmount)}
                    </Typography>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <Dialog
        open={addSectionOpen}
        onClose={handleCloseAddSection}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Add Section</DialogTitle>
        <DialogContent>
          <FormControl fullWidth margin="normal" size="small">
            <InputLabel id="service-type-label">Service Type</InputLabel>
            <Select
              labelId="service-type-label"
              value={selectedServiceTypeKey}
              label="Service Type"
              onChange={(e) => setSelectedServiceTypeKey(e.target.value)}
            >
              <MenuItem value={ADD_NEW_VALUE}>Add New</MenuItem>
              {selectableServiceTypeOptions.map((option) => (
                <MenuItem key={option.key} value={option.key}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={handleCloseAddSection}
            sx={{ textTransform: "none" }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleConfirmAddSection}
            disabled={!selectedServiceTypeKey}
            sx={{ textTransform: "none" }}
          >
            Add
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={addServiceListOpen}
        onClose={handleCloseAddServiceList}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Add Service Item</DialogTitle>
        <DialogContent>
          <FormControl fullWidth margin="normal" size="small">
            <InputLabel id="service-list-label">Service List</InputLabel>
            <Select
              labelId="service-list-label"
              value={selectedServiceListKey}
              label="Service List"
              onChange={(e) => setSelectedServiceListKey(e.target.value)}
            >
              <MenuItem value={ADD_NEW_VALUE}>Add New</MenuItem>
              {serviceListOptions.map((option) => (
                <MenuItem key={option.key} value={option.key}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={handleCloseAddServiceList}
            sx={{ textTransform: "none" }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleConfirmAddServiceList}
            disabled={!selectedServiceListKey}
            sx={{ textTransform: "none" }}
          >
            Add
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}

export default ProjectItemsEditor;

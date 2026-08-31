import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Divider,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  InputLabel,
  IconButton,
  MenuItem,
  Menu,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import { useTheme } from "@mui/material/styles";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import RequestQuoteIcon from "@mui/icons-material/RequestQuote";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import NoteAddOutlinedIcon from "@mui/icons-material/NoteAddOutlined";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import LayersOutlinedIcon from "@mui/icons-material/LayersOutlined";
import Header from "../component/header";
import AppMenu from "../component/menu";
import EmptyState from "../component/emptyState";
import { createProject, fetchProjects, updateProject } from "../api/projectApi";
import { fetchContracts } from "../api/contractApi";
import { fetchContractLists } from "../api/contractListsApi";
import { fetchPaymentTerms } from "../api/paymentTermsApi";
import { fetchOrganizations } from "../api/companyApi";
import { createPaymentProof, fetchPaymentProofs } from "../api/paymentProofApi";
import {
  createDocumentUpload,
  fetchDocumentUploadById,
  fetchDocumentUploads,
} from "../api/documentUploadApi";
import { createAlert } from "../api/alertApi";
import { fetchUsers } from "../api/userApi";
import { createProjectLog, fetchProjectLogs } from "../api/projectLogsApi";
import { fetchCustomerById, updateCustomer } from "../api/customerApi";
import { fetchTheContracts } from "../api/theContractApi";

const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "app_token";
const STATUS_FLOW = [
  "Created",
  "Submited",
  "Approved",
  "Started",
  "Complete",
  "End",
];

function normalizeProjectStatus(value) {
  const raw = String(value || "")
    .trim()
    .toLowerCase();
  if (raw === "created" || raw === "pending") return "Created";
  if (raw === "submitted" || raw === "submited") return "Submited";
  if (raw === "approved") return "Approved";
  if (raw === "started") return "Started";
  if (raw === "complete" || raw === "completed") return "Complete";
  if (raw === "end" || raw === "ended") return "End";
  return "Created";
}

function Metric({ label, value }) {
  return (
    <div style={{ textAlign: "right", minWidth: 110 }}>
      <Typography variant="caption" sx={{ opacity: 0.75 }}>
        {label}
      </Typography>
      <Typography variant="h6" sx={{ lineHeight: 1.1 }}>
        {value}
      </Typography>
    </div>
  );
}

function buildNewProjectId(userName, existingIds = []) {
  const parts = String(userName || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const firstLetter = (parts[0]?.[0] || "A").toUpperCase();
  const agentCode =
    parts.length > 1
      ? parts
          .slice(0, 2)
          .map((part) => (part[0] || "").toUpperCase())
          .join("")
      : `${firstLetter}${firstLetter}`;
  const now = new Date();
  const dateCode = `${String(now.getFullYear()).slice(-2)}${String(
    now.getMonth() + 1,
  ).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const usedIds = new Set(existingIds.map((id) => String(id)));

  for (let attempt = 0; attempt < 100; attempt += 1) {
    const random = String(Math.floor(1000 + Math.random() * 9000));
    const candidate = `${agentCode}-${dateCode}${random}-V1`;
    if (!usedIds.has(candidate)) return candidate;
  }

  throw new Error("Unable to generate a unique project ID");
}

function FlipDots({ flipped, onChange }) {
  return (
    <div
      role="group"
      aria-label="Project card side"
      style={{ display: "flex", justifyContent: "center", gap: 2 }}
    >
      {[false, true].map((side, index) => {
        const isActive = flipped === side;
        return (
          <button
            key={String(side)}
            type="button"
            aria-label={index === 0 ? "Show project details" : "Show description"}
            aria-pressed={isActive}
            onClick={() => onChange(side)}
            style={{
              width: 12,
              height: 12,
              padding: 0,
              border: 0,
              background: "transparent",
              display: "grid",
              placeItems: "center",
              cursor: "pointer",
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                backgroundColor: isActive ? "#9f2f2f" : "#666",
                boxShadow: isActive ? "0 0 0 1px rgba(159, 47, 47, 0.25)" : "none",
                transition: "background-color 0.2s ease, box-shadow 0.2s ease",
              }}
            />
          </button>
        );
      })}
    </div>
  );
}

function toNumber(value) {
  if (value === undefined || value === null || value === "") return 0;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

function toBoolean(value) {
  return value === true || String(value).toLowerCase() === "true";
}

function isTbcRow(row) {
  return toBoolean(row?.tbc ?? row?.TBC);
}

function isCancelledRow(row) {
  return toBoolean(row?.cancel ?? row?.Cancel ?? row?.cancelled ?? row?.Cancelled);
}

function isHiddenRow(row) {
  return toBoolean(row?.hide ?? row?.Hide);
}

function formatRm(value) {
  return `RM ${toNumber(value).toLocaleString("en-MY", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDateTime(value) {
  if (!value) return "~no info";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  const datePart = parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const timePart = parsed.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${datePart}, ${timePart}`;
}

function formatLogTimestamp(value) {
  if (!value) return "";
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

function renderLogMessage(message, { userColor } = {}) {
  const text = String(message || "");
  const statusMatch = text.match(/^(.+?) has change the status to (.+)$/i);
  if (statusMatch) {
    const userText = statusMatch[1];
    const statusText = statusMatch[2];
    return (
      <>
        <span style={{ fontWeight: 700, color: userColor }}>{userText}</span>
        {" has change the status to "}
        <span style={{ fontWeight: 700 }}>{statusText}</span>
      </>
    );
  }

  const createMatch = text.match(
    /^(.+?) has created a project for (.+?)(\.\s*\(.+\))?$/,
  );
  if (createMatch) {
    const userText = createMatch[1];
    const customerText = createMatch[2];
    const suffix = createMatch[3] || "";
    return (
      <>
        <span style={{ fontWeight: 700, color: userColor }}>{userText}</span>
        {" has created a project for "}
        <span style={{ fontWeight: 700 }}>{customerText}</span>
        {suffix}
      </>
    );
  }

  const validityMatch = text.match(/^(.+?) has (suspended|unsuspended) (.+)\.$/i);
  if (validityMatch) {
    const userText = validityMatch[1];
    const actionText = validityMatch[2];
    const projectText = validityMatch[3];
    return (
      <>
        <span style={{ fontWeight: 700, color: userColor }}>{userText}</span>
        {` has ${actionText} `}
        <span style={{ fontWeight: 700 }}>{projectText}</span>
        {"."}
      </>
    );
  }

  const receiptMatch = text.match(
    /^(.+?) has uploaded receipt for (.+?) with MYR (.+?)(\..*?)?(?:\s*Please refer payment trail for more info\.)?$/i,
  );
  if (receiptMatch) {
    const userText = receiptMatch[1];
    const termText = receiptMatch[2];
    const amountText = `${receiptMatch[3]}${receiptMatch[4] || ""}`;
    const hasInfo = text.toLowerCase().includes("please refer payment trail for more info.");
    return (
      <>
        <span style={{ fontWeight: 700, color: userColor }}>{userText}</span>
        {" has uploaded receipt for "}
        <span style={{ fontWeight: 700 }}>{termText} with MYR {amountText}</span>
        {hasInfo ? (
          <>
            <br />
            {"Please refer payment trail for more info."}
          </>
        ) : null}
      </>
    );
  }

  const reassignMatch = text.match(/^(.+?) has reassigned (.+?) to (.+)\.$/i);
  if (reassignMatch) {
    const userText = reassignMatch[1];
    const projectText = reassignMatch[2];
    const agentText = reassignMatch[3];
    return (
      <>
        <span style={{ fontWeight: 700, color: userColor }}>{userText}</span>
        {" has reassigned "}
        <span style={{ fontWeight: 700 }}>{projectText}</span>
        {" to "}
        <span style={{ fontWeight: 700, color: userColor }}>{agentText}</span>
        {"."}
      </>
    );
  }

  return text;
}

function formatOrgAddress(address) {
  if (!address) return "";
  const lines = address?.address && typeof address.address === "object"
    ? Object.keys(address.address)
        .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
        .map((key) => address.address[key])
    : [];
  const parts = [
    address.unit,
    ...lines,
    address.city,
    address.state,
    address.postcode,
  ].filter(
    (part) =>
      part !== undefined && part !== null && String(part).trim() !== "",
  );
  return parts.join(", ");
}

function resolveDocLogoUrl(org, baseUrl) {
  const rawDocLogoUrl =
    org?.doc_logo?.url ||
    org?.doc_logo?.[0]?.url ||
    org?.doc_logo?.data?.url ||
    org?.doc_logo?.data?.attributes?.url ||
    org?.doc_logo?.data?.[0]?.url ||
    org?.doc_logo?.data?.[0]?.attributes?.url ||
    "";
  if (!rawDocLogoUrl) return "";
  return /^https?:\/\//i.test(rawDocLogoUrl)
    ? rawDocLogoUrl
    : `${baseUrl}${rawDocLogoUrl}`;
}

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

function resolveDocumentUrl(record, baseUrl) {
  const attrs = record?.attributes || record || {};
  const deepFindUrl = (value) => {
    if (!value) return "";
    if (typeof value === "string") {
      if (/^https?:\/\//i.test(value) || value.startsWith("/uploads/")) return value;
      return "";
    }
    if (Array.isArray(value)) {
      for (const item of value) {
        const found = deepFindUrl(item);
        if (found) return found;
      }
      return "";
    }
    if (typeof value === "object") {
      if (typeof value.url === "string") {
        const found = deepFindUrl(value.url);
        if (found) return found;
      }
      for (const child of Object.values(value)) {
        const found = deepFindUrl(child);
        if (found) return found;
      }
    }
    return "";
  };
  const rawUrl =
    attrs?.files?.url ||
    attrs?.files?.data?.attributes?.url ||
    attrs?.files?.data?.url ||
    attrs?.files?.[0]?.url ||
    attrs?.files?.data?.[0]?.attributes?.url ||
    attrs?.files?.data?.[0]?.url ||
    deepFindUrl(attrs?.files) ||
    "";
  if (!rawUrl) return "";
  return /^https?:\/\//i.test(rawUrl) ? rawUrl : `${baseUrl}${rawUrl}`;
}

function extractDocumentMime(record) {
  const attrs = record?.attributes || record || {};
  const deepFindMime = (value) => {
    if (!value) return "";
    if (typeof value === "string") {
      return value.includes("/") ? value : "";
    }
    if (Array.isArray(value)) {
      for (const item of value) {
        const found = deepFindMime(item);
        if (found) return found;
      }
      return "";
    }
    if (typeof value === "object") {
      if (typeof value.mime === "string") return value.mime;
      for (const child of Object.values(value)) {
        const found = deepFindMime(child);
        if (found) return found;
      }
    }
    return "";
  };
  return (
    attrs?.files?.mime ||
    attrs?.files?.data?.attributes?.mime ||
    attrs?.files?.data?.mime ||
    attrs?.files?.[0]?.mime ||
    attrs?.files?.data?.[0]?.attributes?.mime ||
    attrs?.files?.data?.[0]?.mime ||
    deepFindMime(attrs?.files) ||
    ""
  );
}

function isDocumentLinkedToProject({
  row,
  projectDocumentId,
  projectNumericId,
  projectIdText,
}) {
  const attrs = row?.attributes || row || {};
  const projectField = attrs?.project;
  const linkedDocIdCandidates = new Set();
  const linkedNumericIdCandidates = new Set();
  const linkedProjectIdTextCandidates = new Set();

  const addCandidate = (value) => {
    if (value === undefined || value === null) return;
    const raw = String(value).trim();
    if (!raw) return;
    linkedProjectIdTextCandidates.add(raw);
    if (/^\d+$/.test(raw)) {
      linkedNumericIdCandidates.add(raw);
    } else {
      linkedDocIdCandidates.add(raw);
    }
  };

  const walkProjectField = (value) => {
    if (value === undefined || value === null) return;
    if (typeof value === "string" || typeof value === "number") {
      addCandidate(value);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach(walkProjectField);
      return;
    }
    if (typeof value === "object") {
      addCandidate(value.documentId);
      addCandidate(value.id);
      addCandidate(value.projectID);
      addCandidate(value.projectId);
      Object.values(value).forEach(walkProjectField);
    }
  };

  walkProjectField(projectField);

  const docName = String(attrs?.documentName || "").trim().toLowerCase();
  const currentProjectIdText = String(projectIdText || "").trim().toLowerCase();
  const byDocId =
    projectDocumentId &&
    linkedDocIdCandidates.has(String(projectDocumentId).trim());
  const byNumericId =
    projectNumericId &&
    linkedNumericIdCandidates.has(String(projectNumericId).trim());
  const byProjectText =
    currentProjectIdText &&
    Array.from(linkedProjectIdTextCandidates).some(
      (value) => String(value).trim().toLowerCase() === currentProjectIdText,
    );
  const byNameContainsProjectText =
    currentProjectIdText && docName && docName.includes(currentProjectIdText);

  return Boolean(byDocId || byNumericId || byProjectText || byNameContainsProjectText);
}

function ProjectDetails() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const theme = useTheme();
  const logOwnerColor = theme.palette.primary.main;
  const logUserColor = theme.palette.primary.light || theme.palette.primary.main;
  const ownerColorPalette = [
    "#9f2f2f",
    "#f7b32b",
    "#f9d65c",
    "#e5b700",
    "#ffd36a",
  ];
  const resolveOwnerColor = (name) => {
    const normalized = String(name || "").trim().toLowerCase();
    if (!normalized || normalized === "system update") return "inherit";
    let hash = 0;
    for (let i = 0; i < normalized.length; i += 1) {
      hash = (hash * 31 + normalized.charCodeAt(i)) % 100000;
    }
    const index = hash % ownerColorPalette.length;
    return ownerColorPalette[index];
  };
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [project, setProject] = useState(null);
  const [projectDescription, setProjectDescription] = useState("");
  const [descriptionSaving, setDescriptionSaving] = useState(false);
  const [descriptionError, setDescriptionError] = useState("");
  const [descriptionFlipped, setDescriptionFlipped] = useState(false);
  const [activeItemTab, setActiveItemTab] = useState(0);
  const [contractOpen, setContractOpen] = useState(false);
  const [contractLists, setContractLists] = useState([]);
  const [contractLoading, setContractLoading] = useState(false);
  const [selectedContractListId, setSelectedContractListId] = useState("");
  const [selectedContractListName, setSelectedContractListName] = useState("");
  const [selectedContractContent, setSelectedContractContent] = useState([]);
  const [contractError, setContractError] = useState("");
  const [marginOpen, setMarginOpen] = useState(false);
  const [marginActualCosts, setMarginActualCosts] = useState({});
  const [marginSaving, setMarginSaving] = useState(false);
  const [downloadAnchorEl, setDownloadAnchorEl] = useState(null);
  const [createAnchorEl, setCreateAnchorEl] = useState(null);
  const [uploadAnchorEl, setUploadAnchorEl] = useState(null);
  const [paymentUploadOpen, setPaymentUploadOpen] = useState(false);
  const [paymentUploadTerm, setPaymentUploadTerm] = useState("");
  const [paymentUploadAmount, setPaymentUploadAmount] = useState("");
  const [paymentUploadComment, setPaymentUploadComment] = useState("");
  const [paymentUploadReceipt, setPaymentUploadReceipt] = useState(null);
  const [paymentUploadSaving, setPaymentUploadSaving] = useState(false);
  const [paymentUploadError, setPaymentUploadError] = useState("");
  const [documentUploadOpen, setDocumentUploadOpen] = useState(false);
  const [documentUploadFile, setDocumentUploadFile] = useState(null);
  const [documentUploadComment, setDocumentUploadComment] = useState("");
  const [documentUploadSaving, setDocumentUploadSaving] = useState(false);
  const [documentUploadError, setDocumentUploadError] = useState("");
  const [projectLogs, setProjectLogs] = useState([]);
  const [projectLogMessage, setProjectLogMessage] = useState("");
  const [projectLogLoading, setProjectLogLoading] = useState(false);
  const [projectLogError, setProjectLogError] = useState("");
  const [paymentTermOpen, setPaymentTermOpen] = useState(false);
  const [paymentTermRows, setPaymentTermRows] = useState([]);
  const [paymentTermDefaults, setPaymentTermDefaults] = useState([
    { term: "Default", percentage: null, isDefault: true },
  ]);
  const [paymentTermOptions, setPaymentTermOptions] = useState([]);
  const [paymentTermAddOpen, setPaymentTermAddOpen] = useState(false);
  const [paymentTermAddValue, setPaymentTermAddValue] = useState("");
  const [paymentTermSaving, setPaymentTermSaving] = useState(false);
  const [paymentTermLoading, setPaymentTermLoading] = useState(false);
  const [paymentTermError, setPaymentTermError] = useState("");
  const [projectVersionOptions, setProjectVersionOptions] = useState([]);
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
  const canApprove = normalizedRole === "admin" || normalizedRole === "webmin";
  const currentAgentIdentifier = sessionUser?.documentId || sessionUser?.id || "";

  const splitProjectVersion = (value) => {
    const raw = String(value || "").trim();
    const match = raw.match(/^(.*)-V(\d+)$/i);
    if (!match) return { base: raw, version: null };
    return { base: match[1], version: Number(match[2]) };
  };

  const headingId = useMemo(() => projectId || "Pending", [projectId]);
  const customerName = useMemo(() => {
    const attrs = project?.attributes || project || {};
    return (
      attrs?.customer_crm?.name ||
      attrs?.customer_crm?.data?.attributes?.name ||
      attrs?.customer_crm?.data?.name ||
      "Customer Name"
    );
  }, [project]);
  const customerData = useMemo(() => {
    const attrs = project?.attributes || project || {};
    return (
      attrs?.customer_crm?.data?.attributes ||
      attrs?.customer_crm?.data ||
      attrs?.customer_crm ||
      {}
    );
  }, [project]);
  const organizationName = useMemo(
    () => customerData?.company || "~no info",
    [customerData],
  );
  const contactName = useMemo(
    () =>
      customerData?.name ||
      customerName ||
      customerData?.email ||
      (customerData?.phone ? `+60${customerData.phone}` : "Pending"),
    [customerData, customerName],
  );
  const customerEmail = useMemo(
    () => customerData?.email || "~no info",
    [customerData],
  );
  const customerPhone = useMemo(
    () => (customerData?.phone ? `+60${customerData.phone}` : "~no info"),
    [customerData],
  );
  const customerNric = useMemo(
    () => customerData?.nric || customerData?.NRIC || "",
    [customerData],
  );
  const addressText = useMemo(() => {
    const address = customerData?.address;
    if (!address || typeof address !== "object") return "Pending";
    const lines =
      address?.address && typeof address.address === "object"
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
    ].filter(
      (part) =>
        part !== undefined && part !== null && String(part).trim() !== "",
    );
    return parts.length ? parts.join(", ") : "Pending";
  }, [customerData]);
  const agentName = useMemo(() => {
    const attrs = project?.attributes || project || {};
    const agent =
      attrs?.users_permissions_user?.data?.attributes ||
      attrs?.users_permissions_user?.data ||
      attrs?.users_permissions_user ||
      {};
    return agent?.name || agent?.username || "~no info";
  }, [project]);
  const dateCreatedText = useMemo(() => {
    const attrs = project?.attributes || project || {};
    const raw = attrs?.dateCreated || project?.dateCreated || null;
    return formatDateTime(raw);
  }, [project]);
  const dateStartedText = useMemo(() => {
    const attrs = project?.attributes || project || {};
    const raw = attrs?.dateStarted || project?.dateStarted || null;
    return formatDateTime(raw);
  }, [project]);
  const currentStatus = useMemo(() => {
    const attrs = project?.attributes || project || {};
    return normalizeProjectStatus(
      attrs?.projectStatus || project?.projectStatus,
    );
  }, [project]);
  const currentStatusIndex = useMemo(
    () => STATUS_FLOW.indexOf(currentStatus),
    [currentStatus],
  );
  const projectIdentifier = useMemo(() => {
    const attrs = project?.attributes || project || {};
    return (
      project?.documentId ||
      attrs?.documentId ||
      project?.id ||
      attrs?.id ||
      null
    );
  }, [project]);
  const projectNumericId = useMemo(() => {
    const attrs = project?.attributes || project || {};
    return project?.id || attrs?.id || null;
  }, [project]);
  const projectDocumentId = useMemo(() => {
    const attrs = project?.attributes || project || {};
    return project?.documentId || attrs?.documentId || null;
  }, [project]);
  const projectValidity = useMemo(() => {
    const attrs = project?.attributes || project || {};
    return String(
      attrs?.projectValidity || project?.projectValidity || "Active",
    );
  }, [project]);
  const isArchived = useMemo(
    () => projectValidity.toLowerCase() === "archived",
    [projectValidity],
  );
  const isSuspended = useMemo(
    () => projectValidity.toLowerCase() === "suspended",
    [projectValidity],
  );
  const metrics = useMemo(() => {
    const attrs = project?.attributes || project || {};
    const discount = toNumber(attrs?.discount || project?.discount);
    const quoteSubtotal = toNumber(
      attrs?.quoteSubtotal || project?.quoteSubtotal,
    );
    const targetCost = toNumber(attrs?.targetCost || project?.targetCost);
    const rawActualCost = attrs?.actualCost ?? project?.actualCost;
    const actualCost = toNumber(rawActualCost);
    const hasActualCost =
      rawActualCost !== null &&
      rawActualCost !== undefined &&
      rawActualCost !== "" &&
      actualCost > 0;
    const costBase = hasActualCost ? actualCost : targetCost;
    const discountedSubtotal = Math.max(
      quoteSubtotal - quoteSubtotal * (discount / 100),
      0,
    );
    const marginPercent =
      discountedSubtotal > 0
        ? ((discountedSubtotal - costBase) / discountedSubtotal) * 100
        : 0;

    return {
      discountText: `${discount.toFixed(2)}%`,
      quoteSubtotalText: formatRm(quoteSubtotal),
      targetCostText: formatRm(targetCost),
      actualCostText: formatRm(actualCost),
      marginText: `${marginPercent.toFixed(2)}%`,
    };
  }, [project]);
  const paymentTermData = useMemo(() => {
    const attrs = project?.attributes || project || {};
    return attrs?.paymentTerm ?? project?.paymentTerm ?? [];
  }, [project]);
  const paymentUploadOptions = useMemo(() => {
    const terms = Array.isArray(paymentTermData) ? paymentTermData : [];
    return terms
      .filter((term) => !term?.isDefault)
      .map((term, index) => ({
        id: String(index),
        name: `Payment ${index + 1}${
          term?.percentage !== null &&
          term?.percentage !== undefined &&
          term?.percentage !== ""
            ? ` - ${term.percentage}%`
            : ""
        }`,
        percentage: term?.percentage ?? "",
      }));
  }, [paymentTermData]);
  const projectItemSections = useMemo(() => {
    const attrs = project?.attributes || project || {};
    const raw = attrs?.projectItem ?? project?.projectItem;
    if (!raw) return [];

    if (Array.isArray(raw)) {
      if (!raw.length) return [];
      const first = raw[0] || {};
      if (
        typeof first === "object" &&
        (Array.isArray(first.items) ||
          first.label ||
          first.name ||
          first.tab ||
          first.title)
      ) {
        return raw.map((section, index) => ({
          label:
            section?.label ||
            section?.name ||
            section?.tab ||
            section?.title ||
            `Section ${index + 1}`,
          rows: Array.isArray(section?.items)
            ? section.items
            : Array.isArray(section?.rows)
              ? section.rows
              : [],
        }));
      }
      return [{ label: "Items", rows: raw }];
    }

    if (typeof raw === "object") {
      if (Array.isArray(raw.sections)) {
        return raw.sections.map((section, index) => ({
          label:
            section?.label ||
            section?.name ||
            section?.tab ||
            section?.title ||
            `Section ${index + 1}`,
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
          label: key,
          rows: raw[key],
        }));
      }
    }
    return [];
  }, [project]);
  const projectMarginData = useMemo(() => {
    const attrs = project?.attributes || project || {};
    return attrs?.marginData ?? project?.marginData ?? [];
  }, [project]);
  const downloadOptions = useMemo(() => {
    const isDraft =
      currentStatus === "Created" || currentStatus === "Submited";
    const terms = Array.isArray(paymentTermData) ? paymentTermData : [];
    const invoiceItems = terms
      .filter((term) => !term?.isDefault)
      .map((term, index) => ({
        id: `invoice-${index}`,
        label: `Invoice ${index + 1}`,
        icon: <ReceiptLongIcon fontSize="small" />,
        percentage: term?.percentage ?? 0,
      }));

    const baseItems = [
      ...(isDraft
        ? [
            {
              id: "draft",
              label: "Draft",
              icon: <DescriptionOutlinedIcon fontSize="small" />,
            },
          ]
        : []),
      ...invoiceItems,
      {
        id: "quotation",
        label: "Quotation",
        icon: <RequestQuoteIcon fontSize="small" />,
      },
      {
        id: "full-contract",
        label: "Full Contract",
        icon: <DescriptionOutlinedIcon fontSize="small" />,
      },
      {
        id: "receipt",
        label: "Receipt",
        icon: <ReceiptLongIcon fontSize="small" />,
      },
      {
        id: "report",
        label: "Report",
        icon: <AssessmentOutlinedIcon fontSize="small" />,
      },
    ];

    return baseItems;
  }, [currentStatus, paymentTermData]);
  const hasProjectItems = projectItemSections.length > 0;
  const activeSection = projectItemSections[activeItemTab] || { rows: [] };
  const currentRows = Array.isArray(activeSection.rows)
    ? activeSection.rows
    : [];
  const subtotalAmount = useMemo(
    () =>
      currentRows.reduce(
        (sum, row) =>
          isHiddenRow(row) || isTbcRow(row) || isCancelledRow(row)
            ? sum
            : sum + toNumber(row?.amount ?? 0),
        0,
      ),
    [currentRows],
  );
  const discountedTotal = useMemo(() => {
    const attrs = project?.attributes || project || {};
    const discountValue = toNumber(attrs?.discount || project?.discount);
    const quoteSubtotal = toNumber(
      attrs?.quoteSubtotal || project?.quoteSubtotal,
    );
    return Math.max(quoteSubtotal - quoteSubtotal * (discountValue / 100), 0);
  }, [project]);
  const marginControlRows = useMemo(() => {
    const attrs = project?.attributes || project || {};
    const discountValue = toNumber(attrs?.discount || project?.discount);
    return projectItemSections.map((section) => {
      const rows = Array.isArray(section?.rows) ? section.rows : [];
      const subtotal = rows.reduce(
        (sum, row) =>
          isHiddenRow(row) || isTbcRow(row) || isCancelledRow(row)
            ? sum
            : sum + toNumber(row?.amount ?? 0),
        0,
      );
      const discountedSubtotal = Math.max(
        subtotal - subtotal * (discountValue / 100),
        0,
      );
      const targetCost = rows.reduce((sum, row) => {
        if (isHiddenRow(row) || isTbcRow(row) || isCancelledRow(row)) return sum;
        const quantity = toNumber(row?.qty ?? row?.quantity ?? 0);
        const rawNewCost = row?.newCost ?? row?.new_cost;
        const rawUnitCost = row?.unitCost ?? row?.unit_cost;
        const rawUnitPrice = row?.unitPrice ?? row?.unit_price;
        const useNewCost =
          rawNewCost !== null &&
          rawNewCost !== undefined &&
          rawNewCost !== "";
        const unitCost = useNewCost
          ? rawNewCost
          : rawUnitCost !== null && rawUnitCost !== undefined && rawUnitCost !== ""
            ? rawUnitCost
            : rawUnitPrice;
        return sum + quantity * toNumber(unitCost ?? 0);
      }, 0);
      const targetMargin =
        discountedSubtotal > 0
          ? ((discountedSubtotal - targetCost) / discountedSubtotal) * 100
          : 0;
      return {
        category: section?.label || "Section",
        subtotal,
        discountedSubtotal,
        targetMargin,
        targetCost,
      };
    });
  }, [projectItemSections, project]);
  const marginControlSummary = useMemo(() => {
    const totalDiscountedSubtotal = marginControlRows.reduce(
      (sum, row) => sum + toNumber(row?.discountedSubtotal ?? row?.subtotal),
      0,
    );
    const totalActualCost = marginControlRows.reduce((sum, row, index) => {
      const actualOverride = marginActualCosts[index];
      const hasActualOverride =
        actualOverride !== undefined &&
        actualOverride !== null &&
        actualOverride !== "";
      const actualCostValue = hasActualOverride
        ? toNumber(actualOverride)
        : toNumber(row?.targetCost);
      return sum + actualCostValue;
    }, 0);
    const totalFinalProfit = totalDiscountedSubtotal - totalActualCost;
    const totalProjectMargin =
      totalDiscountedSubtotal > 0
        ? (totalFinalProfit / totalDiscountedSubtotal) * 100
        : 0;
    return {
      totalSubtotal: totalDiscountedSubtotal,
      totalActualCost,
      totalFinalProfit,
      totalProjectMargin,
    };
  }, [marginActualCosts, marginControlRows]);

  const handleStatusClick = async (nextStatus) => {
    if (!projectIdentifier) return;
    if (isArchived || isSuspended) {
      window.alert(
        isArchived
          ? "This project has been archived and is view-only."
          : "This project has been suspended and is view-only.",
      );
      return;
    }
    const currentIndex = STATUS_FLOW.indexOf(currentStatus);
    const nextIndex = STATUS_FLOW.indexOf(nextStatus);
    if (nextIndex < 0) return;

    if (nextStatus === "Approved" && !canApprove) {
      window.alert("Only Admin or Webmin can approve this project.");
      return;
    }

    if (currentIndex >= 0 && Math.abs(nextIndex - currentIndex) > 1) {
      window.alert("You must follow the status flow step by step.");
      return;
    }

    try {
      const nextPayload =
        nextStatus === "Started"
          ? {
              projectStatus: nextStatus,
              dateStarted: new Date().toISOString(),
            }
          : { projectStatus: nextStatus };
      await updateProject(projectIdentifier, nextPayload);
      setProject((prev) => {
        if (!prev) return prev;
        if (prev?.attributes) {
          return {
            ...prev,
            attributes: {
              ...prev.attributes,
              projectStatus: nextStatus,
              ...(nextStatus === "Started"
                ? { dateStarted: new Date().toISOString() }
                : {}),
            },
          };
        }
        return {
          ...prev,
          projectStatus: nextStatus,
          ...(nextStatus === "Started"
            ? { dateStarted: new Date().toISOString() }
            : {}),
        };
      });
      if (projectNumericId || projectDocumentId) {
        const displayName =
          sessionUser?.name ||
          sessionUser?.username ||
          sessionUser?.user?.name ||
          sessionUser?.user?.username ||
          "User";
        const logMessage = `${displayName} has change the status to ${nextStatus}`;
        try {
          await createProjectLog({
            owner: "System Update",
            message: logMessage,
            timestamp: new Date().toISOString(),
            project: projectDocumentId || projectNumericId,
          });
          setProjectLogs((prev) => [
            {
              id: `status-${Date.now()}`,
              owner: "System Update",
              message: logMessage,
              timestamp: new Date().toISOString(),
            },
            ...prev,
          ]);
        } catch {
          // ignore log failures
        }
      }
      const normalizedStatus = String(nextStatus).toLowerCase();
      if (normalizedStatus === "submited") {
        try {
          const usersRes = await fetchUsers({ populate: "*", allowUnprivileged: true });
          const usersList = Array.isArray(usersRes) ? usersRes : usersRes?.data || [];
          const adminUsers = usersList.filter((user) => {
            const roleValue = user?.UserRole || user?.userRole || user?.userrole || "";
            const normalizedRole = String(roleValue).toLowerCase();
            return normalizedRole === "admin" || normalizedRole === "webmin";
          });
          const displayName =
            sessionUser?.name ||
            sessionUser?.username ||
            sessionUser?.user?.name ||
            sessionUser?.user?.username ||
            "User";
          const projectIdText =
            project?.attributes?.projectID ||
            project?.projectID ||
            projectId ||
            "Project";
          const alertMessage = `${displayName} has submited a quotation ${projectIdText} for your review.`;
          await Promise.all(
            adminUsers.map((user) =>
              createAlert({
                message: alertMessage,
                timestamp: new Date().toISOString(),
                users_permissions_user: user?.documentId || user?.id,
                notify: true,
              }),
            ),
          );
        } catch {
          // ignore alert failures
        }
      }
      if (normalizedStatus === "approved") {
        const assignedUserId =
          project?.attributes?.users_permissions_user?.data?.id ||
          project?.attributes?.users_permissions_user?.id ||
          project?.users_permissions_user?.data?.id ||
          project?.users_permissions_user?.id ||
          null;
        const assignedUserDocId =
          project?.attributes?.users_permissions_user?.data?.documentId ||
          project?.attributes?.users_permissions_user?.documentId ||
          project?.users_permissions_user?.data?.documentId ||
          project?.users_permissions_user?.documentId ||
          null;
        const recipientId = assignedUserDocId || assignedUserId;
        if (recipientId) {
          try {
            const displayName =
              sessionUser?.name ||
              sessionUser?.username ||
              sessionUser?.user?.name ||
              sessionUser?.user?.username ||
              "User";
            const projectIdText =
              project?.attributes?.projectID ||
              project?.projectID ||
              projectId ||
              "Project";
            await createAlert({
              message: `${displayName} has approved your project ${projectIdText}.`,
              timestamp: new Date().toISOString(),
              users_permissions_user: recipientId,
              notify: true,
            });
          } catch {
            // ignore alert failures
          }
        }
      }
      if (["started", "complete", "end"].includes(normalizedStatus)) {
        try {
          const usersRes = await fetchUsers({ populate: "*", allowUnprivileged: true });
          const usersList = Array.isArray(usersRes) ? usersRes : usersRes?.data || [];
          const adminUsers = usersList.filter((user) => {
            const roleValue = user?.UserRole || user?.userRole || user?.userrole || "";
            const normalizedRole = String(roleValue).toLowerCase();
            return normalizedRole === "admin" || normalizedRole === "webmin";
          });
          const assignedUserId =
            project?.attributes?.users_permissions_user?.data?.id ||
            project?.attributes?.users_permissions_user?.id ||
            project?.users_permissions_user?.data?.id ||
            project?.users_permissions_user?.id ||
            null;
          const assignedUserDocId =
            project?.attributes?.users_permissions_user?.data?.documentId ||
            project?.attributes?.users_permissions_user?.documentId ||
            project?.users_permissions_user?.data?.documentId ||
            project?.users_permissions_user?.documentId ||
            null;
          const recipientId = assignedUserDocId || assignedUserId;
          const displayName =
            sessionUser?.name ||
            sessionUser?.username ||
            sessionUser?.user?.name ||
            sessionUser?.user?.username ||
            "User";
          const projectIdText =
            project?.attributes?.projectID ||
            project?.projectID ||
            projectId ||
            "Project";
          const alertMessage = `${displayName} has change the project status for ${projectIdText} to ${nextStatus}.`;
          const recipients = [
            ...adminUsers.map((user) => user?.documentId || user?.id),
            recipientId,
          ]
            .filter(Boolean)
            .map((id) => String(id));
          const uniqueRecipients = Array.from(new Set(recipients));
          await Promise.all(
            uniqueRecipients.map((id) =>
              createAlert({
                message: alertMessage,
                timestamp: new Date().toISOString(),
                users_permissions_user: id,
                notify: true,
              }),
            ),
          );
        } catch {
          // ignore alert failures
        }
      }
    } catch (err) {
      setError(err?.message || "Failed to update project status");
    }
  };

  const handleSaveDescription = async () => {
    if (!projectIdentifier || isArchived || isSuspended) return;
    setDescriptionSaving(true);
    setDescriptionError("");
    try {
      await updateProject(projectIdentifier, {
        projectDescription: projectDescription.trim(),
      });
      setProject((prev) => {
        if (!prev) return prev;
        if (prev?.attributes) {
          return {
            ...prev,
            attributes: {
              ...prev.attributes,
              projectDescription: projectDescription.trim(),
            },
          };
        }
        return { ...prev, projectDescription: projectDescription.trim() };
      });
    } catch (err) {
      setDescriptionError(err?.message || "Failed to save project description");
    } finally {
      setDescriptionSaving(false);
    }
  };

  const handleOpenProjectItemsEditor = () => {
    const search = projectIdentifier
      ? `?pid=${encodeURIComponent(String(projectIdentifier))}`
      : "";
    navigate(`/projects/details/${projectId}/items${search}`);
  };

  const loadContractLists = async () => {
    setContractLoading(true);
    setContractError("");
    try {
      const res = await fetchContractLists({ populate: "*" });
      const list = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res)
          ? res
          : [];
      setContractLists(list);
    } catch (err) {
      setContractError(err?.message || "Failed to load contract lists");
    } finally {
      setContractLoading(false);
    }
  };

  const handleOpenContract = () => {
    setContractOpen(true);
    const attrs = project?.attributes || project || {};
    const existing = Array.isArray(attrs?.contractItem) ? attrs.contractItem : [];
    if (existing.length) {
      setSelectedContractContent(existing);
      setSelectedContractListName("Current Contract");
    } else {
      setSelectedContractContent([]);
      setSelectedContractListName("");
    }
    if (!contractLists.length) {
      loadContractLists();
    }
  };

  const handleCloseContract = () => {
    setContractOpen(false);
  };

  const handleOpenMargin = () => {
    const map = new Map();
    if (Array.isArray(projectMarginData)) {
      projectMarginData.forEach((entry) => {
        const key = String(entry?.category || entry?.label || "");
        if (!key) return;
        map.set(key, entry?.actualCost);
      });
    }
    setMarginActualCosts(
      marginControlRows.reduce((acc, row, index) => {
        const matched = map.get(String(row.category));
        if (matched !== undefined && matched !== null && matched !== "") {
          acc[index] = String(matched);
        }
        return acc;
      }, {}),
    );
    setMarginOpen(true);
  };

  const handleCloseMargin = () => {
    setMarginOpen(false);
  };

  const handleMarginActualChange = (index, value) => {
    setMarginActualCosts((prev) => ({
      ...prev,
      [index]: value,
    }));
  };

  const handleOpenDownloadMenu = (event) => {
    setDownloadAnchorEl(event.currentTarget);
  };

  const handleCloseDownloadMenu = () => {
    setDownloadAnchorEl(null);
  };

  const handleOpenCreateMenu = (event) => {
    setCreateAnchorEl(event.currentTarget);
  };

  const handleCloseCreateMenu = () => {
    setCreateAnchorEl(null);
  };

  const handleOpenUploadMenu = (event) => {
    setUploadAnchorEl(event.currentTarget);
  };

  const handleCloseUploadMenu = () => {
    setUploadAnchorEl(null);
  };

  const ensureCustomerSharedWithCurrentUser = async (customerIdentifier) => {
    if (!customerIdentifier || !currentAgentIdentifier) return;
    try {
      const customerRes = await fetchCustomerById(customerIdentifier, {
        populate: "users_permissions_users",
      });
      const customerData = customerRes?.data || customerRes || {};
      const customerAttrs = customerData?.attributes || customerData || {};
      const existingShared = (
        customerAttrs?.users_permissions_users?.data ||
        customerAttrs?.users_permissions_users ||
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
        .filter(Boolean);
      if (existingShared.some((id) => String(id) === String(currentAgentIdentifier))) return;
      const nextShared = Array.from(
        new Set([...existingShared, currentAgentIdentifier].filter(Boolean)),
      );
      await updateCustomer(customerIdentifier, {
        users_permissions_users: nextShared,
      });
    } catch {
      // ignore customer share updates
    }
  };

  const handleCreateFromCurrentProject = async (mode = "duplicate") => {
    if (!project) return;
    try {
      const attrs = project?.attributes || project || {};
      const sourceProjectId = attrs?.projectID || project?.projectID || projectId || "";
      const { base } = splitProjectVersion(sourceProjectId);
      if (!base) throw new Error("Unable to determine project base id");

      const allProjectsRes = await fetchProjects({ populate: "*" });
      const allProjects = Array.isArray(allProjectsRes?.data)
        ? allProjectsRes.data
        : Array.isArray(allProjectsRes)
          ? allProjectsRes
          : [];
      const displayName =
        sessionUser?.name ||
        sessionUser?.username ||
        sessionUser?.user?.name ||
        sessionUser?.user?.username ||
        "User";
      const maxVersion = allProjects.reduce((max, item) => {
        const itemAttrs = item?.attributes || item || {};
        const parsed = splitProjectVersion(itemAttrs?.projectID || item?.projectID || "");
        if (parsed.base !== base) return max;
        const version = Number.isFinite(parsed.version) ? parsed.version : 0;
        return Math.max(max, version);
      }, 0);
      const nextProjectID =
        mode === "clone"
          ? buildNewProjectId(
              displayName,
              allProjects.map((item) => {
                const itemAttrs = item?.attributes || item || {};
                return itemAttrs?.projectID || item?.projectID || "";
              }),
            )
          : `${base}-V${maxVersion + 1}`;

      const customerIdentifier =
        attrs?.customer_crm?.documentId ||
        attrs?.customer_crm?.data?.documentId ||
        attrs?.customer_crm?.id ||
        attrs?.customer_crm?.data?.id ||
        null;

      const nowIso = new Date().toISOString();
      const cloneValue = (value, fallback) => {
        if (value === undefined) return fallback;
        try {
          return JSON.parse(JSON.stringify(value));
        } catch {
          return value ?? fallback;
        }
      };
      const toNullableNumber = (value, fallback = 0) => {
        if (value === undefined || value === null || value === "") return fallback;
        const numericValue = Number(value);
        if (!Number.isFinite(numericValue)) return fallback;
        return numericValue;
      };

      const duplicatePayload = {
        projectID: nextProjectID,
        users_permissions_user: currentAgentIdentifier,
        customer_crm: customerIdentifier,
        dateCreated: nowIso,
        dateStarted: null,
        projectItem: cloneValue(attrs?.projectItem, []),
        projectStatus: "Created",
        discount: toNullableNumber(attrs?.discount, 0),
        actualCost: toNullableNumber(attrs?.actualCost, 0),
        targetCost: toNullableNumber(attrs?.targetCost, 0),
        quoteSubtotal: toNullableNumber(attrs?.quoteSubtotal, 0),
        projectValidity: attrs?.projectValidity ?? "Active",
        paymentTerm: cloneValue(attrs?.paymentTerm, []),
        contractItem: cloneValue(attrs?.contractItem, []),
        marginData: cloneValue(attrs?.marginData, {}),
        projectDescription: attrs?.projectDescription ?? "",
        contractDate: attrs?.contractDate ?? null,
      };

      const freshPayload = {
        projectID: nextProjectID,
        users_permissions_user: currentAgentIdentifier,
        customer_crm: customerIdentifier,
        dateCreated: nowIso,
        dateStarted: null,
        projectItem: [],
        projectStatus: "Created",
        discount: 0,
        actualCost: 0,
        targetCost: 0,
        quoteSubtotal: 0,
        projectValidity: "Active",
        paymentTerm: [],
        contractItem: [],
        marginData: {},
        projectDescription: "",
        contractDate: null,
      };

      const payload = mode === "fresh" ? freshPayload : duplicatePayload;
      const createdRes = await createProject(payload);
      const created = createdRes?.data || createdRes || {};
      const createdAttrs = created?.attributes || created || {};
      const createdProjectIdentifier =
        created?.documentId || createdAttrs?.documentId || created?.id || createdAttrs?.id || "";
      const customerLabel =
        attrs?.customer_crm?.name ||
        attrs?.customer_crm?.data?.attributes?.name ||
        attrs?.customer_crm?.data?.name ||
        customerName ||
        "Customer";

      try {
        await createProjectLog({
          owner: "System Update",
          message: `${displayName} has created a project for ${customerLabel}. (${nextProjectID})`,
          timestamp: new Date().toISOString(),
          project: createdProjectIdentifier,
        });
      } catch {
        // ignore log failures
      }

      await ensureCustomerSharedWithCurrentUser(customerIdentifier);
      handleCloseCreateMenu();
      navigate(`/projects/details/${encodeURIComponent(nextProjectID)}`);
    } catch (err) {
      setError(err?.message || "Failed to create project version");
      handleCloseCreateMenu();
    }
  };

  const handleDownloadOption = async (option) => {
    handleCloseDownloadMenu();
    if (option?.id?.startsWith("invoice-")) {
      try {
        const [{ pdf }, { default: InvoicePdf }] = await Promise.all([
          import("@react-pdf/renderer"),
          import("../pdf/InvoicePdf"),
        ]);
        const orgResponse = await fetchOrganizations({
          populate: "*",
          searchParams: {
            "sort[0]": "id:asc",
            "pagination[limit]": 1,
          },
        });
        const orgRecord = orgResponse?.data?.[0] || orgResponse?.[0] || null;
        const orgAttrs = orgRecord?.attributes || orgRecord || {};
        const baseUrl = import.meta.env.VITE_STRAPI_URL || "";
        const orgAddress = formatOrgAddress(orgAttrs?.address);
        const docLogoUrl = resolveDocLogoUrl(orgAttrs, baseUrl);
        const invoiceIndex = Number(String(option.id).split("-")[1] || 0) + 1;
        const blob = await pdf(
          <InvoicePdf
            project={project}
            headingId={headingId}
            customerName={customerName}
            organizationName={organizationName}
            addressText={addressText}
            percentage={option?.percentage ?? 0}
            totalCost={formatRm(discountedTotal)}
            quoteSubtotal={metrics.quoteSubtotalText}
            discountText={metrics.discountText}
            sections={projectItemSections}
            paymentTerms={
              Array.isArray(project?.attributes?.paymentTerm)
                ? project.attributes.paymentTerm
                : Array.isArray(project?.paymentTerm)
                  ? project.paymentTerm
                  : []
            }
            invoiceIndex={invoiceIndex}
            invoiceDate={new Date().toISOString()}
            company={{
              name: orgAttrs?.company_name || "",
              ssm: orgAttrs?.ssm || "",
              address: orgAddress,
              docLogoUrl,
            }}
          />,
        ).toBlob();
        const url = URL.createObjectURL(blob);
        window.open(url, "_blank", "noopener,noreferrer");
      } catch (err) {
        setError(err?.message || "Failed to generate invoice PDF");
      }
      return;
    }
    if (option?.id === "draft") {
      try {
        const [{ pdf }, { default: DraftPdf }] = await Promise.all([
          import("@react-pdf/renderer"),
          import("../pdf/DraftPdf"),
        ]);
        const orgResponse = await fetchOrganizations({
          populate: "*",
          searchParams: {
            "sort[0]": "id:asc",
            "pagination[limit]": 1,
          },
        });
        const orgRecord = orgResponse?.data?.[0] || orgResponse?.[0] || null;
        const orgAttrs = orgRecord?.attributes || orgRecord || {};
        const baseUrl = import.meta.env.VITE_STRAPI_URL || "";
        const orgAddress = formatOrgAddress(orgAttrs?.address);
        const docLogoUrl = resolveDocLogoUrl(orgAttrs, baseUrl);
        const blob = await pdf(
          <DraftPdf
            project={project}
            sections={projectItemSections}
            headingId={headingId}
            customerName={customerName}
            organizationName={organizationName}
            addressText={addressText}
            quoteSubtotal={metrics.quoteSubtotalText}
            discountText={metrics.discountText}
            totalCost={formatRm(discountedTotal)}
            company={{
              name: orgAttrs?.company_name || "",
              ssm: orgAttrs?.ssm || "",
              address: orgAddress,
              docLogoUrl,
            }}
          />,
        ).toBlob();
        const url = URL.createObjectURL(blob);
        window.open(url, "_blank", "noopener,noreferrer");
      } catch (err) {
        setError(err?.message || "Failed to generate draft PDF");
      }
      return;
    }
    if (option?.id === "quotation" || option?.id === "receipt") {
      try {
        const isReceipt = option.id === "receipt";
        const [{ pdf }, { default: QuotationPdf }] = await Promise.all([
          import("@react-pdf/renderer"),
          import("../pdf/QuotationPdf"),
        ]);
        const orgResponse = await fetchOrganizations({
          populate: "*",
          searchParams: {
            "sort[0]": "id:asc",
            "pagination[limit]": 1,
          },
        });
        const orgRecord = orgResponse?.data?.[0] || orgResponse?.[0] || null;
        const orgAttrs = orgRecord?.attributes || orgRecord || {};
        const baseUrl = import.meta.env.VITE_STRAPI_URL || "";
        const orgAddress = formatOrgAddress(orgAttrs?.address);
        const docLogoUrl = resolveDocLogoUrl(orgAttrs, baseUrl);
        const blob = await pdf(
          <QuotationPdf
            project={project}
            sections={projectItemSections}
            headingId={headingId}
            customerName={customerName}
            organizationName={organizationName}
            addressText={addressText}
            quoteSubtotal={metrics.quoteSubtotalText}
            discountText={metrics.discountText}
            totalCost={formatRm(discountedTotal)}
            quotationDate={new Date().toISOString()}
            documentTitle={isReceipt ? "Receipt" : "Quotation"}
            documentSuffix={isReceipt ? "-RCPT" : "-QT"}
            documentDate={new Date().toISOString()}
            showSignature={!isReceipt}
            showPaymentTerms={!isReceipt}
            showPaymentConfirmation={isReceipt}
            contractItems={
              Array.isArray(project?.attributes?.contractItem)
                ? project.attributes.contractItem
                : Array.isArray(project?.contractItem)
                  ? project.contractItem
                  : []
            }
            paymentTerms={
              Array.isArray(project?.attributes?.paymentTerm)
                ? project.attributes.paymentTerm
                : Array.isArray(project?.paymentTerm)
                  ? project.paymentTerm
                  : []
            }
            agentName={agentName}
            company={{
              name: orgAttrs?.company_name || "",
              officialName: orgAttrs?.official_name || "",
              ssm: orgAttrs?.ssm || "",
              address: orgAddress,
              docLogoUrl,
            }}
          />,
        ).toBlob();
        const url = URL.createObjectURL(blob);
        window.open(url, "_blank", "noopener,noreferrer");
      } catch (err) {
        setError(
          err?.message ||
            `Failed to generate ${option?.id === "receipt" ? "receipt" : "quotation"} PDF`,
        );
      }
      return;
    }
    if (option?.id === "report") {
      try {
        const [
          { pdf },
          { default: ProjectReportPdf },
          { default: InvoicePdf },
          { default: QuotationPdf },
          { default: JSZip },
        ] = await Promise.all([
          import("@react-pdf/renderer"),
          import("../pdf/ProjectReportPdf"),
          import("../pdf/InvoicePdf"),
          import("../pdf/QuotationPdf"),
          import("https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm"),
        ]);

        const baseUrl = import.meta.env.VITE_STRAPI_URL || "";
        const generatedAt = new Date().toISOString();
        const orgResponse = await fetchOrganizations({
          populate: "*",
          searchParams: {
            "sort[0]": "id:asc",
            "pagination[limit]": 1,
          },
        });
        const orgRecord = orgResponse?.data?.[0] || orgResponse?.[0] || null;
        const orgAttrs = orgRecord?.attributes || orgRecord || {};
        const orgAddress = formatOrgAddress(orgAttrs?.address);
        const docLogoUrl = resolveDocLogoUrl(orgAttrs, baseUrl);
        const reportCompany = {
          name: orgAttrs?.company_name || "",
          officialName: orgAttrs?.official_name || "",
          ssm: orgAttrs?.ssm || "",
          address: orgAddress,
          docLogoUrl,
        };
        const token = localStorage.getItem(TOKEN_KEY) || "";
        if (typeof globalThis.Buffer === "undefined") {
          globalThis.Buffer = {
            from(input, encoding) {
              if (typeof input === "string" && encoding === "base64") {
                const binary = atob(input);
                const bytes = new Uint8Array(binary.length);
                for (let i = 0; i < binary.length; i += 1) {
                  bytes[i] = binary.charCodeAt(i);
                }
                return bytes;
              }
              if (input instanceof ArrayBuffer) return new Uint8Array(input);
              if (ArrayBuffer.isView(input)) return new Uint8Array(input.buffer);
              const text = String(input ?? "");
              const encoded = new TextEncoder().encode(text);
              return new Uint8Array(encoded);
            },
            isBuffer() {
              return false;
            },
          };
        }
        const appendixBlobUrls = [];
        let cachedPdfJs = null;
        const loadPdfJs = async () => {
          if (cachedPdfJs) return cachedPdfJs;
          const module = await import("https://unpkg.com/pdfjs-dist@4.10.38/build/pdf.mjs");
          try {
            module.GlobalWorkerOptions.workerSrc =
              "https://unpkg.com/pdfjs-dist@4.10.38/build/pdf.worker.mjs";
          } catch {
            // ignore worker config failures
          }
          cachedPdfJs = module;
          return module;
        };
        const toBlobObjectUrl = (blob) => {
          const objectUrl = URL.createObjectURL(blob);
          appendixBlobUrls.push(objectUrl);
          return objectUrl;
        };
        const fetchWithAuth = async (url) => {
          if (!url) return null;
          const response = await fetch(url, {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });
          if (!response.ok) return null;
          return response;
        };
        const fetchUploadFileCandidatesByProjectId = async (projectIdText) => {
          const normalized = String(projectIdText || "").trim();
          if (!normalized || !baseUrl) return [];
          try {
            const url = new URL(`${baseUrl}/api/upload/files`);
            url.searchParams.set("filters[name][$containsi]", normalized);
            url.searchParams.set("sort[0]", "createdAt:desc");
            url.searchParams.set("pagination[pageSize]", "100");
            const response = await fetch(url.toString(), {
              headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            const data = await response.json().catch(() => ({}));
            if (!response.ok) return [];
            const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
            return list
              .map((item) => {
                const attrs = item?.attributes || item || {};
                const rawUrl = attrs?.url || item?.url || "";
                return {
                  name: attrs?.name || item?.name || "",
                  mime: attrs?.mime || item?.mime || "",
                  uploadedAt: attrs?.createdAt || item?.createdAt || "",
                  fileUrl: rawUrl
                    ? /^https?:\/\//i.test(rawUrl)
                      ? rawUrl
                      : `${baseUrl}${rawUrl}`
                    : "",
                };
              })
              .filter((row) => row.fileUrl);
          } catch {
            return [];
          }
        };
        const renderPdfPreviewObjectUrl = async (bytes) => {
          const pdfjs = await loadPdfJs();
          const loadingTask = pdfjs.getDocument({
            data: bytes,
            disableWorker: true,
            isEvalSupported: false,
          });
          const pdfDoc = await loadingTask.promise;
          const page = await pdfDoc.getPage(1);
          const viewport = page.getViewport({ scale: 1.3 });
          const canvas = document.createElement("canvas");
          const context = canvas.getContext("2d");
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          if (!context) return "";
          await page.render({ canvasContext: context, viewport }).promise;
          const pngBlob = await new Promise((resolve) => {
            canvas.toBlob((value) => resolve(value), "image/png", 1);
          });
          if (!pngBlob) return "";
          return toBlobObjectUrl(pngBlob);
        };

        const documentFetchArgs = {
          ...(projectDocumentId
            ? { "filters[project][documentId][$eq]": String(projectDocumentId) }
            : { "filters[project][id][$eq]": String(projectNumericId || "") }),
          "pagination[pageSize]": "1000",
        };
        const paymentFetchArgs = projectDocumentId
          ? { "filters[project][documentId][$eq]": String(projectDocumentId) }
          : { "filters[project][id][$eq]": String(projectNumericId || "") };
        const logsFetchArgs = projectDocumentId
          ? { "filters[project][documentId][$eq]": String(projectDocumentId) }
          : { "filters[project][id][$eq]": String(projectNumericId || "") };

        let [documentsRes, paymentsRes, logsRes] = await Promise.all([
          fetchDocumentUploads({
            populate: "*",
            searchParams: documentFetchArgs,
          }),
          fetchPaymentProofs({ populate: "*", searchParams: paymentFetchArgs }),
          fetchProjectLogs({
            populate: "*",
            searchParams: {
              ...logsFetchArgs,
              "sort[0]": "timestamp:desc",
            },
          }),
        ]);

        let documents = Array.isArray(documentsRes?.data)
          ? documentsRes.data
          : Array.isArray(documentsRes)
            ? documentsRes
            : [];
        let payments = Array.isArray(paymentsRes?.data)
          ? paymentsRes.data
          : Array.isArray(paymentsRes)
            ? paymentsRes
            : [];
        const logs = Array.isArray(logsRes?.data)
          ? logsRes.data
          : Array.isArray(logsRes)
            ? logsRes
            : [];

        if (!documents.length && projectNumericId && projectDocumentId) {
          const retry = await fetchDocumentUploads({
            populate: "*",
            searchParams: {
              "filters[project][id][$eq]": String(projectNumericId),
              "pagination[pageSize]": "1000",
            },
          });
          documents = Array.isArray(retry?.data)
            ? retry.data
            : Array.isArray(retry)
              ? retry
              : [];
        }

        const currentProjectIdText = String(
          project?.attributes?.projectID || project?.projectID || headingId || "",
        );

        if (!documents.length) {
          try {
            const allDocsRes = await fetchDocumentUploads({
              populate: "*",
              searchParams: { "pagination[pageSize]": "1000" },
            });
            const allDocs = Array.isArray(allDocsRes?.data)
              ? allDocsRes.data
              : Array.isArray(allDocsRes)
                ? allDocsRes
                : [];
            documents = allDocs.filter((row) =>
              isDocumentLinkedToProject({
                row,
                projectDocumentId,
                projectNumericId,
                projectIdText: currentProjectIdText,
              }),
            );
          } catch {
            // ignore fallback fetch failures
          }
        }

        if (!payments.length && projectNumericId && projectDocumentId) {
          const retry = await fetchPaymentProofs({
            populate: "*",
            searchParams: { "filters[project][id][$eq]": String(projectNumericId) },
          });
          payments = Array.isArray(retry?.data)
            ? retry.data
            : Array.isArray(retry)
              ? retry
              : [];
        }

        const documentRows = documents.map((row) => {
          const attrs = row?.attributes || row || {};
          return {
            id: row?.id || attrs?.id || "",
            documentId: row?.documentId || attrs?.documentId || "",
            name: attrs?.documentName || "-",
            uploadedAt: attrs?.dateUpload || "",
            user:
              attrs?.users_permissions_user?.data?.attributes?.name ||
              attrs?.users_permissions_user?.data?.username ||
              attrs?.users_permissions_user?.name ||
              "-",
            comments: attrs?.comments || "-",
            fileUrl: resolveDocumentUrl(row, baseUrl),
            fileMime: extractDocumentMime(row),
          };
        });

        const paymentRows = payments.map((row) => {
          const attrs = row?.attributes || row || {};
          return {
            term: attrs?.name || "-",
            amount: attrs?.amount ?? 0,
            comment: attrs?.comment || "-",
            timestamp: attrs?.timestamp || "",
            user:
              attrs?.users_permissions_user?.data?.attributes?.name ||
              attrs?.users_permissions_user?.data?.username ||
              attrs?.users_permissions_user?.name ||
              "-",
            receiptUrl: resolveReceiptUrl(row, baseUrl),
          };
        });

        const logRows = logs.map((row) => {
          const attrs = row?.attributes || row || {};
          return {
            owner: attrs?.owner || "-",
            message: attrs?.message || "-",
            timestamp: attrs?.timestamp || "",
          };
        });

        const isPdfBytes = (bytes) => {
          const view = new Uint8Array(bytes || []);
          if (view.length < 4) return false;
          return (
            view[0] === 0x25 &&
            view[1] === 0x50 &&
            view[2] === 0x44 &&
            view[3] === 0x46
          );
        };

        const receiptImages = (
          await Promise.all(
            paymentRows
              .filter((row) => row.receiptUrl)
              .map(async (row) => {
                const response = await fetchWithAuth(row.receiptUrl);
                if (!response) return null;
                const blob = await response.blob();
                return {
                  title: `Receipt - ${row.term || "Payment"}`,
                  dataUrl: toBlobObjectUrl(blob),
                };
              }),
          )
        ).filter(Boolean);

        const documentAppendixImages = (
          await Promise.all(
            documentRows
              .filter((row) => row?.fileUrl)
              .map(async (row) => {
                try {
                  const response = await fetchWithAuth(row.fileUrl);
                  if (!response) return null;
                  const bytes = await response.arrayBuffer();
                  if (isPdfBytes(bytes)) {
                    const previewUrl = await renderPdfPreviewObjectUrl(bytes);
                    if (!previewUrl) return null;
                    return {
                      title: `Document - ${row.name || "PDF"} (Preview)`,
                      dataUrl: previewUrl,
                    };
                  }
                  const blob = new Blob([bytes], {
                    type: response.headers.get("content-type") || row.fileMime || "",
                  });
                  const mime = String(blob.type || "").toLowerCase();
                  if (!mime.startsWith("image/")) return null;
                  return {
                    title: `Document - ${row.name || "Image"}`,
                    dataUrl: toBlobObjectUrl(blob),
                  };
                } catch {
                  return null;
                }
              }),
          )
        ).filter(Boolean);

        const appendixImages = [...receiptImages, ...documentAppendixImages];
        const reportPaymentTerms = Array.isArray(project?.attributes?.paymentTerm)
          ? project.attributes.paymentTerm
          : Array.isArray(project?.paymentTerm)
            ? project.paymentTerm
            : [];
        const reportContractItems = Array.isArray(project?.attributes?.contractItem)
          ? project.attributes.contractItem
          : Array.isArray(project?.contractItem)
            ? project.contractItem
            : [];
        const invoiceTerms = reportPaymentTerms.filter((term) => !term?.isDefault);

        const generatedDocuments = await Promise.all([
          (async () => ({
            name: "Quotation",
            fileName: "quotation.pdf",
            date: generatedAt,
            blob: await pdf(
              <QuotationPdf
                project={project}
                sections={projectItemSections}
                headingId={headingId}
                customerName={customerName}
                organizationName={organizationName}
                addressText={addressText}
                quoteSubtotal={metrics.quoteSubtotalText}
                discountText={metrics.discountText}
                totalCost={formatRm(discountedTotal)}
                quotationDate={generatedAt}
                documentDate={generatedAt}
                contractItems={reportContractItems}
                paymentTerms={reportPaymentTerms}
                agentName={agentName}
                company={reportCompany}
              />,
            ).toBlob(),
          }))(),
          ...invoiceTerms.map(async (term, index) => ({
            name: `Invoice ${index + 1}`,
            fileName: `invoice-${String(index + 1).padStart(2, "0")}.pdf`,
            date: generatedAt,
            blob: await pdf(
              <InvoicePdf
                project={project}
                headingId={headingId}
                customerName={customerName}
                organizationName={organizationName}
                addressText={addressText}
                percentage={term?.percentage ?? 0}
                totalCost={formatRm(discountedTotal)}
                quoteSubtotal={metrics.quoteSubtotalText}
                discountText={metrics.discountText}
                sections={projectItemSections}
                paymentTerms={reportPaymentTerms}
                invoiceIndex={index + 1}
                invoiceDate={generatedAt}
                company={reportCompany}
              />,
            ).toBlob(),
          })),
          (async () => ({
            name: "Receipt",
            fileName: "receipt.pdf",
            date: generatedAt,
            blob: await pdf(
              <QuotationPdf
                project={project}
                sections={projectItemSections}
                headingId={headingId}
                customerName={customerName}
                organizationName={organizationName}
                addressText={addressText}
                quoteSubtotal={metrics.quoteSubtotalText}
                discountText={metrics.discountText}
                totalCost={formatRm(discountedTotal)}
                documentTitle="Receipt"
                documentSuffix="-RCPT"
                documentDate={generatedAt}
                showSignature={false}
                showPaymentTerms={false}
                showPaymentConfirmation
                contractItems={reportContractItems}
                paymentTerms={reportPaymentTerms}
                company={reportCompany}
              />,
            ).toBlob(),
          }))(),
        ]);
        const generatedDocumentRows = generatedDocuments.map((item) => ({
          name: item.name,
          fileName: item.fileName,
          generatedAt: item.date,
        }));

        const buildReportBlob = async (appendixImages = []) =>
          pdf(
            <ProjectReportPdf
              project={project}
              headingId={headingId}
              customerName={customerName}
              organizationName={organizationName}
              addressText={addressText}
              documentRows={documentRows}
              logRows={logRows}
              paymentRows={paymentRows}
              receiptImages={appendixImages}
              generatedDocumentRows={generatedDocumentRows}
            />,
          ).toBlob();

        const blob = await buildReportBlob(appendixImages);
        const zip = new JSZip();
        zip.file("report.pdf", blob);
        generatedDocuments.forEach((item) => {
          zip.file(`generated-documents/${item.fileName}`, item.blob);
        });

        const linkedDocumentsWithUrl = await Promise.all(
          documentRows.map(async (row) => {
            if (row?.fileUrl) return row;
            const docIdentifier = row?.documentId || row?.id;
            if (!docIdentifier) return row;
            try {
              const detailRes = await fetchDocumentUploadById(docIdentifier, {
                populate: "*",
              });
              const detailRow = detailRes?.data || detailRes || null;
              const recoveredUrl = resolveDocumentUrl(detailRow, baseUrl);
              const recoveredMime = extractDocumentMime(detailRow);
              return {
                ...row,
                fileUrl: recoveredUrl || row.fileUrl,
                fileMime: recoveredMime || row.fileMime,
              };
            } catch {
              return row;
            }
          }),
        );

        let linkedDocuments = linkedDocumentsWithUrl
          .filter((row) => row?.fileUrl)
          .sort(
            (a, b) =>
              new Date(b?.uploadedAt || 0).getTime() - new Date(a?.uploadedAt || 0).getTime(),
          );

        if (!linkedDocuments.length) {
          try {
            const allDocsRes = await fetchDocumentUploads({
              populate: "*",
              searchParams: { "pagination[pageSize]": "1000" },
            });
            const allDocs = Array.isArray(allDocsRes?.data)
              ? allDocsRes.data
              : Array.isArray(allDocsRes)
                ? allDocsRes
                : [];
            const projectIdLower = String(currentProjectIdText || "").trim().toLowerCase();
            linkedDocuments = allDocs
              .map((row) => {
                const attrs = row?.attributes || row || {};
                return {
                  id: row?.id || attrs?.id || "",
                  documentId: row?.documentId || attrs?.documentId || "",
                  name: attrs?.documentName || "-",
                  uploadedAt: attrs?.dateUpload || "",
                  fileUrl: resolveDocumentUrl(row, baseUrl),
                  fileMime: extractDocumentMime(row),
                };
              })
              .filter((row) => {
                const nameLower = String(row?.name || "").trim().toLowerCase();
                return (
                  row?.fileUrl &&
                  projectIdLower &&
                  nameLower &&
                  nameLower.includes(projectIdLower)
                );
              })
              .sort(
                (a, b) =>
                  new Date(b?.uploadedAt || 0).getTime() -
                  new Date(a?.uploadedAt || 0).getTime(),
              );
          } catch {
            // ignore global fallback fetch failures
          }
        }

        if (!linkedDocuments.length) {
          const uploadCandidates = await fetchUploadFileCandidatesByProjectId(
            currentProjectIdText,
          );
          linkedDocuments = uploadCandidates
            .filter((row) => {
              const mime = String(row?.mime || "").toLowerCase();
              const name = String(row?.name || "").toLowerCase();
              return mime.includes("pdf") || name.endsWith(".pdf");
            })
            .map((row) => ({
              name: row?.name || "linked-document",
              uploadedAt: row?.uploadedAt || "",
              fileUrl: row?.fileUrl || "",
              fileMime: row?.mime || "",
            }))
            .sort(
              (a, b) =>
                new Date(b?.uploadedAt || 0).getTime() -
                new Date(a?.uploadedAt || 0).getTime(),
            );
        }
        if (linkedDocuments.length) {
          const doc = linkedDocuments[0];
          try {
            const response = await fetch(doc.fileUrl, {
              headers: token ? { Authorization: `Bearer ${token}` } : {},
            });
            if (response.ok) {
              const bytes = await response.arrayBuffer();
              if (isPdfBytes(bytes)) {
                const safeName = String(doc?.name || "linked-document")
                  .replace(/[^\w.-]+/g, "_")
                  .replace(/_+/g, "_")
                  .replace(/^_+|_+$/g, "");
                zip.file(`${safeName || "linked-document"}.pdf`, bytes);
              } else {
                setError("Downloaded ZIP with report only. Latest linked document is not a PDF.");
              }
            } else {
              setError("Downloaded ZIP with report only. Failed to fetch linked document PDF.");
            }
          } catch {
            setError("Downloaded ZIP with report only. Failed to fetch linked document PDF.");
          }
        } else {
          if (documentRows.length) {
            setError("Downloaded ZIP with report only. Linked document exists but file URL is missing.");
          } else {
            setError("Downloaded ZIP with report only. No linked document found.");
          }
        }

        const zipBlob = await zip.generateAsync({ type: "blob" });
        const downloadUrl = URL.createObjectURL(zipBlob);
        const link = document.createElement("a");
        link.href = downloadUrl;
        const fileBase = String(headingId || "project-report")
          .replace(/[^\w.-]+/g, "_")
          .replace(/_+/g, "_")
          .replace(/^_+|_+$/g, "");
        link.download = `${fileBase || "project-report"}_report_bundle.zip`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        try {
          URL.revokeObjectURL(downloadUrl);
        } catch {
          // ignore revoke failures
        }
        appendixBlobUrls.forEach((blobUrl) => {
          try {
            URL.revokeObjectURL(blobUrl);
          } catch {
            // ignore release errors
          }
        });
      } catch (err) {
        setError(err?.message || "Failed to generate project report PDF");
      }
      return;
    }
    if (option?.id === "full-contract") {
      try {
        const [{ pdf }, { default: FullContractPdf }] = await Promise.all([
          import("@react-pdf/renderer"),
          import("../pdf/FullContractPdf"),
        ]);
        const orgResponse = await fetchOrganizations({
          populate: "*",
          searchParams: {
            "sort[0]": "id:asc",
            "pagination[limit]": 1,
          },
        });
        const orgRecord = orgResponse?.data?.[0] || orgResponse?.[0] || null;
        const orgAttrs = orgRecord?.attributes || orgRecord || {};
        const baseUrl = import.meta.env.VITE_STRAPI_URL || "";
        const orgAddress = formatOrgAddress(orgAttrs?.address);
        const docLogoUrl = resolveDocLogoUrl(orgAttrs, baseUrl);
        const contractDateAtDownload = new Date().toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        });

        let activeContractContent = null;
        try {
          const activeContractsResponse = await fetchTheContracts({
            populate: "*",
            searchParams: {
              "filters[isActive][$eq]": "true",
              "sort[0]": "version:desc",
              "pagination[limit]": 1,
            },
          });
          const activeContracts = Array.isArray(activeContractsResponse?.data)
            ? activeContractsResponse.data
            : Array.isArray(activeContractsResponse)
              ? activeContractsResponse
              : [];
          const activeRecord = activeContracts[0] || null;
          const activeAttrs = activeRecord?.attributes || activeRecord || {};
          activeContractContent = activeAttrs?.contract || null;
        } catch {
          // keep null and continue PDF generation
        }

        const blob = await pdf(
          <FullContractPdf
            project={project}
            sections={projectItemSections}
            headingId={headingId}
            customerName={customerName}
            organizationName={organizationName}
            addressText={addressText}
            quoteSubtotal={metrics.quoteSubtotalText}
            discountText={metrics.discountText}
            totalCost={formatRm(discountedTotal)}
            paymentTerms={
              Array.isArray(project?.attributes?.paymentTerm)
                ? project.attributes.paymentTerm
                : Array.isArray(project?.paymentTerm)
                  ? project.paymentTerm
                  : []
            }
            contractItems={
              Array.isArray(project?.attributes?.contractItem)
                ? project.attributes.contractItem
                : Array.isArray(project?.contractItem)
                  ? project.contractItem
                  : []
            }
            contractContent={activeContractContent}
            customerNric={customerNric}
            contractDate={contractDateAtDownload}
            company={{
              name: orgAttrs?.company_name || "",
              ssm: orgAttrs?.ssm || "",
              address: orgAddress,
              docLogoUrl,
            }}
          />,
        ).toBlob();
        const url = URL.createObjectURL(blob);
        window.open(url, "_blank", "noopener,noreferrer");
      } catch (err) {
        setError(err?.message || "Failed to generate full contract PDF");
      }
      return;
    }
    window.print();
  };

  const handleOpenPaymentUpload = () => {
    handleCloseUploadMenu();
    setPaymentUploadOpen(true);
    setPaymentUploadError("");
    setPaymentUploadTerm("");
    setPaymentUploadAmount("");
    setPaymentUploadComment("");
    setPaymentUploadReceipt(null);
  };

  const handleOpenDocumentUpload = () => {
    handleCloseUploadMenu();
    setDocumentUploadOpen(true);
    setDocumentUploadError("");
    setDocumentUploadFile(null);
    setDocumentUploadComment("");
  };

  const handleCloseDocumentUpload = () => {
    if (documentUploadSaving) return;
    setDocumentUploadOpen(false);
  };

  const handleClosePaymentUpload = () => {
    if (paymentUploadSaving) return;
    setPaymentUploadOpen(false);
  };

  const handleSavePaymentUpload = async () => {
    if (!projectIdentifier) return;
    if (!paymentUploadTerm) {
      setPaymentUploadError("Please select a payment term.");
      return;
    }
    setPaymentUploadSaving(true);
    setPaymentUploadError("");
    try {
      const timestamp = new Date().toISOString();
      const payload = {
        name: paymentUploadTerm,
        amount: paymentUploadAmount === "" ? null : Number(paymentUploadAmount),
        comment: paymentUploadComment,
        timestamp,
        project: projectIdentifier,
        users_permissions_user: sessionUser?.id || sessionUser?.user?.id,
      };
      await createPaymentProof(payload, { receiptFile: paymentUploadReceipt });
      if (projectNumericId || projectDocumentId) {
        const displayName =
          sessionUser?.name ||
          sessionUser?.username ||
          sessionUser?.user?.name ||
          sessionUser?.user?.username ||
          "User";
        const formattedAmount = Number(
          paymentUploadAmount === "" ? 0 : paymentUploadAmount,
        ).toLocaleString("en-MY");
        const logMessage = `${displayName} has uploaded receipt for ${paymentUploadTerm} with MYR ${formattedAmount}. Please refer payment trail for more info.`;
        try {
          await createProjectLog({
            owner: "System Update",
            message: logMessage,
            timestamp: new Date().toISOString(),
            project: projectDocumentId || projectNumericId,
          });
          setProjectLogs((prev) => [
            {
              id: `receipt-${Date.now()}`,
              owner: "System Update",
              message: logMessage,
              timestamp: new Date().toISOString(),
            },
            ...prev,
          ]);
        } catch {
          // ignore log failures
        }
      }
      setPaymentUploadOpen(false);
    } catch (err) {
      setPaymentUploadError(err?.message || "Failed to upload payment proof");
    } finally {
      setPaymentUploadSaving(false);
    }
  };

  const handleSaveDocumentUpload = async () => {
    if (!projectIdentifier) return;
    if (!documentUploadFile) {
      setDocumentUploadError("Please upload a document file.");
      return;
    }
    setDocumentUploadSaving(true);
    setDocumentUploadError("");
    try {
      const uploadedAt = new Date().toISOString();
      const rawFileName = String(documentUploadFile?.name || "").trim();
      const extensionMatch = rawFileName.match(/^(.+?)(\.[^.]+)?$/);
      const fallbackName = `Document ${new Date(uploadedAt).toLocaleString("en-GB")}`;
      const normalizedDocumentName = (
        extensionMatch?.[1] ||
        rawFileName ||
        fallbackName
      ).trim();
      const payload = {
        documentName: normalizedDocumentName,
        dateUpload: uploadedAt,
        comments: documentUploadComment,
        project: projectDocumentId || projectNumericId || projectIdentifier,
        users_permissions_user:
          sessionUser?.documentId ||
          sessionUser?.id ||
          sessionUser?.user?.documentId ||
          sessionUser?.user?.id,
      };
      await createDocumentUpload(payload, { file: documentUploadFile });
      setDocumentUploadOpen(false);
      window.alert("Document uploaded successfully.");
    } catch (err) {
      setDocumentUploadError(err?.message || "Failed to upload document");
    } finally {
      setDocumentUploadSaving(false);
    }
  };

  useEffect(() => {
    if (!projectNumericId && !projectDocumentId) return;
    let isMounted = true;
    setProjectLogLoading(true);
    setProjectLogError("");
    fetchProjectLogs({
      populate: "",
      searchParams: {
        ...(projectDocumentId
          ? { "filters[project][documentId][$eq]": projectDocumentId }
          : { "filters[project][id][$eq]": projectNumericId }),
        "sort[0]": "timestamp:desc",
      },
    })
      .then((res) => {
        if (!isMounted) return;
        const list = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res)
            ? res
            : [];
        setProjectLogs(list);
      })
      .catch((err) => {
        if (!isMounted) return;
        setProjectLogError(err?.message || "Failed to load project logs");
      })
      .finally(() => {
        if (isMounted) setProjectLogLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [projectNumericId, projectDocumentId]);

  const handleAddProjectLog = async () => {
    if (!projectNumericId && !projectDocumentId) return;
    const message = projectLogMessage.trim();
    if (!message) return;
    const ownerName =
      sessionUser?.name ||
      sessionUser?.username ||
      sessionUser?.user?.name ||
      sessionUser?.user?.username ||
      "User";
    try {
      setProjectLogError("");
      const payload = {
        owner: ownerName,
        message,
        timestamp: new Date().toISOString(),
        project: projectDocumentId || projectNumericId,
      };
      const res = await createProjectLog(payload);
      const created = res?.data || res;
      setProjectLogs((prev) => [created, ...prev]);
      setProjectLogMessage("");
      try {
        const assignedUserId =
          project?.attributes?.users_permissions_user?.data?.id ||
          project?.attributes?.users_permissions_user?.id ||
          project?.users_permissions_user?.data?.id ||
          project?.users_permissions_user?.id ||
          null;
        const assignedUserDocId =
          project?.attributes?.users_permissions_user?.data?.documentId ||
          project?.attributes?.users_permissions_user?.documentId ||
          project?.users_permissions_user?.data?.documentId ||
          project?.users_permissions_user?.documentId ||
          null;
        const recipientId = assignedUserDocId || assignedUserId;
        const projectIdText =
          project?.attributes?.projectID || project?.projectID || projectId || "Project";
        const alertMessage = `${ownerName} has send a message - ${projectIdText}\n${message}`;
        const senderRole = String(normalizedRole || "").toLowerCase();
        if (senderRole === "admin" || senderRole === "webmin") {
          if (recipientId) {
            await createAlert({
              message: alertMessage,
              timestamp: new Date().toISOString(),
              users_permissions_user: recipientId,
              notify: true,
            });
          }
        } else {
          const usersRes = await fetchUsers({ populate: "*", allowUnprivileged: true });
          const usersList = Array.isArray(usersRes) ? usersRes : usersRes?.data || [];
          const adminUsers = usersList.filter((user) => {
            const roleValue = user?.UserRole || user?.userRole || user?.userrole || "";
            const roleNormalized = String(roleValue).toLowerCase();
            return roleNormalized === "admin" || roleNormalized === "webmin";
          });
          const recipients = [
            ...adminUsers.map((user) => user?.documentId || user?.id),
          ]
            .filter(Boolean)
            .map((id) => String(id));
          const uniqueRecipients = Array.from(new Set(recipients));
          await Promise.all(
            uniqueRecipients.map((id) =>
              createAlert({
                message: alertMessage,
                timestamp: new Date().toISOString(),
                users_permissions_user: id,
                notify: true,
              }),
            ),
          );
        }
      } catch {
        // ignore alert failures
      }
    } catch (err) {
      setProjectLogError(err?.message || "Failed to add project log");
    }
  };

  const handleSaveMargin = async () => {
    if (!projectIdentifier) return;
    setMarginSaving(true);
    try {
      const totalActualCost = marginControlRows.reduce((sum, row, index) => {
        const actualOverride = marginActualCosts[index];
        const hasActualOverride =
          actualOverride !== undefined &&
          actualOverride !== null &&
          actualOverride !== "";
        const actualCostValue = hasActualOverride
          ? toNumber(actualOverride)
          : row.targetCost;
        return sum + actualCostValue;
      }, 0);
      const marginData = marginControlRows.map((row, index) => {
        const actualOverride = marginActualCosts[index];
        const hasActualOverride =
          actualOverride !== undefined &&
          actualOverride !== null &&
          actualOverride !== "";
        return {
          category: row.category,
          actualCost: hasActualOverride
            ? toNumber(actualOverride)
            : row.targetCost,
        };
      });
      await updateProject(projectIdentifier, {
        actualCost: totalActualCost,
        marginData,
      });
      setProject((prev) => {
        if (!prev) return prev;
        if (prev.attributes) {
          return {
            ...prev,
            attributes: {
              ...prev.attributes,
              actualCost: totalActualCost,
              marginData,
            },
          };
        }
        return { ...prev, actualCost: totalActualCost, marginData };
      });
      setMarginOpen(false);
    } catch (err) {
      setError(err?.message || "Failed to save actual cost");
    } finally {
      setMarginSaving(false);
    }
  };

  const handleOpenPaymentTerm = async () => {
    setPaymentTermOpen(true);
    setPaymentTermLoading(true);
    setPaymentTermError("");

    const toDateValue = (value) => {
      if (!value) return Number.POSITIVE_INFINITY;
      const parsed = new Date(value);
      if (Number.isNaN(parsed.getTime())) return Number.POSITIVE_INFINITY;
      return parsed.getTime();
    };

    const compareDateValues = (aValue, bValue) => {
      const aIsMissing = !Number.isFinite(aValue);
      const bIsMissing = !Number.isFinite(bValue);
      if (aIsMissing && bIsMissing) return 0;
      if (aIsMissing) return 1;
      if (bIsMissing) return -1;
      return aValue - bValue;
    };

    const sortDefaultsByDate = (rows) =>
      [...rows].sort((a, b) => {
        const dueDateDelta = compareDateValues(
          toDateValue(a?.dueDate),
          toDateValue(b?.dueDate),
        );
        if (dueDateDelta !== 0) return dueDateDelta;

        const createdAtDelta = compareDateValues(
          toDateValue(a?.createdAt),
          toDateValue(b?.createdAt),
        );
        if (createdAtDelta !== 0) return createdAtDelta;

        const aId = Number(a?.id);
        const bId = Number(b?.id);
        if (Number.isFinite(aId) && Number.isFinite(bId) && aId !== bId) {
          return aId - bId;
        }
        return String(a?.term || "").localeCompare(String(b?.term || ""));
      });

    const normalizeRows = (rows) =>
      rows
        .map((entry, index) => ({
          term: entry?.term ?? "",
          percentage:
            entry?.percentage === null || entry?.percentage === undefined
              ? ""
              : String(entry?.percentage),
          dueDate: entry?.dueDate ?? entry?.date ?? "",
          isDefault: Boolean(entry?.isDefault),
          createdAt: entry?.createdAt ?? "",
          id: entry?.id ?? entry?.documentId ?? index,
        }))
        .filter((entry) => entry.term || entry.percentage || entry.isDefault);

    try {
      const res = await fetchPaymentTerms({ populate: "*" });
      const list = Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res)
          ? res
          : [];
      const mapped = list.map((row) => row?.attributes || row || {});
      const normalized = normalizeRows(mapped);
      const defaultRows = normalized.filter((entry) => entry.isDefault);
      const defaults = defaultRows.length
        ? defaultRows
        : [{ term: "Default", percentage: null, isDefault: true }];
      const availableOptions = normalized.filter((entry) => !entry.isDefault);
      const selectedRows = normalizeRows(
        Array.isArray(paymentTermData) ? paymentTermData : [],
      ).filter((entry) => !entry.isDefault);
      setPaymentTermDefaults(
        sortDefaultsByDate(defaults).map((entry) => ({
          term: entry.term || "Default",
          percentage:
            entry.percentage === "" ? null : entry.percentage ?? null,
          dueDate: entry.dueDate || "",
          isDefault: true,
        })),
      );
      setPaymentTermOptions(availableOptions);
      setPaymentTermRows(selectedRows);
      setPaymentTermAddOpen(false);
      setPaymentTermAddValue("");
    } catch (err) {
      const raw = Array.isArray(paymentTermData) ? paymentTermData : [];
      const normalized = normalizeRows(raw);
      const defaultRows = normalized.filter((entry) => entry.isDefault);
      const defaults = defaultRows.length
        ? defaultRows
        : [{ term: "Default", percentage: null, isDefault: true }];
      const availableOptions = normalized.filter((entry) => !entry.isDefault);
      const selectedRows = normalized.filter((entry) => !entry.isDefault);
      setPaymentTermDefaults(
        sortDefaultsByDate(defaults).map((entry) => ({
          term: entry.term || "Default",
          percentage:
            entry.percentage === "" ? null : entry.percentage ?? null,
          dueDate: entry.dueDate || "",
          isDefault: true,
        })),
      );
      setPaymentTermOptions(availableOptions);
      setPaymentTermRows(selectedRows);
      setPaymentTermAddOpen(false);
      setPaymentTermAddValue("");
      setPaymentTermError(err?.message || "Failed to load payment terms");
    } finally {
      setPaymentTermLoading(false);
    }
  };

  const handleClosePaymentTerm = () => {
    if (paymentTermSaving) return;
    setPaymentTermOpen(false);
  };

  const handleRemovePaymentTermRow = (index) => {
    setPaymentTermRows((prev) => prev.filter((_, rowIndex) => rowIndex !== index));
  };
  const handleAddPaymentTermRow = () => {
    setPaymentTermAddOpen(true);
  };

  const handleSelectPaymentTerm = (value) => {
    setPaymentTermAddValue(value);
    const next = paymentTermOptions.find(
      (option) => String(option.term) === String(value),
    );
    if (!next) return;
    setPaymentTermRows((prev) => [...prev, next]);
    setPaymentTermAddOpen(false);
    setPaymentTermAddValue("");
  };

  const handlePaymentTermDateChange = (index, value) => {
    setPaymentTermRows((prev) =>
      prev.map((row, rowIndex) =>
        rowIndex === index ? { ...row, dueDate: value } : row,
      ),
    );
  };

  const handleSavePaymentTerm = async () => {
    if (!projectIdentifier) return;
    setPaymentTermSaving(true);
    setPaymentTermError("");
    try {
      const cleanedRows = paymentTermRows
        .map((row) => ({
          term: String(row.term || "").trim(),
          percentage:
            row.percentage === "" || row.percentage === null
              ? null
              : Number(row.percentage),
          dueDate: row.dueDate || null,
          isDefault: false,
        }))
        .filter((row) => row.term || row.percentage !== null);

      const defaultRows = paymentTermDefaults.map((entry) => ({
        term: entry?.term || "Default",
        percentage:
          entry?.percentage === "" || entry?.percentage === null
            ? null
            : Number(entry?.percentage),
        dueDate: entry?.dueDate || null,
        isDefault: true,
      }));

      const payload = [...cleanedRows, ...defaultRows];
      await updateProject(projectIdentifier, { paymentTerm: payload });
      setProject((prev) => {
        if (!prev) return prev;
        if (prev.attributes) {
          return {
            ...prev,
            attributes: {
              ...prev.attributes,
              paymentTerm: payload,
            },
          };
        }
        return { ...prev, paymentTerm: payload };
      });
      setPaymentTermOpen(false);
    } catch (err) {
      setPaymentTermError(err?.message || "Failed to save payment terms");
    } finally {
      setPaymentTermSaving(false);
    }
  };

  const handleSelectContractList = async (value) => {
    setSelectedContractListId(value);
    setSelectedContractContent([]);
    setContractError("");

    const listRecord =
      contractLists.find((item) => String(item?.id) === String(value)) || null;
    const attrs = listRecord?.attributes || listRecord || {};
    const listName =
      attrs?.name ||
      attrs?.title ||
      attrs?.label ||
      `Contract ${listRecord?.id || ""}`;
    setSelectedContractListName(listName);

    const relation =
      attrs?.contractItem?.data ||
      attrs?.contractItem ||
      listRecord?.contractItem?.data ||
      listRecord?.contractItem ||
      null;
    const rawRelation =
      relation?.documentId ||
      relation?.attributes?.documentId ||
      relation?.id ||
      relation?.attributes?.id ||
      relation ||
      "";
    const isNumeric = /^\d+$/.test(String(rawRelation));

    if (!rawRelation) {
      setContractError("No contract linked to this list.");
      return;
    }

    setContractLoading(true);
    try {
      const data = await fetchContracts({
        populate: "*",
        searchParams: isNumeric
          ? { "filters[id][$eq]": String(rawRelation) }
          : { "filters[documentId][$eq]": String(rawRelation) },
      });
      const record = data?.data?.[0] || data?.[0] || null;
      if (!record) {
        throw new Error("Contract not found for selected list");
      }
      const contractAttrs = record?.attributes || record || {};
      const nextItems = Array.isArray(contractAttrs?.content)
        ? contractAttrs.content
        : Array.isArray(contractAttrs?.items)
          ? contractAttrs.items
          : [];
      setSelectedContractContent(nextItems);
    } catch (err) {
      setContractError(err?.message || "Failed to load contract content");
    } finally {
      setContractLoading(false);
    }
  };

  const handleSaveContract = async () => {
    if (!projectIdentifier) return;
    try {
      await updateProject(projectIdentifier, {
        contractItem: selectedContractContent,
      });
      setProject((prev) => {
        if (!prev) return prev;
        if (prev?.attributes) {
          return {
            ...prev,
            attributes: {
              ...prev.attributes,
              contractItem: selectedContractContent,
            },
          };
        }
        return { ...prev, contractItem: selectedContractContent };
      });
      handleCloseContract();
    } catch (err) {
      setContractError(err?.message || "Failed to save contract");
    }
  };

  const renderContractPreview = () => {
    if (!selectedContractContent.length) {
      return (
        <EmptyState minHeight={140} icon={<DescriptionOutlinedIcon sx={{ fontSize: 36, opacity: 0.8 }} />}>
          No contract items to preview.
        </EmptyState>
      );
    }
    return (
      <ol style={{ margin: 0, paddingLeft: 18 }}>
        {selectedContractContent.map((item, index) => (
          <li key={item.id || index}>
            <Typography variant="body2">
              {item.text || "Untitled item"}
            </Typography>
            {Array.isArray(item.subItems) && item.subItems.length > 0 ? (
              <ol type="a" style={{ margin: 0, paddingLeft: 18 }}>
                {item.subItems.map((sub, subIndex) => (
                  <li key={sub.id || subIndex}>
                    <Typography variant="body2">
                      {sub.text || "Untitled sub item"}
                    </Typography>
                    {Array.isArray(sub.notes) && sub.notes.length > 0 ? (
                      <ul style={{ margin: 0, paddingLeft: 18 }}>
                        {sub.notes.map((note, noteIndex) => (
                          <li key={note.id || noteIndex}>
                            <Typography variant="body2">
                              {note.text || "Note"}
                            </Typography>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                ))}
              </ol>
            ) : null}
          </li>
        ))}
      </ol>
    );
  };

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError("");

    fetchProjects({
      populate: "*",
      searchParams: {
        "filters[projectID][$eq]": projectId,
      },
    })
      .then((res) => {
        if (!isMounted) return;
        const list = Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res)
            ? res
            : [];
        const record = list[0] || null;
        setProject(record);

        const recordAttrs = record?.attributes || record || {};
        setProjectDescription(recordAttrs?.projectDescription || "");
        setDescriptionError("");
        const currentProjectId =
          recordAttrs?.projectID || record?.projectID || projectId || "";
        const projectBase = splitProjectVersion(currentProjectId).base;
        if (!projectBase) {
          setProjectVersionOptions([]);
          return;
        }

        fetchProjects({
          populate: "*",
          searchParams: {
            "sort[0]": "projectID:asc",
          },
        })
          .then((allRes) => {
            if (!isMounted) return;
            const allList = Array.isArray(allRes?.data)
              ? allRes.data
              : Array.isArray(allRes)
                ? allRes
                : [];
            const versions = allList
              .map((item) => {
                const attrs = item?.attributes || item || {};
                const id = attrs?.projectID || item?.projectID || "";
                const parsed = splitProjectVersion(id);
                return {
                  id,
                  version: parsed.version,
                  base: parsed.base,
                };
              })
              .filter((item) => item.base === projectBase && item.id)
              .sort((a, b) => {
                const versionA = Number.isFinite(a.version) ? a.version : -1;
                const versionB = Number.isFinite(b.version) ? b.version : -1;
                return versionA - versionB;
              });
            setProjectVersionOptions(versions);
          })
          .catch(() => {
            if (!isMounted) return;
            setProjectVersionOptions([]);
          });
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err?.message || "Failed to load project details");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [projectId]);

  useEffect(() => {
    if (activeItemTab > projectItemSections.length - 1) {
      setActiveItemTab(0);
    }
  }, [activeItemTab, projectItemSections.length]);

  return (
    <div className="mainPageLayout">
      <Header />
      <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
        <AppMenu />
        <div
          style={{
            padding: "1rem",
            flex: 1,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div className="mainPage" style={{ padding: "1rem", gap: "0.75rem" }}>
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
              <>
                <div
                  style={{
                    borderRadius: 12,
                    padding: 12,
                    paddingTop: 0,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 8,
                      border: 0,
                    }}
                  >
                    <Typography variant="h5" sx={{ fontSize: "1,5rem" }}>
                      Project: {headingId} - {customerName}
                      {isArchived ? (
                        <span
                          style={{
                            marginLeft: 8,
                            color: "#9f2f2f",
                            fontSize: "0.95rem",
                          }}
                        >
                          (Archived)
                        </span>
                      ) : isSuspended ? (
                        <span
                          style={{
                            marginLeft: 8,
                            color: "#9a9a9a",
                            fontSize: "0.95rem",
                          }}
                        >
                          (Suspended)
                        </span>
                      ) : null}
                    </Typography>
                    <div style={{ display: "flex", gap: 16, opacity: 0.9 }}>
                      {projectVersionOptions.length > 1 ? (
                        <FormControl
                          size="small"
                          sx={{
                            minWidth: 140,
                            "& .MuiOutlinedInput-root": { height: 32 },
                          }}
                        >
                          <Select
                            value={headingId}
                            onChange={(event) => {
                              const nextProjectId = event.target.value;
                              if (
                                nextProjectId &&
                                String(nextProjectId) !== String(headingId)
                              ) {
                                navigate(
                                  `/projects/details/${encodeURIComponent(nextProjectId)}`,
                                );
                              }
                            }}
                          >
                            {projectVersionOptions.map((item) => (
                              <MenuItem key={item.id} value={item.id}>
                                {Number.isFinite(item.version)
                                  ? `Version ${item.version}`
                                  : item.id}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      ) : null}
                      <Button
                        variant="text"
                        size="small"
                        sx={{
                          textTransform: "none",
                          minWidth: "auto",
                          p: 0,
                          color: "#fff",
                          opacity: isSuspended ? 0.5 : 1,
                          pointerEvents: isSuspended ? "none" : "auto",
                        }}
                        onClick={handleOpenMargin}
                      >
                        Margin Control
                      </Button>
                      <Button
                        variant="text"
                        size="small"
                        sx={{
                          textTransform: "none",
                          minWidth: "auto",
                          p: 0,
                          color: "#fff",
                          opacity: isSuspended ? 0.5 : 1,
                          pointerEvents: isSuspended ? "none" : "auto",
                        }}
                        onClick={handleOpenPaymentTerm}
                      >
                        Payment Term
                      </Button>
                      <Button
                        variant="text"
                        size="small"
                        sx={{
                          textTransform: "none",
                          minWidth: "auto",
                          p: 0,
                          color: "#fff",
                          opacity: isSuspended ? 0.5 : 1,
                          pointerEvents: isSuspended ? "none" : "auto",
                        }}
                        onClick={handleOpenUploadMenu}
                      >
                        Upload
                      </Button>
                      <Menu
                        anchorEl={uploadAnchorEl}
                        open={Boolean(uploadAnchorEl)}
                        onClose={handleCloseUploadMenu}
                        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                        transformOrigin={{ vertical: "top", horizontal: "right" }}
                      >
                        <MenuItem onClick={handleOpenPaymentUpload}>
                          <ReceiptLongIcon fontSize="small" />
                          <span style={{ marginLeft: 8 }}>Payment</span>
                        </MenuItem>
                        <MenuItem onClick={handleOpenDocumentUpload}>
                          <DescriptionOutlinedIcon fontSize="small" />
                          <span style={{ marginLeft: 8 }}>Document</span>
                        </MenuItem>
                      </Menu>
                      <Button
                        variant="text"
                        size="small"
                        sx={{
                          textTransform: "none",
                          minWidth: "auto",
                          p: 0,
                          color: "#fff",
                          opacity: isSuspended ? 0.5 : 1,
                          pointerEvents: isSuspended ? "none" : "auto",
                        }}
                        onClick={handleOpenContract}
                      >
                        Remark
                      </Button>
                      <Button
                        variant="text"
                        size="small"
                        sx={{
                          textTransform: "none",
                          minWidth: "auto",
                          p: 0,
                          color: "#fff",
                          opacity: isSuspended ? 0.5 : 1,
                          pointerEvents: isSuspended ? "none" : "auto",
                        }}
                        onClick={handleOpenCreateMenu}
                      >
                        Create
                      </Button>
                      <Menu
                        anchorEl={createAnchorEl}
                        open={Boolean(createAnchorEl)}
                        onClose={handleCloseCreateMenu}
                        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                        transformOrigin={{ vertical: "top", horizontal: "right" }}
                      >
                        <MenuItem onClick={() => handleCreateFromCurrentProject("duplicate")}>
                          <ContentCopyOutlinedIcon fontSize="small" />
                          <span style={{ marginLeft: 8 }}>Duplicate Project</span>
                        </MenuItem>
                        <MenuItem onClick={() => handleCreateFromCurrentProject("fresh")}>
                          <NoteAddOutlinedIcon fontSize="small" />
                          <span style={{ marginLeft: 8 }}>New As New Project</span>
                        </MenuItem>
                        <MenuItem onClick={() => handleCreateFromCurrentProject("clone")}>
                          <LayersOutlinedIcon fontSize="small" />
                          <span style={{ marginLeft: 8 }}>Clone Project</span>
                        </MenuItem>
                      </Menu>
                      <Button
                        variant="text"
                        size="small"
                        sx={{
                          textTransform: "none",
                          minWidth: "auto",
                          p: 0,
                          color: "#fff",
                          opacity: isSuspended ? 0.5 : 1,
                          pointerEvents: isSuspended ? "none" : "auto",
                        }}
                        onClick={handleOpenDownloadMenu}
                      >
                        Download
                      </Button>
                      <Menu
                        anchorEl={downloadAnchorEl}
                        open={Boolean(downloadAnchorEl)}
                        onClose={handleCloseDownloadMenu}
                        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                        transformOrigin={{ vertical: "top", horizontal: "right" }}
                      >
                        {downloadOptions.map((option) => (
                          <MenuItem
                            key={option.id}
                            onClick={() => handleDownloadOption(option)}
                          >
                            {option.icon}
                            <span style={{ marginLeft: 8 }}>
                              {option.label}
                            </span>
                          </MenuItem>
                        ))}
                        {!downloadOptions.length ? (
                          <MenuItem disabled>No downloads available</MenuItem>
                        ) : null}
                      </Menu>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1.2fr 1fr",
                      gap: 12,
                    }}
                  >
                    <div
                      style={{
                        perspective: 1200,
                        minHeight: 190,
                      }}
                    >
                      <div
                        style={{
                          position: "relative",
                          width: "100%",
                          height: "100%",
                          minHeight: 190,
                          transformStyle: "preserve-3d",
                          transition: "transform 0.6s ease",
                          transform: descriptionFlipped
                            ? "rotateY(180deg)"
                            : "rotateY(0deg)",
                        }}
                      >
                        <div
                          style={{
                            position: "absolute",
                            inset: 0,
                            border: "1px solid #333",
                            borderRadius: 8,
                            padding: 12,
                            backgroundColor: "#171717",
                            backfaceVisibility: "hidden",
                            WebkitBackfaceVisibility: "hidden",
                            display: "flex",
                            flexDirection: "column",
                          }}
                        >
                          <div
                            style={{
                              display: "grid",
                              gridTemplateColumns: "1fr 1fr",
                              columnGap: 12,
                              padding: 6,
                              flex: 1,
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                flexDirection: "column",
                                gap: 4,
                              }}
                            >
                              <Typography sx={{ lineHeight: 1.3 }}>
                                Organization :{" "}
                                <span style={{ color: "#a0a0a0" }}>
                                  {organizationName}
                                </span>
                              </Typography>
                              <Typography sx={{ lineHeight: 1.3 }}>
                                Address :{" "}
                                <span style={{ color: "#a0a0a0" }}>
                                  {addressText}
                                </span>
                              </Typography>
                              <Typography sx={{ lineHeight: 1.3 }}>
                                Agent :{" "}
                                <span style={{ color: "#a0a0a0" }}>
                                  {agentName}
                                </span>
                              </Typography>
                            </div>
                            <div
                              style={{
                                display: "flex",
                                flexDirection: "column",
                                gap: 4,
                              }}
                            >
                              <Typography sx={{ lineHeight: 1.3 }}>
                                Contact :{" "}
                                <span style={{ color: "#a0a0a0" }}>
                                  {contactName}
                                </span>
                              </Typography>
                              <Typography sx={{ lineHeight: 1.3 }}>
                                Date Created :{" "}
                                <span style={{ color: "#a0a0a0" }}>
                                  {dateCreatedText}
                                </span>
                              </Typography>
                              <Typography sx={{ lineHeight: 1.3 }}>
                                Date Started :{" "}
                                <span style={{ color: "#a0a0a0" }}>
                                  {dateStartedText}
                                </span>
                              </Typography>
                            </div>
                          </div>
                          <FlipDots
                            flipped={descriptionFlipped}
                            onChange={setDescriptionFlipped}
                          />
                        </div>

                        <div
                          style={{
                            position: "absolute",
                            inset: 0,
                            border: "1px solid #333",
                            borderRadius: 8,
                            padding: 12,
                            backgroundColor: "#171717",
                            backfaceVisibility: "hidden",
                            WebkitBackfaceVisibility: "hidden",
                            transform: "rotateY(180deg)",
                            display: "flex",
                            flexDirection: "column",
                            gap: 8,
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                            }}
                          >
                            <Typography variant="subtitle2">
                              Project Description
                            </Typography>
                            <IconButton
                              size="small"
                              aria-label="Save project description"
                              title="Save description"
                              onClick={handleSaveDescription}
                              disabled={
                                isArchived || isSuspended || descriptionSaving
                              }
                              sx={{
                                color: "#fff",
                                "&.Mui-disabled": {
                                  color: "rgba(255, 255, 255, 0.45)",
                                },
                              }}
                            >
                              {descriptionSaving ? (
                                <CircularProgress size={18} />
                              ) : (
                                <SaveOutlinedIcon fontSize="small" />
                              )}
                            </IconButton>
                          </div>
                          <TextField
                            placeholder="Add a description for this project..."
                            value={projectDescription}
                            onChange={(event) => {
                              setProjectDescription(event.target.value);
                              if (descriptionError) setDescriptionError("");
                            }}
                            multiline
                            fullWidth
                            disabled={isArchived || isSuspended || descriptionSaving}
                            sx={{
                              flex: 1,
                              minHeight: 0,
                              "& .MuiInputBase-root": {
                                height: "100%",
                                alignItems: "flex-start",
                              },
                              "& textarea": {
                                height: "100% !important",
                                overflowY: "auto !important",
                              },
                            }}
                          />
                          {descriptionError ? (
                            <Alert severity="error">{descriptionError}</Alert>
                          ) : null}
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "center",
                              marginTop: "auto",
                            }}
                          >
                            <FlipDots
                              flipped={descriptionFlipped}
                              onChange={setDescriptionFlipped}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 10,
                        padding: 25,
                        paddingRight: 0,
                      }}
                    >
                      <div
                        style={{
                          border: "1px solid #4a4a4a",
                          borderRadius: 999,
                          display: "flex",
                          overflow: "hidden",
                          alignSelf: "center",
                        }}
                      >
                        {STATUS_FLOW.map((status, index) =>
                          (() => {
                            const isPassed = index <= currentStatusIndex;
                            const isCurrent = index === currentStatusIndex;
                            return (
                              <Button
                                key={status}
                                size="small"
                                onClick={() => handleStatusClick(status)}
                                sx={{
                                  borderRadius: 0,
                                  textTransform: "none",
                                  color: isPassed ? "#111" : "#ddd",
                                  backgroundColor: isPassed
                                    ? "#9f2f2f"
                                    : "transparent",
                                  "&:hover": {
                                    backgroundColor: isPassed
                                      ? "#9f2f2f"
                                      : "#1e1e1e",
                                  },
                                  justifyContent: "center",
                                  px: 1.5,
                                  width: 124,
                                  minWidth: 124,
                                  position: "relative",
                                  opacity: isSuspended ? 0.5 : 1,
                                  pointerEvents: isSuspended ? "none" : "auto",
                                  ...(isCurrent
                                    ? {
                                        borderTopRightRadius: "999px",
                                        borderBottomRightRadius: "999px",
                                      }
                                    : {}),
                                }}
                              >
                                <span>{status}</span>
                                {index < STATUS_FLOW.length - 1 ? (
                                  <PlayArrowRoundedIcon
                                    sx={{
                                      fontSize: 13,
                                      opacity: 0.8,
                                      position: "absolute",
                                      right: 6,
                                      top: "50%",
                                      transform: "translateY(-50%)",
                                    }}
                                  />
                                ) : null}
                              </Button>
                            );
                          })(),
                        )}
                      </div>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 12,
                        }}
                      >
                        <Metric
                          label="Total Discount:"
                          value={metrics.discountText}
                        />
                        <Metric
                          label="Quote Subtotal:"
                          value={metrics.quoteSubtotalText}
                        />
                        <Metric
                          label="Target Cost:"
                          value={metrics.targetCostText}
                        />
                        <Metric
                          label="Actual Cost:"
                          value={metrics.actualCostText}
                        />
                        <Metric
                          label="Project Margin"
                          value={metrics.marginText}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "0.9fr 2.7fr",
                    gap: 12,
                    flex: 1,
                    minHeight: 0,
                  }}
                >
                  <div
                    style={{
                      borderRadius: 8,
                      padding: 8,
                      paddingTop: 0,
                      display: "flex",
                      flexDirection: "column",
                      minHeight: 0,
                    }}
                  >
                    <Typography variant="h6" sx={{ mb: 1 }}>
                      Project Logs
                    </Typography>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        flex: 1,
                        backgroundColor: "#171717",
                        padding: 12,
                        borderRadius: 12,
                        border: "1px solid #333",
                        minHeight: 0,
                      }}
                    >
                      <div
                        style={{
                          borderRadius: 8,
                          padding: 10,
                          flex: 1,
                          minHeight: 0,
                          overflowY: "auto",
                        }}
                      >
                        {projectLogLoading ? (
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "center",
                              padding: 12,
                            }}
                          >
                            <CircularProgress size={20} />
                          </div>
                        ) : projectLogError ? (
                          <Alert severity="error" sx={{ mb: 1 }}>
                            {projectLogError}
                          </Alert>
                        ) : projectLogs.length ? (
                          projectLogs.map((log, index) => {
                            const attrs = log?.attributes || log || {};
                            return (
                              <div key={log?.id || `${attrs?.timestamp}-${index}`}>
                                <Typography
                                  variant="caption"
                                  sx={{
                                    color: resolveOwnerColor(attrs?.owner),
                                    opacity: 0.9,
                                  }}
                                >
                                  {attrs?.owner || "Owner"}
                                </Typography>
                                <Typography variant="body2" sx={{ mb: 0.5 }}>
                                  {renderLogMessage(attrs?.message || "-")}
                                </Typography>
                                <Typography variant="caption" sx={{ opacity: 0.55 }}>
                                  {formatLogTimestamp(attrs?.timestamp)}
                                </Typography>
                                {index < projectLogs.length - 1 ? (
                                  <Divider sx={{ my: 1, borderColor: "#303030" }} />
                                ) : null}
                              </div>
                            );
                          })
                        ) : (
                          <EmptyState minHeight={120} icon={<DescriptionOutlinedIcon sx={{ fontSize: 34, opacity: 0.8 }} />}>
                            No logs yet.
                          </EmptyState>
                        )}
                      </div>
                      <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
                        <TextField
                          placeholder="Write a message..."
                          size="small"
                          fullWidth
                          value={projectLogMessage}
                          onChange={(e) => setProjectLogMessage(e.target.value)}
                          disabled={isSuspended}
                          sx={{
                            "& .MuiOutlinedInput-root": {
                              backgroundColor: "#101010",
                            },
                          }}
                        />
                        <Button
                          variant="contained"
                          sx={{ minWidth: 42, borderRadius: 999 }}
                          onClick={handleAddProjectLog}
                          disabled={isSuspended}
                        >
                          +
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      borderRadius: 12,
                      padding: 0,
                      display: "flex",
                      flexDirection: "column",
                      minHeight: 0,
                    }}
                  >
                    <div
                      style={{
                        padding: 8,
                        paddingTop: 0,
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                      }}
                    >
                      <Typography variant="h6">Project Items</Typography>
                      <AddCircleOutlineIcon
                        sx={{
                          fontSize: 18,
                          opacity: isSuspended ? 0.5 : 0.9,
                          cursor: isSuspended ? "not-allowed" : "pointer",
                          pointerEvents: isSuspended ? "none" : "auto",
                        }}
                        onClick={handleOpenProjectItemsEditor}
                      />
                    </div>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "220px 1fr",
                        flex: 1,
                        minHeight: 0,
                        border: "1px solid #343434",
                        borderRadius: 12,
                      }}
                    >
                      {!hasProjectItems ? (
                        <Box sx={{ gridColumn: "1 / span 2" }}>
                          <EmptyState
                            minHeight={320}
                            icon={<NoteAddOutlinedIcon sx={{ fontSize: 42, opacity: 0.8 }} />}
                            action={<Button variant="contained" size="small" onClick={handleOpenProjectItemsEditor}>Add Item</Button>}
                          >
                            Please add items list
                          </EmptyState>
                        </Box>
                      ) : (
                        <>
                          <div
                            style={{
                              borderRight: "1px solid #2f2f2f",
                              padding: 8,
                              display: "flex",
                              flexDirection: "column",
                              gap: 8,
                            }}
                          >
                            {projectItemSections.map((section, index) => (
                              <Button
                                key={`${section.label}-${index}`}
                                size="small"
                                onClick={() => setActiveItemTab(index)}
                                sx={{
                                  justifyContent: "flex-start",
                                  textTransform: "none",
                                  borderRadius: 999,
                                  px: 1.25,
                                  py: 0.25,
                                  minWidth: 200,
                                  color:
                                    index === activeItemTab ? "#111" : "#ddd",
                                  backgroundColor:
                                    index === activeItemTab
                                      ? "#9f2f2f"
                                      : "transparent",
                                  "&:hover": {
                                    backgroundColor:
                                      index === activeItemTab
                                        ? "#9f2f2f"
                                        : "#1e1e1e",
                                  },
                                }}
                              >
                                {section.label}
                              </Button>
                            ))}
                          </div>
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              minHeight: 0,
                            }}
                          >
                            <div
                              style={{
                                flex: 1,
                                minHeight: 0,
                                overflow: "auto",
                              }}
                            >
                              <Table size="small">
                                <TableHead>
                                  <TableRow>
                                    <TableCell>Job Order</TableCell>
                                    <TableCell></TableCell>
                                    <TableCell>Price</TableCell>
                                    <TableCell>Quantity</TableCell>
                                    <TableCell>Amount</TableCell>
                                  </TableRow>
                                </TableHead>
                                <TableBody>
                                  {currentRows.length === 0 ? (
                                    <TableRow>
                                      <TableCell colSpan={5}>
                                        <EmptyState minHeight={120} icon={<DescriptionOutlinedIcon sx={{ fontSize: 34, opacity: 0.8 }} />}>
                                          No rows in this tab
                                        </EmptyState>
                                      </TableCell>
                                    </TableRow>
                                  ) : (
                                    currentRows.map((row, index) => (
                                      <TableRow
                                        key={`${activeItemTab}-${index}`}
                                      >
                                        <TableCell>
                                          {row?.jobOrder ||
                                            row?.job_order ||
                                            row?.description ||
                                            row?.item ||
                                            "-"}
                                        </TableCell>
                                        <TableCell>
                                          {row?.area || "-"}
                                        </TableCell>
                                        <TableCell>
                                          {row?.newCost ||
                                            row?.new_cost ||
                                            row?.unitPrice ||
                                            row?.unit_price ||
                                            "-"}
                                        </TableCell>
                                        <TableCell>
                                          {row?.quantity ?? "-"}
                                        </TableCell>
                                        <TableCell>
                                          {row?.amount ?? "-"}
                                        </TableCell>
                                      </TableRow>
                                    ))
                                  )}
                                </TableBody>
                              </Table>
                            </div>
                            <div
                              style={{
                                padding: 12,
                                borderTop: "1px solid #2f2f2f",
                                display: "flex",
                                justifyContent: "flex-end",
                                gap: 16,
                              }}
                            >
                              <Typography variant="body2">
                                Subtotal: <b>{subtotalAmount.toFixed(2)}</b>
                              </Typography>
                              <Typography variant="body2">
                                Discount: <b>{metrics.discountText}</b>
                              </Typography>
                              <Typography variant="h6">
                                Total Cost: {formatRm(discountedTotal)}
                              </Typography>
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      <Dialog
        open={contractOpen}
        onClose={handleCloseContract}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { maxWidth: 520 } }}
      >
        <DialogTitle>Remark</DialogTitle>
        <DialogContent dividers>
          <FormControl fullWidth margin="normal" size="small">
            <InputLabel id="contract-list-label">Remark List</InputLabel>
            <Select
              labelId="contract-list-label"
              value={selectedContractListId}
              label="Remark List"
              onChange={(e) => handleSelectContractList(e.target.value)}
            >
              {contractLists.map((item) => {
                const attrs = item?.attributes || item || {};
                const name =
                  attrs?.name ||
                  attrs?.title ||
                  attrs?.label ||
                  `Contract ${item?.id || ""}`;
                return (
                  <MenuItem key={item?.id || name} value={item?.id || ""}>
                    {name}
                  </MenuItem>
                );
              })}
            </Select>
          </FormControl>
          {contractLoading ? (
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                padding: "1rem",
              }}
            >
              <CircularProgress size={24} />
            </div>
          ) : contractError ? (
            <Alert severity="error">{contractError}</Alert>
          ) : selectedContractListId || selectedContractContent.length ? (
            <div style={{ paddingTop: 8 }}>
              <Typography variant="subtitle1" sx={{ mb: 1 }}>
                {selectedContractListName || "Preview"}
              </Typography>
              {renderContractPreview()}
            </div>
          ) : null}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseContract}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSaveContract}
            disabled={!selectedContractListId}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={marginOpen}
        onClose={handleCloseMargin}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle>Margin Control</DialogTitle>
        <DialogContent dividers>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Category</TableCell>
                <TableCell>Subtotal</TableCell>
                <TableCell>Target Margin</TableCell>
                <TableCell>Target Cost</TableCell>
                <TableCell>Actual Cost</TableCell>
                <TableCell>Final Margin</TableCell>
                <TableCell>Final Profit</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {marginControlRows.length ? (
                marginControlRows.map((row, index) => {
                  const actualOverride = marginActualCosts[index];
                  const hasActualOverride =
                    actualOverride !== undefined &&
                    actualOverride !== null &&
                    actualOverride !== "";
                  const actualCostValue = hasActualOverride
                    ? toNumber(actualOverride)
                    : row.targetCost;
                  const finalMargin =
                    row.discountedSubtotal > 0
                      ? ((row.discountedSubtotal - actualCostValue) / row.discountedSubtotal) *
                        100
                      : 0;
                  const finalProfit = row.discountedSubtotal - actualCostValue;

                  return (
                  <TableRow key={`margin-row-${index}`}>
                    <TableCell>{row.category}</TableCell>
                    <TableCell>{formatRm(row.subtotal)}</TableCell>
                    <TableCell>{row.targetMargin.toFixed(2)}%</TableCell>
                    <TableCell>{formatRm(row.targetCost)}</TableCell>
                    <TableCell>
                      <TextField
                        value={hasActualOverride ? actualOverride : ""}
                        onChange={(e) =>
                          handleMarginActualChange(index, e.target.value)
                        }
                        placeholder={formatRm(row.targetCost)}
                        size="small"
                        type="number"
                        inputProps={{ step: "0.01" }}
                      />
                    </TableCell>
                    <TableCell>{finalMargin.toFixed(2)}%</TableCell>
                    <TableCell>{formatRm(finalProfit)}</TableCell>
                  </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={7}>
                    <EmptyState minHeight={120} icon={<AssessmentOutlinedIcon sx={{ fontSize: 34, opacity: 0.8 }} />}>
                      No data yet
                    </EmptyState>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <div
            style={{
              marginTop: 12,
              display: "flex",
              justifyContent: "flex-end",
              gap: 12,
              padding: "10px 12px",
              borderRadius: 10,
              border: "1px solid rgba(255,255,255,0.12)",
              background: "rgba(255,255,255,0.04)",
            }}
          >
            <div style={{ textAlign: "right", minWidth: 170 }}>
              <Typography variant="caption" sx={{ opacity: 0.75 }}>
                Total Actual Cost
              </Typography>
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                {formatRm(marginControlSummary.totalActualCost)}
              </Typography>
            </div>
            <div
              style={{
                width: 1,
                background: "rgba(255,255,255,0.16)",
                alignSelf: "stretch",
              }}
            />
            <div style={{ textAlign: "right", minWidth: 180 }}>
              <Typography variant="caption" sx={{ opacity: 0.75 }}>
                Total Final Profit
              </Typography>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                  color:
                    marginControlSummary.totalFinalProfit >= 0
                      ? "#3ddc84"
                      : "#ff6b6b",
                }}
              >
                {formatRm(marginControlSummary.totalFinalProfit)}
              </Typography>
            </div>
            <div
              style={{
                width: 1,
                background: "rgba(255,255,255,0.16)",
                alignSelf: "stretch",
              }}
            />
            <div style={{ textAlign: "right", minWidth: 170 }}>
              <Typography variant="caption" sx={{ opacity: 0.75 }}>
                Total Project Margin
              </Typography>
              <Typography
                variant="h6"
                sx={{
                  fontWeight: 700,
                  color:
                    marginControlSummary.totalProjectMargin >= 0
                      ? "#3ddc84"
                      : "#ff6b6b",
                }}
              >
                {marginControlSummary.totalProjectMargin.toFixed(2)}%
              </Typography>
            </div>
          </div>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseMargin} disabled={marginSaving}>
            Close
          </Button>
          <Button
            variant="contained"
            onClick={handleSaveMargin}
            disabled={marginSaving}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={paymentTermOpen}
        onClose={handleClosePaymentTerm}
        maxWidth="md"
        fullWidth
        PaperProps={{
          sx: {
            width: "80vw",
            maxWidth: "80vw",
          },
        }}
      >
        <DialogTitle>Payment Term</DialogTitle>
        <DialogContent dividers>
          {paymentTermLoading ? (
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                padding: "1rem 0",
              }}
            >
              <CircularProgress size={24} />
            </div>
          ) : paymentTermError ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              {paymentTermError}
            </Alert>
          ) : null}
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Term</TableCell>
                <TableCell>Percentage</TableCell>
                <TableCell>Date</TableCell>
                <TableCell align="right">Action</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {paymentTermRows.map((row, index) => (
                <TableRow key={`payment-row-${index}`}>
                  <TableCell>{row.term || "-"}</TableCell>
                  <TableCell>
                    {row.percentage === "" || row.percentage === null
                      ? "-"
                      : row.percentage}
                  </TableCell>
                  <TableCell>
                    <TextField
                      size="small"
                      type="date"
                      value={row.dueDate || ""}
                      onChange={(e) =>
                        handlePaymentTermDateChange(index, e.target.value)
                      }
                      inputProps={{ min: "2000-01-01" }}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <IconButton
                      size="small"
                      onClick={() => handleRemovePaymentTermRow(index)}
                      disabled={paymentTermLoading}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
              <TableRow>
                {paymentTermAddOpen ? (
                  <>
                    <TableCell colSpan={3}>
                      <FormControl size="small" fullWidth>
                        <Select
                          value={paymentTermAddValue}
                          displayEmpty
                          onChange={(e) =>
                            handleSelectPaymentTerm(e.target.value)
                          }
                          disabled={paymentTermLoading}
                          sx={{
                            "& .MuiSelect-select": {
                              whiteSpace: "normal",
                              wordBreak: "break-word",
                              lineHeight: 1.35,
                              py: 1,
                            },
                          }}
                          MenuProps={{
                            PaperProps: {
                              sx: {
                                maxWidth: "70vw",
                              },
                            },
                          }}
                        >
                          <MenuItem
                            value=""
                            disabled
                            sx={{ whiteSpace: "normal", wordBreak: "break-word" }}
                          >
                            Add payment term
                          </MenuItem>
                          {paymentTermOptions
                            .filter(
                              (option) =>
                                !paymentTermRows.some(
                                  (row) =>
                                    String(row.term) === String(option.term),
                                ),
                            )
                            .map((option) => (
                              <MenuItem
                                key={option.term}
                                value={option.term}
                                sx={{ whiteSpace: "normal", wordBreak: "break-word" }}
                              >
                                {option.term}
                              </MenuItem>
                            ))}
                        </Select>
                      </FormControl>
                    </TableCell>
                    <TableCell />
                  </>
                ) : (
                  <TableCell colSpan={4} align="center">
                    <IconButton
                      size="small"
                      onClick={handleAddPaymentTermRow}
                      disabled={paymentTermLoading}
                    >
                      <AddCircleOutlineIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                )}
              </TableRow>
              {paymentTermDefaults.map((entry, index) => (
                <TableRow key={`payment-default-${index}`}>
                  <TableCell>{(entry.term || "Default") + " (Default)"}</TableCell>
                  <TableCell>
                    {entry.percentage === null || entry.percentage === ""
                      ? "-"
                      : entry.percentage}
                  </TableCell>
                  <TableCell>{entry.dueDate || "-"}</TableCell>
                  <TableCell align="right" />
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClosePaymentTerm} disabled={paymentTermSaving}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSavePaymentTerm}
            disabled={paymentTermSaving || paymentTermLoading}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={paymentUploadOpen}
        onClose={handleClosePaymentUpload}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Payment Upload</DialogTitle>
        <DialogContent dividers>
          {paymentUploadError ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              {paymentUploadError}
            </Alert>
          ) : null}
          <FormControl fullWidth margin="normal" size="small">
            <InputLabel id="payment-upload-term-label">Payment Term</InputLabel>
            <Select
              labelId="payment-upload-term-label"
              value={paymentUploadTerm}
              label="Payment Term"
              onChange={(e) => setPaymentUploadTerm(e.target.value)}
            >
              {paymentUploadOptions.map((option) => (
                <MenuItem key={option.id} value={option.name}>
                  {option.name}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <Button component="label" variant="outlined" sx={{ mt: 1 }}>
            Upload Receipt
            <input
              type="file"
              hidden
              accept="image/*"
              onChange={(e) => setPaymentUploadReceipt(e.target.files?.[0] || null)}
            />
          </Button>
          {paymentUploadReceipt ? (
            <Typography variant="caption" sx={{ ml: 1 }}>
              {paymentUploadReceipt.name}
            </Typography>
          ) : null}
          <TextField
            fullWidth
            margin="normal"
            label="Amount"
            type="number"
            inputProps={{ step: "0.01" }}
            value={paymentUploadAmount}
            onChange={(e) => setPaymentUploadAmount(e.target.value)}
          />
          <TextField
            fullWidth
            margin="normal"
            label="Comment"
            multiline
            minRows={4}
            value={paymentUploadComment}
            onChange={(e) => setPaymentUploadComment(e.target.value)}
            sx={{
              "& .MuiOutlinedInput-root": {
                height: "auto",
                alignItems: "flex-start",
              },
            }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClosePaymentUpload} disabled={paymentUploadSaving}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSavePaymentUpload}
            disabled={paymentUploadSaving}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>
      <Dialog
        open={documentUploadOpen}
        onClose={handleCloseDocumentUpload}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Document Upload</DialogTitle>
        <DialogContent dividers>
          {documentUploadError ? (
            <Alert severity="error" sx={{ mb: 2 }}>
              {documentUploadError}
            </Alert>
          ) : null}
          <Button component="label" variant="outlined" sx={{ mt: 1 }}>
            Upload Document
            <input
              type="file"
              hidden
              accept=".pdf,.png,.jpg,.jpeg,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv"
              onChange={(e) => setDocumentUploadFile(e.target.files?.[0] || null)}
            />
          </Button>
          {documentUploadFile ? (
            <Typography variant="caption" sx={{ ml: 1 }}>
              {documentUploadFile.name}
            </Typography>
          ) : null}
          <TextField
            fullWidth
            margin="normal"
            label="Comment"
            multiline
            minRows={4}
            value={documentUploadComment}
            onChange={(e) => setDocumentUploadComment(e.target.value)}
            sx={{
              "& .MuiOutlinedInput-root": {
                height: "auto",
                alignItems: "flex-start",
              },
            }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDocumentUpload} disabled={documentUploadSaving}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleSaveDocumentUpload}
            disabled={documentUploadSaving}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
}

export default ProjectDetails;

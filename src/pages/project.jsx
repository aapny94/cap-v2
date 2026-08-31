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
  ListItemIcon,
  ListItemText,
  Menu as MuiMenu,
  MenuItem,
  Paper,
  Select,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import ArchiveOutlinedIcon from "@mui/icons-material/ArchiveOutlined";
import BlockOutlinedIcon from "@mui/icons-material/BlockOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import ManageAccountsOutlinedIcon from "@mui/icons-material/ManageAccountsOutlined";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import NoteAddOutlinedIcon from "@mui/icons-material/NoteAddOutlined";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";
import FolderOpenOutlinedIcon from "@mui/icons-material/FolderOpenOutlined";
import PauseCircleOutlineIcon from "@mui/icons-material/PauseCircleOutline";
import LayersOutlinedIcon from "@mui/icons-material/LayersOutlined";
import { useNavigate } from "react-router-dom";
import Header from "../component/header";
import Menu from "../component/menu";
import EmptyState from "../component/emptyState";
import { createProject, deleteProject, fetchProjects, updateProject } from "../api/projectApi";
import { createProjectLog } from "../api/projectLogsApi";
import { createAlert } from "../api/alertApi";
import { fetchCustomerById, updateCustomer } from "../api/customerApi";
import { fetchUsers } from "../api/userApi";

const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "app_token";

function formatDateTime(value) {
  if (!value || value === "-") return "-";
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

function Project() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [menuAnchorEl, setMenuAnchorEl] = useState(null);
  const [activeProject, setActiveProject] = useState(null);
  const [activeTab, setActiveTab] = useState("all");
  const [reassignOpen, setReassignOpen] = useState(false);
  const [reassignProject, setReassignProject] = useState(null);
  const [reassignUsers, setReassignUsers] = useState([]);
  const [selectedAgentId, setSelectedAgentId] = useState("");
  const [loadingReassignUsers, setLoadingReassignUsers] = useState(false);
  const [versionMenuAnchorEl, setVersionMenuAnchorEl] = useState(null);
  const [versionMenuRows, setVersionMenuRows] = useState([]);

  const sessionUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem(`${TOKEN_KEY}_user`) || "null");
    } catch {
      return null;
    }
  }, []);

  const sessionUserId = sessionUser?.id ?? sessionUser?.documentId ?? null;
  const roleValue =
    sessionUser?.UserRole || sessionUser?.userRole || sessionUser?.userrole || "";
  const normalizedRole = String(roleValue).toLowerCase();
  const canSeeAllProjects =
    normalizedRole === "admin" || normalizedRole === "webmin";

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError("");

    fetchProjects({ populate: "*" })
      .then((res) => {
        if (!isMounted) return;
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        setProjects(list);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err?.message || "Failed to load projects");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const tableRows = useMemo(() => {
    const normalized = projects.map((row) => {
      const attrs = row?.attributes || row || {};
      const parsedProjectVersion = splitProjectVersion(
        attrs?.projectID ?? row?.projectID ?? "",
      );
      const relation =
        attrs?.users_permissions_user?.data ||
        attrs?.users_permissions_user ||
        row?.users_permissions_user?.data ||
        row?.users_permissions_user ||
        null;
      const relationAttrs = relation?.attributes || relation || {};
      const ownerId =
        relation?.id ||
        relationAttrs?.id ||
        relation?.documentId ||
        relationAttrs?.documentId ||
        null;

      return {
        id: row?.id || "",
        documentId: row?.documentId || attrs?.documentId || "",
        projectID: attrs?.projectID ?? row?.projectID ?? "-",
        projectDescription:
          attrs?.projectDescription ?? row?.projectDescription ?? "-",
        customer:
          attrs?.customer_crm?.name ||
          attrs?.customer_crm?.data?.attributes?.name ||
          attrs?.customer_crm?.data?.name ||
          "-",
        status: attrs?.projectStatus ?? row?.projectStatus ?? "-",
        validity: String(attrs?.projectValidity ?? row?.projectValidity ?? "Active"),
        dateCreated: formatDateTime(attrs?.dateCreated ?? row?.dateCreated ?? "-"),
        ownerName:
          relationAttrs?.name || relationAttrs?.username || "Unknown",
        ownerIdRaw:
          relation?.id ||
          relationAttrs?.id ||
          relation?.documentId ||
          relationAttrs?.documentId ||
          "",
        ownerId,
        customerIdRaw:
          attrs?.customer_crm?.data?.documentId ||
          attrs?.customer_crm?.documentId ||
          attrs?.customer_crm?.data?.id ||
          attrs?.customer_crm?.id ||
          "",
        projectIdBase: parsedProjectVersion.base || "",
        projectVersion: parsedProjectVersion.version,
      };
    });

    if (canSeeAllProjects) return normalized;
    return normalized.filter(
      (item) => sessionUserId && String(item.ownerId) === String(sessionUserId),
    );
  }, [projects, canSeeAllProjects, sessionUserId]);

  const latestVersionRows = useMemo(() => {
    const byBase = new Map();
    tableRows.forEach((row) => {
      const baseKey = row.projectIdBase || row.projectID || String(row.id);
      if (!byBase.has(baseKey)) byBase.set(baseKey, []);
      byBase.get(baseKey).push(row);
    });

    return Array.from(byBase.values()).map((groupRows) => {
      const latest = [...groupRows].sort((a, b) => {
        const versionA =
          Number.isFinite(a.projectVersion) && a.projectVersion !== null
            ? a.projectVersion
            : -1;
        const versionB =
          Number.isFinite(b.projectVersion) && b.projectVersion !== null
            ? b.projectVersion
            : -1;
        if (versionA !== versionB) return versionB - versionA;
        return 0;
      })[0];

      const versions = [...groupRows].sort((a, b) => {
        const versionA =
          Number.isFinite(a.projectVersion) && a.projectVersion !== null
            ? a.projectVersion
            : -1;
        const versionB =
          Number.isFinite(b.projectVersion) && b.projectVersion !== null
            ? b.projectVersion
            : -1;
        return versionA - versionB;
      });

      return {
        ...latest,
        versions,
      };
    });
  }, [tableRows]);

  const visibleRows = useMemo(() => {
    const archivedRows = latestVersionRows.filter(
      (row) => String(row.validity).toLowerCase() === "archived",
    );
    const activeRows = latestVersionRows.filter(
      (row) => String(row.validity).toLowerCase() !== "archived",
    );

    const sortSuspendedLast = (rows) =>
      [...rows].sort((a, b) => {
        const aSuspended = String(a.validity).toLowerCase() === "suspended";
        const bSuspended = String(b.validity).toLowerCase() === "suspended";
        if (aSuspended === bSuspended) return 0;
        return aSuspended ? 1 : -1;
      });

    if (activeTab === "archive") return sortSuspendedLast(archivedRows);
    return sortSuspendedLast(activeRows);
  }, [latestVersionRows, activeTab]);

  const projectSummary = useMemo(
    () => ({
      total: latestVersionRows.length,
      active: latestVersionRows.filter(
        (row) => String(row.validity).toLowerCase() === "active",
      ).length,
      suspended: latestVersionRows.filter(
        (row) => String(row.validity).toLowerCase() === "suspended",
      ).length,
      archived: latestVersionRows.filter(
        (row) => String(row.validity).toLowerCase() === "archived",
      ).length,
    }),
    [latestVersionRows],
  );

  const menuOpen = Boolean(menuAnchorEl);
  const activeProjectIsSuspended =
    String(activeProject?.validity || "").toLowerCase() === "suspended";
  const canManageSuspend = canSeeAllProjects;
  const currentAgentIdentifier = sessionUser?.documentId || sessionUser?.id || "";

  const getProjectIdBase = (projectId) => {
    const raw = String(projectId || "").trim();
    const match = raw.match(/^(.*)-V(\d+)$/i);
    if (match) {
      return {
        base: match[1],
        version: Number(match[2]),
      };
    }
    return { base: raw, version: 0 };
  };

  function splitProjectVersion(projectId) {
    const raw = String(projectId || "").trim();
    const match = raw.match(/^(.*)-V(\d+)$/i);
    if (!match) return { base: raw, version: null };
    return { base: match[1], version: Number(match[2]) };
  }

  const getNextVersionedProjectId = (sourceProjectId) => {
    const { base } = getProjectIdBase(sourceProjectId);
    if (!base) return "";
    const maxVersion = projects.reduce((max, project) => {
      const attrs = project?.attributes || project || {};
      const candidate = String(attrs?.projectID || project?.projectID || "");
      const candidateMatch = candidate.match(/^(.*)-V(\d+)$/i);
      if (!candidateMatch) return max;
      if (candidateMatch[1] !== base) return max;
      const numericVersion = Number(candidateMatch[2]);
      if (!Number.isFinite(numericVersion)) return max;
      return Math.max(max, numericVersion);
    }, 0);
    return `${base}-V${maxVersion + 1}`;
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
      // ignore customer share updates; project creation should still proceed
    }
  };

  const handleCreateFromProject = async (mode = "duplicate") => {
    if (!activeProject) return;
    try {
      const source = projects.find(
        (item) => String(item?.id) === String(activeProject.id),
      );
      const sourceAttrs = source?.attributes || source || {};
      const sourceProjectId = sourceAttrs?.projectID || activeProject.projectID || "";
      const displayName =
        sessionUser?.name ||
        sessionUser?.username ||
        sessionUser?.user?.name ||
        sessionUser?.user?.username ||
        "User";
      const nextProjectID =
        mode === "clone"
          ? buildNewProjectId(
              displayName,
              projects.map((item) => {
                const itemAttrs = item?.attributes || item || {};
                return itemAttrs?.projectID || item?.projectID || "";
              }),
            )
          : getNextVersionedProjectId(sourceProjectId);
      if (!nextProjectID) {
        throw new Error("Unable to generate project ID");
      }
      const customerIdentifier =
        sourceAttrs?.customer_crm?.documentId ||
        sourceAttrs?.customer_crm?.data?.documentId ||
        sourceAttrs?.customer_crm?.id ||
        sourceAttrs?.customer_crm?.data?.id ||
        activeProject.customerIdRaw ||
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
        projectItem: cloneValue(sourceAttrs?.projectItem, []),
        projectStatus: "Created",
        discount: toNullableNumber(sourceAttrs?.discount, 0),
        actualCost: toNullableNumber(sourceAttrs?.actualCost, 0),
        targetCost: toNullableNumber(sourceAttrs?.targetCost, 0),
        quoteSubtotal: toNullableNumber(sourceAttrs?.quoteSubtotal, 0),
        projectValidity: sourceAttrs?.projectValidity ?? "Active",
        paymentTerm: cloneValue(sourceAttrs?.paymentTerm, []),
        contractItem: cloneValue(sourceAttrs?.contractItem, []),
        marginData: cloneValue(sourceAttrs?.marginData, {}),
        projectDescription: sourceAttrs?.projectDescription ?? "",
        contractDate: sourceAttrs?.contractDate ?? null,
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
      const customerName = sourceAttrs?.customer_crm?.name || activeProject?.customer || "Customer";

      try {
        await createProjectLog({
          owner: "System Update",
          message: `${displayName} has created a project for ${customerName}. (${nextProjectID})`,
          timestamp: new Date().toISOString(),
          project: createdProjectIdentifier,
        });
      } catch {
        // avoid blocking project creation if log fails
      }

      setProjects((prev) => [...prev, created]);
      await ensureCustomerSharedWithCurrentUser(customerIdentifier);
      handleCloseMenu();
      navigate(`/projects/details/${encodeURIComponent(nextProjectID)}`);
    } catch (err) {
      setError(err?.message || "Failed to create project version");
      handleCloseMenu();
    }
  };

  const handleOpenMenu = (event, row) => {
    event.stopPropagation();
    setMenuAnchorEl(event.currentTarget);
    setActiveProject(row);
  };

  const handleCloseMenu = () => {
    setMenuAnchorEl(null);
    setActiveProject(null);
  };

  const handleOpenVersionMenu = (event, row) => {
    event.stopPropagation();
    setVersionMenuAnchorEl(event.currentTarget);
    setVersionMenuRows(Array.isArray(row?.versions) ? row.versions : []);
  };

  const handleCloseVersionMenu = () => {
    setVersionMenuAnchorEl(null);
    setVersionMenuRows([]);
  };

  const handleOpenVersionRow = (row) => {
    handleCloseVersionMenu();
    navigate(
      `/projects/details/${encodeURIComponent(
        row?.projectID !== "-" ? row.projectID : row.id,
      )}`,
    );
  };

  const loadAssignableUsers = async () => {
    setLoadingReassignUsers(true);
    try {
      const usersRes = await fetchUsers({ populate: "*", allowUnprivileged: true });
      const list = Array.isArray(usersRes) ? usersRes : usersRes?.data || [];
      const normalized = list.map((user) => ({
        id: user?.id ?? user?.documentId ?? "",
        documentId: user?.documentId || "",
        label: user?.name || user?.username || `User ${user?.id ?? ""}`,
      }));
      setReassignUsers(normalized);
    } catch {
      // Fallback to users seen in loaded project relations.
      const dedup = new Map();
      tableRows.forEach((row) => {
        if (!row.ownerIdRaw) return;
        dedup.set(String(row.ownerIdRaw), {
          id: row.ownerIdRaw,
          documentId: "",
          label: row.ownerName || `User ${row.ownerIdRaw}`,
        });
      });
      setReassignUsers(Array.from(dedup.values()));
    } finally {
      setLoadingReassignUsers(false);
    }
  };

  const handleOpenReassign = async () => {
    if (!activeProject) return;
    setReassignProject(activeProject);
    setSelectedAgentId(String(activeProject.ownerIdRaw || ""));
    setReassignOpen(true);
    await loadAssignableUsers();
    handleCloseMenu();
  };

  const handleCloseReassign = () => {
    setReassignOpen(false);
    setSelectedAgentId("");
    setReassignProject(null);
  };

  const handleConfirmReassign = async () => {
    if (!reassignProject || !selectedAgentId) return;
    try {
      await updateProject(reassignProject.documentId || reassignProject.id, {
        users_permissions_user: selectedAgentId,
      });
      const selectedUser = reassignUsers.find(
        (user) => String(user.documentId || user.id) === String(selectedAgentId),
      );
      const displayName =
        sessionUser?.name ||
        sessionUser?.username ||
        sessionUser?.user?.name ||
        sessionUser?.user?.username ||
        "User";
      const projectIdText =
        reassignProject?.projectID ||
        reassignProject?.projectId ||
        reassignProject?.attributes?.projectID ||
        reassignProject?.attributes?.projectId ||
        "Project";
      const previousAgentName = reassignProject?.ownerName || "previous user";
      const previousAgentId =
        reassignProject?.ownerIdRaw ||
        reassignProject?.ownerId ||
        reassignProject?.attributes?.ownerIdRaw ||
        reassignProject?.attributes?.ownerId ||
        null;
      const agentLabel = selectedUser?.label || "Agent";
      try {
        await createProjectLog({
          owner: "System Update",
          message: `${displayName} has reassigned ${projectIdText} to ${agentLabel}.`,
          timestamp: new Date().toISOString(),
          project:
            reassignProject?.documentId ||
            reassignProject?.attributes?.documentId ||
            reassignProject?.id ||
            reassignProject?.attributes?.id,
        });
      } catch (err) {
        console.error("reassign project log failed", err);
      }
      if (previousAgentId && String(previousAgentId) !== String(selectedAgentId)) {
        try {
          if (reassignProject?.customerIdRaw) {
            const customerRes = await fetchCustomerById(reassignProject.customerIdRaw, {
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
            const nextShared = Array.from(
              new Set([...existingShared, selectedAgentId, previousAgentId].filter(Boolean)),
            );
            await updateCustomer(reassignProject.customerIdRaw, {
              users_permissions_users: nextShared,
            });
          }
          await createAlert({
            message: `${displayName} has assigned ${projectIdText} to you. This project was previously assigned to ${previousAgentName}.`,
            timestamp: new Date().toISOString(),
            users_permissions_user: selectedAgentId,
            notify: true,
          });
          await createAlert({
            message: `Your project ${projectIdText} has been reassigned to ${agentLabel} by ${displayName}.`,
            timestamp: new Date().toISOString(),
            users_permissions_user: previousAgentId,
            notify: true,
          });
        } catch {
          // ignore alert failures
        }
      }
      const updatedRelation = selectedUser
        ? {
            data: {
              id: selectedUser.id,
              documentId: selectedUser.documentId,
              attributes: {
                name: selectedUser.label,
                username: selectedUser.label,
              },
            },
          }
        : selectedAgentId;
      setProjects((prev) =>
        prev.map((item) => {
          if (String(item?.id) !== String(reassignProject.id)) return item;
          if (item?.attributes) {
            return {
              ...item,
              attributes: {
                ...item.attributes,
                users_permissions_user: updatedRelation,
              },
            };
          }
          return {
            ...item,
            users_permissions_user: updatedRelation,
          };
        }),
      );
      handleCloseReassign();
    } catch (err) {
      setError(err?.message || "Failed to reassign agent");
    }
  };

  const handleDelete = async () => {
    if (!activeProject) return;
    try {
      await deleteProject(activeProject.documentId || activeProject.id);
      setProjects((prev) =>
        prev.filter((item) => String(item?.id) !== String(activeProject.id)),
      );
    } catch (err) {
      setError(err?.message || "Failed to delete project");
    } finally {
      handleCloseMenu();
    }
  };

  const handleMarkValidity = async (nextValidity) => {
    if (!activeProject) return;
    try {
      const normalizedValidity = String(nextValidity).toLowerCase();
      const activeProjectBase = splitProjectVersion(activeProject?.projectID || "").base;

      const targets =
        normalizedValidity === "archived" && activeProjectBase
          ? projects.filter((item) => {
              const attrs = item?.attributes || item || {};
              const projectId = attrs?.projectID || item?.projectID || "";
              return splitProjectVersion(projectId).base === activeProjectBase;
            })
          : projects.filter((item) => String(item?.id) === String(activeProject.id));

      await Promise.all(
        targets.map((item) =>
          updateProject(
            item?.documentId ||
              item?.attributes?.documentId ||
              item?.id ||
              item?.attributes?.id,
            {
              projectValidity: nextValidity,
            },
          ),
        ),
      );
      const ownerName = "System Update";
      const displayName =
        sessionUser?.name ||
        sessionUser?.username ||
        sessionUser?.user?.name ||
        sessionUser?.user?.username ||
        "User";
      const projectIdText =
        activeProject?.projectID ||
        activeProject?.projectId ||
        activeProject?.attributes?.projectID ||
        activeProject?.attributes?.projectId ||
        "Project";
      const verb = String(nextValidity).toLowerCase() === "suspended"
        ? "has suspended"
        : "has unsuspended";
      const logMessage = `${displayName} ${verb} ${projectIdText}.`;
      try {
        await createProjectLog({
          owner: ownerName,
          message: logMessage,
          timestamp: new Date().toISOString(),
          project:
            activeProject?.documentId ||
            activeProject?.attributes?.documentId ||
            activeProject?.id ||
            activeProject?.attributes?.id,
        });
      } catch {
        // ignore log failures
      }
      if (normalizedValidity === "suspended" || normalizedValidity === "active") {
        const ownerId =
          activeProject?.ownerIdRaw ||
          activeProject?.ownerId ||
          activeProject?.attributes?.ownerIdRaw ||
          activeProject?.attributes?.ownerId ||
          null;
        if (ownerId) {
          try {
            const alertAction =
              normalizedValidity === "suspended" ? "suspended" : "unsuspended";
            await createAlert({
              message: `Your project ${projectIdText} has been ${alertAction} by ${displayName}.`,
              timestamp: new Date().toISOString(),
              users_permissions_user: ownerId,
              notify: true,
            });
          } catch {
            // ignore alert failures
          }
        }
      }
      setProjects((prev) =>
        prev.map((item) => {
          const attrs = item?.attributes || item || {};
          const itemProjectId = attrs?.projectID || item?.projectID || "";
          const sameFamily =
            normalizedValidity === "archived" && activeProjectBase
              ? splitProjectVersion(itemProjectId).base === activeProjectBase
              : String(item?.id) === String(activeProject.id);
          if (!sameFamily) return item;
          if (item?.attributes) {
            return {
              ...item,
              attributes: {
                ...item.attributes,
                projectValidity: nextValidity,
              },
            };
          }
          return { ...attrs, projectValidity: nextValidity };
        }),
      );
    } catch (err) {
      setError(err?.message || `Failed to mark project as ${nextValidity}`);
    } finally {
      handleCloseMenu();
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
                    Project workspace
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 700, mt: -0.5 }}>
                    Projects
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#999", mt: 0.5 }}>
                    Track customers, project versions, agents, and progress.
                  </Typography>
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  flex: 1,
                  flexDirection: "column",
                  padding: "0.75rem 1rem 1rem",
                  gap: "1rem",
                  minHeight: 0,
                  overflow: "auto",
                }}
              >
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                    gap: "1rem",
                  }}
                >
                  {[
                    { label: "All projects", value: projectSummary.total, icon: <LayersOutlinedIcon />, color: "#90caf9" },
                    { label: "Active", value: projectSummary.active, icon: <FolderOpenOutlinedIcon />, color: "#9f2f2f" },
                    { label: "Suspended", value: projectSummary.suspended, icon: <PauseCircleOutlineIcon />, color: "#ff8a80" },
                    { label: "Archived", value: projectSummary.archived, icon: <ArchiveOutlinedIcon />, color: "#b0bec5" },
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
                          color: item.color,
                          backgroundColor: `${item.color}18`,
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
                </div>
                <div
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    minHeight: 520,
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
                      <Tabs
                        value={activeTab}
                        onChange={(_, next) => setActiveTab(next)}
                        sx={{
                          px: 1.5,
                          pt: 0.75,
                          borderBottom: "1px solid #292929",
                          "& .MuiTabs-indicator": { backgroundColor: "#9f2f2f" },
                        }}
                      >
                        <Tab value="all" label="All Projects" sx={{ textTransform: "none" }} />
                        <Tab value="archive" label="Archive" sx={{ textTransform: "none" }} />
                      </Tabs>
                    <TableContainer sx={{ flex: 1, overflow: "auto" }}>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>Project ID</TableCell>
                            <TableCell>Customer</TableCell>
                            <TableCell>Project Description</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell>Date Created</TableCell>
                            <TableCell align="center">Versions</TableCell>
                            {activeTab === "all" ? (
                              <TableCell align="right"></TableCell>
                            ) : null}
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {visibleRows.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={activeTab === "all" ? 7 : 6}>
                                <EmptyState minHeight={150} icon={<FolderOpenOutlinedIcon sx={{ fontSize: 38, opacity: 0.8 }} />}>
                                  No projects found
                                </EmptyState>
                              </TableCell>
                            </TableRow>
                          ) : (
                            visibleRows.map((row, index) => {
                              const isSuspended =
                                String(row.validity).toLowerCase() === "suspended";
                              return (
                              <TableRow
                                key={String(row.id) || String(index)}
                                hover
                                sx={{
                                  cursor: "pointer",
                                  ...(isSuspended
                                    ? {
                                        "& .MuiTableCell-root": {
                                          backgroundColor:
                                            "rgba(244, 67, 54, 0.13) !important",
                                        },
                                        "&:hover .MuiTableCell-root": {
                                          backgroundColor:
                                            "rgba(244, 67, 54, 0.18) !important",
                                        },
                                      }
                                    : {}),
                                }}
                                onClick={() =>
                                  navigate(
                                    `/projects/details/${encodeURIComponent(
                                      row.projectID !== "-" ? row.projectID : row.id,
                                    )}`,
                                  )
                                }
                              >
                                <TableCell>{row.projectID}</TableCell>
                                <TableCell>{row.customer}</TableCell>
                                <TableCell
                                  title={row.projectDescription || ""}
                                  sx={{
                                    maxWidth: 320,
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                  }}
                                >
                                  {row.projectDescription || "-"}
                                </TableCell>
                                <TableCell>
                                  <Chip
                                    size="small"
                                    label={row.status || "-"}
                                    sx={{
                                      minWidth: 76,
                                      backgroundColor: isSuspended
                                        ? "rgba(255, 138, 128, 0.12)"
                                        : "rgba(159, 47, 47, 0.12)",
                                      color: isSuspended ? "#ff8a80" : "#9f2f2f",
                                      border: `1px solid ${
                                        isSuspended
                                          ? "rgba(255, 138, 128, 0.25)"
                                          : "rgba(159, 47, 47, 0.22)"
                                      }`,
                                    }}
                                  />
                                </TableCell>
                                <TableCell>{row.dateCreated}</TableCell>
                                <TableCell align="center">
                                  <IconButton
                                    size="small"
                                    onClick={(e) => handleOpenVersionMenu(e, row)}
                                    aria-label="project versions"
                                  >
                                    <HistoryOutlinedIcon fontSize="small" />
                                  </IconButton>
                                </TableCell>
                                {activeTab === "all" ? (
                                  <TableCell align="right">
                                    <IconButton
                                      size="small"
                                      onClick={(e) => handleOpenMenu(e, row)}
                                      aria-label="project actions"
                                    >
                                      <MoreVertIcon fontSize="small" />
                                    </IconButton>
                                  </TableCell>
                                ) : null}
                              </TableRow>
                              );
                            })
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <MuiMenu anchorEl={menuAnchorEl} open={menuOpen} onClose={handleCloseMenu}>
        <MenuItem onClick={() => handleCreateFromProject("duplicate")}>
          <ListItemIcon>
            <ContentCopyOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Duplicate Project</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => handleCreateFromProject("fresh")}>
          <ListItemIcon>
            <NoteAddOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>New As New Project</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => handleCreateFromProject("clone")}>
          <ListItemIcon>
            <LayersOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Clone Project</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => handleMarkValidity("Archived")}>
          <ListItemIcon>
            <ArchiveOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Archive</ListItemText>
        </MenuItem>
        {canManageSuspend ? (
          <MenuItem
            onClick={() =>
              handleMarkValidity(activeProjectIsSuspended ? "Active" : "Suspended")
            }
          >
            <ListItemIcon>
              {activeProjectIsSuspended ? (
                <CheckCircleOutlineIcon fontSize="small" />
              ) : (
                <BlockOutlinedIcon fontSize="small" />
              )}
            </ListItemIcon>
            <ListItemText>
              {activeProjectIsSuspended ? "Unsuspend" : "Suspend"}
            </ListItemText>
          </MenuItem>
        ) : null}
        <MenuItem onClick={handleOpenReassign}>
          <ListItemIcon>
            <ManageAccountsOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Change Agent</ListItemText>
        </MenuItem>
        <MenuItem onClick={handleDelete}>
          <ListItemIcon>
            <DeleteOutlineIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Delete</ListItemText>
        </MenuItem>
      </MuiMenu>
      <MuiMenu
        anchorEl={versionMenuAnchorEl}
        open={Boolean(versionMenuAnchorEl)}
        onClose={handleCloseVersionMenu}
      >
        {versionMenuRows.length === 0 ? (
          <MenuItem disabled>No version found</MenuItem>
        ) : (
          versionMenuRows.map((row, index) => (
            <MenuItem
              key={`${row.documentId || row.id}-${index}`}
              onClick={() => handleOpenVersionRow(row)}
            >
              <ListItemText>
                {Number.isFinite(row.projectVersion)
                  ? `Version ${row.projectVersion}`
                  : row.projectID}
              </ListItemText>
            </MenuItem>
          ))
        )}
      </MuiMenu>
      <Dialog open={reassignOpen} onClose={handleCloseReassign} maxWidth="xs" fullWidth>
        <DialogTitle>Reassign Agent</DialogTitle>
        <DialogContent>
          <Select
            fullWidth
            size="small"
            value={selectedAgentId}
            onChange={(e) => setSelectedAgentId(e.target.value)}
            displayEmpty
            disabled={loadingReassignUsers}
          >
            <MenuItem value="">Select agent</MenuItem>
            {reassignUsers.map((user) => (
              <MenuItem key={String(user.id)} value={String(user.documentId || user.id)}>
                {user.label}
              </MenuItem>
            ))}
          </Select>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseReassign}>Cancel</Button>
          <Button variant="contained" onClick={handleConfirmReassign} disabled={!selectedAgentId}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

export default Project;

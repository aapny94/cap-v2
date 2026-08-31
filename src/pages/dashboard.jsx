import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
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
  Divider,
  IconButton,
  Paper,
  TableContainer,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
import CampaignOutlinedIcon from "@mui/icons-material/CampaignOutlined";
import FolderOpenOutlinedIcon from "@mui/icons-material/FolderOpenOutlined";
import NotificationsNoneOutlinedIcon from "@mui/icons-material/NotificationsNoneOutlined";
import Header from "../component/header";
import Menu from "../component/menu";
import EmptyState from "../component/emptyState";
import { fetchAnnouncements, createAnnouncement } from "../api/announcementApi";
import { fetchAlerts, updateAlert } from "../api/alertApi";
import { fetchProjects } from "../api/projectApi";

const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "app_token";

function Dashboard() {
  const navigate = useNavigate();
  const [announcements, setAnnouncements] = useState([]);
  const [announcementLoading, setAnnouncementLoading] = useState(false);
  const [announcementError, setAnnouncementError] = useState("");
  const [announcementOpen, setAnnouncementOpen] = useState(false);
  const [announcementSubject, setAnnouncementSubject] = useState("");
  const [announcementMessage, setAnnouncementMessage] = useState("");
  const [announcementSaving, setAnnouncementSaving] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const [alertsLoading, setAlertsLoading] = useState(false);
  const [alertsError, setAlertsError] = useState("");
  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [projectsError, setProjectsError] = useState("");
  const [dashboardFlipped, setDashboardFlipped] = useState(false);

  const sessionUser = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem(`${TOKEN_KEY}_user`) || "null");
    } catch {
      return null;
    }
  }, []);
  const sessionUserId = sessionUser?.documentId || sessionUser?.id || null;

  const formatDateTime = (value) => {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  };

  const extractProjectId = (message) => {
    const match = String(message || "").match(/CDS-[A-Z]{2}-[A-Z0-9]+-\d{4}-V\d+/i);
    return match ? match[0] : "";
  };

  useEffect(() => {
    let isMounted = true;
    setAnnouncementLoading(true);
    setAnnouncementError("");
    fetchAnnouncements({ populate: "*" })
      .then((res) => {
        if (!isMounted) return;
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        setAnnouncements(list);
      })
      .catch((err) => {
        if (!isMounted) return;
        setAnnouncementError(err?.message || "Failed to load announcements");
      })
      .finally(() => {
        if (isMounted) setAnnouncementLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!sessionUserId) return;
    let isMounted = true;
    setAlertsLoading(true);
    setAlertsError("");
    fetchAlerts({
      populate: "*",
      searchParams: {
        "filters[notify][$eq]": "true",
        "filters[users_permissions_user][documentId][$eq]": String(sessionUserId),
      },
    })
      .then((res) => {
        if (!isMounted) return;
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        setAlerts(list);
      })
      .catch((err) => {
        if (!isMounted) return;
        setAlertsError(err?.message || "Failed to load alerts");
      })
      .finally(() => {
        if (isMounted) setAlertsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [sessionUserId]);

  useEffect(() => {
    let isMounted = true;
    setProjectsLoading(true);
    setProjectsError("");
    fetchProjects({ populate: "*" })
      .then((res) => {
        if (!isMounted) return;
        const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        setProjects(list);
      })
      .catch((err) => {
        if (!isMounted) return;
        setProjectsError(err?.message || "Failed to load projects");
      })
      .finally(() => {
        if (isMounted) setProjectsLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  const visibleAnnouncements = useMemo(() => {
    const now = Date.now();
    const limit = 14 * 24 * 60 * 60 * 1000;
    return announcements
      .map((item) => item?.attributes || item || {})
      .filter((item) => {
        const timestamp = item?.timestamp || item?.createdAt;
        const date = new Date(timestamp || "");
        if (Number.isNaN(date.getTime())) return false;
        return now - date.getTime() <= limit;
      })
      .sort((a, b) => new Date(b.timestamp || b.createdAt) - new Date(a.timestamp || a.createdAt));
  }, [announcements]);

  const activeProjectRows = useMemo(() => {
    const normalized = projects
      .map((row) => {
        const attrs = row?.attributes || row || {};
        const customer = attrs?.customer_crm?.data?.attributes || attrs?.customer_crm || {};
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
        const status = String(attrs?.projectStatus || "").toLowerCase();
        return {
          id: row?.id || attrs?.id || "",
          projectID: attrs?.projectID || "-",
          status,
          customer: customer?.name || "-",
          customerEmail: customer?.email || "-",
          customerPhone: customer?.phone || "-",
          ownerName: relationAttrs?.name || relationAttrs?.username || "Unknown",
          ownerId,
          dateCreated: formatDateTime(attrs?.dateCreated),
        };
      })
      .filter((row) => row.status !== "end");
    const roleValue =
      sessionUser?.UserRole ||
      sessionUser?.userRole ||
      sessionUser?.userrole ||
      "";
    const normalizedRole = String(roleValue).toLowerCase();
    const canSeeAll = normalizedRole === "admin" || normalizedRole === "webmin";
    if (canSeeAll) return normalized;
    return normalized.filter(
      (row) => sessionUserId && String(row.ownerId) === String(sessionUserId),
    );
  }, [projects, sessionUser, sessionUserId]);

  const handleOpenAnnouncement = () => {
    setAnnouncementSubject("");
    setAnnouncementMessage("");
    setAnnouncementOpen(true);
  };

  const handleSaveAnnouncement = async () => {
    if (!announcementSubject.trim() || !announcementMessage.trim()) return;
    setAnnouncementSaving(true);
    try {
      const payload = {
        subject: announcementSubject.trim(),
        message: announcementMessage.trim(),
        timestamp: new Date().toISOString(),
        users_permissions_user: sessionUserId,
      };
      const res = await createAnnouncement(payload);
      const created = res?.data || res;
      setAnnouncements((prev) => [created, ...prev]);
      setAnnouncementOpen(false);
    } catch (err) {
      setAnnouncementError(err?.message || "Failed to create announcement");
    } finally {
      setAnnouncementSaving(false);
    }
  };

  const handleAcknowledgeAlert = async (alertItem) => {
    const identifier = alertItem?.documentId || alertItem?.id || null;
    if (!identifier) return;
    try {
      await updateAlert(identifier, { notify: false });
      setAlerts((prev) =>
        prev.filter(
          (item) =>
            String(item?.documentId || item?.id) !== String(identifier),
        ),
      );
    } catch (err) {
      setAlertsError(err?.message || "Failed to update alert");
    }
  };

  const handleViewAlert = (alertItem) => {
    const attrs = alertItem?.attributes || alertItem || {};
    const projectIdValue = extractProjectId(attrs?.message);
    if (!projectIdValue) return;
    navigate(`/projects/details/${encodeURIComponent(projectIdValue)}`);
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
                  "radial-gradient(circle at 85% -10%, rgba(159, 47, 47, 0.12), transparent 32%), #0a0a0a",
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
                  padding: "1.5rem 1.5rem 0.5rem",
                }}
              >
                <div>
                  <Typography
                    variant="overline"
                    sx={{ color: "#9f2f2f", letterSpacing: "0.16em" }}
                  >
                    Workspace overview
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 700, mt: -0.5 }}>
                    Welcome back{sessionUser?.name ? `, ${sessionUser.name}` : ""}
                  </Typography>
                  <Typography variant="body2" sx={{ color: "#999", mt: 0.5 }}>
                    Here is what needs your attention today.
                  </Typography>
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  flex: 10,
                  padding: "1rem",
                  gap: "1rem",
                  minHeight: 0,
                  overflow: "hidden",
                  overflowX: "hidden",
                }}
              >
                <div
                  style={{
                    flex: 1,
                    minHeight: 600,
                    position: "relative",
                    perspective: "1600px",
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      transformStyle: "preserve-3d",
                      transition: "transform 650ms cubic-bezier(0.2, 0.75, 0.25, 1)",
                      transform: dashboardFlipped
                        ? "rotateY(180deg)"
                        : "rotateY(0deg)",
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        backfaceVisibility: "hidden",
                        WebkitBackfaceVisibility: "hidden",
                        overflow: "hidden",
                      }}
                    >
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                    gridTemplateRows: "auto minmax(0, 1fr)",
                    gap: "1rem",
                    height: "100%",
                    minHeight: 0,
                  }}
                >
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                    gap: "1rem",
                    gridColumn: "1",
                    gridRow: "1",
                  }}
                >
                  {[
                    {
                      label: "Active projects",
                      value: activeProjectRows.length,
                      helper: "Projects currently in progress",
                      icon: <FolderOpenOutlinedIcon />,
                      color: "#9f2f2f",
                    },
                    {
                      label: "Pending alerts",
                      value: alerts.length,
                      helper: alerts.length ? "Updates awaiting acknowledgement" : "You are all caught up",
                      icon: <NotificationsNoneOutlinedIcon />,
                      color: "#ff8a80",
                    },
                    {
                      label: "Announcements",
                      value: visibleAnnouncements.length,
                      helper: "Published in the last 14 days",
                      icon: <CampaignOutlinedIcon />,
                      color: "#80cbc4",
                    },
                  ].map((metric) => (
                    <Paper
                      key={metric.label}
                      elevation={0}
                      sx={{
                        p: 1,
                        borderRadius: 3,
                        background: "linear-gradient(145deg, #191919, #121212)",
                        border: "1px solid #292929",
                        display: "flex",
                        alignItems: "center",
                        gap: 1.5,
                      }}
                    >
                      <Box
                        sx={{
                          height: 36,
                          width: 36,
                          borderRadius: 2.5,
                          display: "grid",
                          placeItems: "center",
                          color: metric.color,
                          backgroundColor: `${metric.color}18`,
                        }}
                      >
                        {metric.icon}
                      </Box>
                      <Box>
                        <Typography variant="caption" sx={{ color: "#aaa" }}>
                          {metric.label}
                        </Typography>
                        <Typography variant="h5" sx={{ fontWeight: 700, lineHeight: 1.15 }}>
                          {metric.value}
                        </Typography>
                        <Typography variant="caption" sx={{ color: "#777" }}>
                          {metric.helper}
                        </Typography>
                      </Box>
                    </Paper>
                  ))}
                </div>
                <div
                  style={{
                    display: "contents",
                  }}
                >
                  <Paper
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      padding: "1.25rem",
                      borderRadius: 20,
                      background: "linear-gradient(145deg, #181818, #121212)",
                      border: "1px solid #292929",
                      minHeight: 0,
                      gridColumn: "1",
                      gridRow: "2",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        marginBottom: 8,
                      }}
                    >
                      <CampaignOutlinedIcon sx={{ color: "#80cbc4" }} />
                      <Typography variant="h6" sx={{ fontWeight: 650 }}>
                        Announcements
                      </Typography>
                      <IconButton
                        size="small"
                        onClick={handleOpenAnnouncement}
                        sx={{ color: "#ffffff" }}
                      >
                        <AddCircleOutlineIcon sx={{ fontSize: 16 }} />
                      </IconButton>
                    </div>
                    <div style={{ flex: 1, overflowY: "auto" }}>
                      {announcementLoading ? (
                        <Box sx={{ display: "flex", justifyContent: "center", py: 2 }}>
                          <CircularProgress size={20} />
                        </Box>
                      ) : announcementError ? (
                        <Alert severity="error">{announcementError}</Alert>
                      ) : visibleAnnouncements.length ? (
                        visibleAnnouncements.map((item, index) => (
                          <div key={`${item?.subject}-${item?.timestamp}-${index}`}>
                            {(() => {
                              const userRel =
                                item?.users_permissions_user?.data ||
                                item?.users_permissions_user ||
                                null;
                              const userAttrs = userRel?.attributes || userRel || {};
                              const userName =
                                userAttrs?.name || userAttrs?.username || "User";
                              return (
                                <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
                                  {userName} - {item?.subject || "Announcement"}
                                </Typography>
                              );
                            })()}
                            <Typography variant="body2" sx={{ opacity: 0.85 }}>
                              {item?.message || "-"}
                            </Typography>
                            <Typography variant="caption" sx={{ opacity: 0.6 }}>
                              {formatDateTime(item?.timestamp || item?.createdAt)}
                            </Typography>
                            {index < visibleAnnouncements.length - 1 ? (
                              <Divider sx={{ my: 1, borderColor: "#2e2e2e" }} />
                            ) : null}
                          </div>
                        ))
                      ) : (
                        <EmptyState color="#80cbc4" icon={<CampaignOutlinedIcon sx={{ fontSize: 42, opacity: 0.8 }} />}>
                          No announcements yet.
                        </EmptyState>
                      )}
                    </div>
                  </Paper>
                  <Paper
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      borderRadius: 20,
                      background: "linear-gradient(145deg, #181818, #121212)",
                      border: "1px solid #292929",
                      padding: "1.25rem",
                      minHeight: 0,
                      gridColumn: "2",
                      gridRow: "1 / span 2",
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
                      <NotificationsNoneOutlinedIcon sx={{ color: "#ff8a80" }} />
                      <Typography variant="h6" sx={{ fontWeight: 650 }}>
                        Alerts
                      </Typography>
                    </Box>
                    <div style={{ flex: 1, overflowY: "auto", paddingRight: 10 }}>
                      {alertsLoading ? (
                        <Box sx={{ display: "flex", justifyContent: "center", py: 2 }}>
                          <CircularProgress size={20} />
                        </Box>
                      ) : alertsError ? (
                        <Alert severity="error">{alertsError}</Alert>
                      ) : alerts.length ? (
                        alerts.map((alertItem, index) => {
                          const attrs = alertItem?.attributes || alertItem || {};
                          const canView = Boolean(extractProjectId(attrs?.message));
                          return (
                            <div
                              key={`${alertItem?.id || alertItem?.documentId}-${index}`}
                              style={{
                                background: "rgba(255,255,255,0.025)",
                                border: "1px solid #303030",
                                borderLeft: "3px solid #ff8a80",
                                borderRadius: 14,
                                padding: "0.75rem",
                                marginBottom: 8,
                              }}
                            >
                              <Typography variant="caption" sx={{ opacity: 0.7 }}>
                                System Update - {formatDateTime(attrs?.timestamp)}
                              </Typography>
                              <Typography variant="body2" sx={{ my: 0.5 }}>
                                {attrs?.message || "-"}
                              </Typography>
                              <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                                <Button
                                  size="small"
                                  onClick={() => handleAcknowledgeAlert(alertItem)}
                                  sx={{ minWidth: 110 }}
                                >
                                  Acknowledge
                                </Button>
                                <Button
                                  size="small"
                                  onClick={() => handleViewAlert(alertItem)}
                                  disabled={!canView}
                                  sx={{
                                    minWidth: 70,
                                    color: "#9f2f2f",
                                    "&.Mui-disabled": { color: "#6b6b6b" },
                                  }}
                                >
                                  View
                                </Button>
                              </div>
                            </div>
                          );
                        })
                      ) : (
                        <EmptyState color="#ff8a80" icon={<NotificationsNoneOutlinedIcon sx={{ fontSize: 42, opacity: 0.8 }} />}>
                          No alerts yet.
                        </EmptyState>
                      )}
                    </div>
                  </Paper>
                </div>
                </div>
                    </div>

                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        backfaceVisibility: "hidden",
                        WebkitBackfaceVisibility: "hidden",
                        transform: "rotateY(180deg)",
                        overflow: "hidden",
                      }}
                    >

                <Paper
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    borderRadius: 20,
                    background: "linear-gradient(145deg, #181818, #111111)",
                    border: "1px solid #292929",
                    height: "100%",
                    minHeight: 0,
                    width: "100%",
                  }}
                >
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, p: "1.25rem" }}>
                    <FolderOpenOutlinedIcon sx={{ color: "#9f2f2f" }} />
                    <Typography variant="h6" sx={{ fontWeight: 650 }}>
                      Active Projects
                    </Typography>
                  </Box>
                  {projectsLoading ? (
                    <Box sx={{ display: "flex", justifyContent: "center", py: 2 }}>
                      <CircularProgress size={20} />
                    </Box>
                  ) : projectsError ? (
                    <Alert severity="error">{projectsError}</Alert>
                  ) : (
                    <TableContainer style={{ flex: 1, overflowY: "auto" }}>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>Project</TableCell>
                            <TableCell>Customer</TableCell>
                            <TableCell>Email</TableCell>
                            <TableCell>Phone</TableCell>
                            <TableCell>Agent</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell>Date Created</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {activeProjectRows.length ? (
                            activeProjectRows.map((row) => (
                              <TableRow
                                key={String(row.id)}
                                hover
                                sx={{ cursor: "pointer" }}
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
                                <TableCell>{row.customerEmail}</TableCell>
                                <TableCell>
                                  {row.customerPhone && row.customerPhone !== "-"
                                    ? `+60${row.customerPhone}`
                                    : "-"}
                                </TableCell>
                                <TableCell>{row.ownerName}</TableCell>
                                <TableCell>
                                  <Chip
                                    size="small"
                                    label={
                                      row.status
                                        ? row.status[0].toUpperCase() + row.status.slice(1)
                                        : "-"
                                    }
                                    sx={{
                                      minWidth: 76,
                                      backgroundColor: "rgba(159, 47, 47, 0.12)",
                                      color: "#9f2f2f",
                                      border: "1px solid rgba(159, 47, 47, 0.2)",
                                    }}
                                  />
                                </TableCell>
                                <TableCell>{row.dateCreated}</TableCell>
                              </TableRow>
                            ))
                          ) : (
                            <TableRow>
                              <TableCell colSpan={7}>
                                <EmptyState minHeight={150} icon={<FolderOpenOutlinedIcon sx={{ fontSize: 38, opacity: 0.8 }} />}>
                                  No active projects.
                                </EmptyState>
                              </TableCell>
                            </TableRow>
                          )}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  )}
                </Paper>
                    </div>
                  </div>
                </div>
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "center",
                    alignItems: "center",
                    gap: 1,
                    flex: "0 0 auto",
                    pb: 0.25,
                  }}
                >
                  {[false, true].map((flipped, index) => {
                    const active = dashboardFlipped === flipped;
                    return (
                      <IconButton
                        key={String(flipped)}
                        size="small"
                        aria-label={
                          flipped
                            ? "Show active projects"
                            : "Show dashboard overview"
                        }
                        onClick={() => setDashboardFlipped(flipped)}
                        sx={{ p: 0.5 }}
                      >
                        <Box
                          sx={{
                            width: active ? 22 : 8,
                            height: 8,
                            borderRadius: 999,
                            backgroundColor: active ? "#9f2f2f" : "#555",
                            transition: "all 220ms ease",
                          }}
                        />
                      </IconButton>
                    );
                  })}
                </Box>
              </div>
            </div>
          </div>
        </div>
      </div>
      <Dialog open={announcementOpen} onClose={() => setAnnouncementOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>New Announcement</DialogTitle>
        <DialogContent>
          <TextField
            margin="normal"
            label="Subject"
            fullWidth
            value={announcementSubject}
            onChange={(e) => setAnnouncementSubject(e.target.value)}
          />
          <TextField
            margin="normal"
            label="Message"
            fullWidth
            multiline
            minRows={4}
            value={announcementMessage}
            onChange={(e) => setAnnouncementMessage(e.target.value)}
            sx={{
              "& .MuiOutlinedInput-root": {
                height: "auto",
                alignItems: "flex-start",
              },
            }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAnnouncementOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={handleSaveAnnouncement} disabled={announcementSaving}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

export default Dashboard;

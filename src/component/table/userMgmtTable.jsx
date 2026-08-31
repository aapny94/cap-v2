import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import BlockOutlinedIcon from "@mui/icons-material/BlockOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import {
  deleteUser,
  fetchUsers,
  updateUserBlocked,
  updateUserRole,
} from "../../api/userApi";
import userDefault from "../../assets/userrDefault.jpg";

function isBannedUser(user) {
  return user?.status === "banned" || user?.blocked === true;
}

function UserMgmtTable({ refreshKey = 0, onSummaryChange }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [menuAnchorEl, setMenuAnchorEl] = useState(null);
  const [activeUserId, setActiveUserId] = useState(null);
  const [roleDialog, setRoleDialog] = useState(null);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError("");
    fetchUsers({ populate: "*" })
      .then((data) => {
        const list = Array.isArray(data) ? data : data?.data || [];
        if (isMounted) setUsers(list);
      })
      .catch((err) => {
        if (isMounted) setError(err?.message || "Failed to load users");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [refreshKey]);

  const activeUser = useMemo(
    () => users.find((u) => u.id === activeUserId) || null,
    [users, activeUserId],
  );
  const menuOpen = Boolean(menuAnchorEl);

  useEffect(() => {
    if (!onSummaryChange) return;
    onSummaryChange({
      total: users.length,
      active: users.filter((user) => !isBannedUser(user)).length,
      banned: users.filter(isBannedUser).length,
      admins: users.filter((user) =>
        ["admin", "webmin"].includes(String(user?.UserRole || "").toLowerCase()),
      ).length,
    });
  }, [users, onSummaryChange]);

  const handleOpenMenu = (event, userId) => {
    setMenuAnchorEl(event.currentTarget);
    setActiveUserId(userId);
  };

  const handleCloseMenu = () => {
    setMenuAnchorEl(null);
    setActiveUserId(null);
  };

  const handleToggleBan = async () => {
    if (!activeUser) return;
    const nextBlocked = !isBannedUser(activeUser);
    try {
      await updateUserBlocked(activeUser.id, nextBlocked);
      setUsers((prev) =>
        prev.map((u) =>
          u.id === activeUser.id ? { ...u, blocked: nextBlocked } : u,
        ),
      );
    } catch (err) {
      setError(err?.message || "Failed to update user status");
    } finally {
      handleCloseMenu();
    }
  };

  const handleDelete = async () => {
    if (!activeUser) return;
    try {
      await deleteUser(activeUser.id);
      setUsers((prev) => prev.filter((u) => u.id !== activeUser.id));
    } catch (err) {
      setError(err?.message || "Failed to delete user");
    } finally {
      handleCloseMenu();
    }
  };

  const handleRoleChange = (user, newRole) => {
    if (!user || user.UserRole === newRole) return;
    setRoleDialog({
      userId: user.id,
      username: user.username || "this user",
      previousRole: user.UserRole || "Agents",
      nextRole: newRole,
    });
  };

  const handleCancelRoleChange = () => {
    setRoleDialog(null);
  };

  const handleConfirmRoleChange = async () => {
    if (!roleDialog) return;
    try {
      await updateUserRole(roleDialog.userId, roleDialog.nextRole);
      setUsers((prev) =>
        prev.map((u) =>
          u.id === roleDialog.userId
            ? { ...u, UserRole: roleDialog.nextRole }
            : u,
        ),
      );
    } catch (err) {
      setError(err?.message || "Failed to update user role");
    } finally {
      setRoleDialog(null);
    }
  };

  if (loading) {
    return (
      <Paper sx={{ p: 3, display: "flex", justifyContent: "center" }}>
        <CircularProgress size={28} />
      </Paper>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 2 }}>
        {error}
      </Alert>
    );
  }

  const baseUrl = import.meta.env.VITE_STRAPI_URL || "";

  return (
    <div style={{ flex: 1, minHeight: 520, display: "flex" }}>
      <TableContainer
        component={Paper}
        sx={{
          flex: 1,
          overflow: "auto",
          borderRadius: 3,
          border: "1px solid #292929",
          background: "linear-gradient(145deg, #181818, #111111)",
        }}
      >
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>
                <Typography variant="subtitle2"></Typography>
              </TableCell>
              <TableCell>
                <Typography variant="subtitle2">Username</Typography>
              </TableCell>
              <TableCell>
                <Typography variant="subtitle2">Email</Typography>
              </TableCell>
              <TableCell>
                <Typography variant="subtitle2">Name</Typography>
              </TableCell>
              <TableCell>
                <Typography variant="subtitle2">Phone</Typography>
              </TableCell>
              <TableCell>
                <Typography variant="subtitle2">UserRole</Typography>
              </TableCell>
              <TableCell align="right">
                <Typography variant="subtitle2"></Typography>
              </TableCell>
            </TableRow>
          </TableHead>

          <TableBody>
            {users.map((user) => {
              const banned = isBannedUser(user);
              const rawAvatarUrl =
                user?.avatar?.url ||
                user?.avatar?.data?.attributes?.url ||
                user?.avatar?.data?.url ||
                user?.avatar?.[0]?.url ||
                user?.avatar?.data?.[0]?.attributes?.url ||
                user?.avatar?.data?.[0]?.url ||
                "";
              const avatarUrl = rawAvatarUrl
                ? /^https?:\/\//i.test(rawAvatarUrl)
                  ? rawAvatarUrl
                  : `${baseUrl}${rawAvatarUrl}`
                : userDefault;
              return (
                <TableRow
                  key={user.id}
                  sx={{
                    ...(banned
                      ? {
                          "& .MuiTableCell-root": {
                            backgroundColor: "rgba(244, 67, 54, 0.13) !important",
                          },
                          "&:hover": {
                            "& .MuiTableCell-root": {
                              backgroundColor: "rgba(244, 67, 54, 0.18) !important",
                            },
                          },
                        }
                      : {}),
                  }}
                >
                  <TableCell sx={{ width: 64 }}>
                    <img
                      src={avatarUrl}
                      alt=""
                      style={{
                        width: "2.25rem",
                        height: "2.25rem",
                        borderRadius: "50%",
                        objectFit: "cover",
                        border: "2px solid rgba(159, 47, 47, 0.35)",
                      }}
                    />
                  </TableCell>
                  <TableCell>{user.username || "-"}</TableCell>
                  <TableCell>{user.email || "-"}</TableCell>
                  <TableCell>{user.name || "-"}</TableCell>
                  <TableCell>{user.phone ? `+60${user.phone}` : "-"}</TableCell>
                  <TableCell sx={{ width: 160 }}>
                    <Select
                      size="small"
                      fullWidth
                      value={user.UserRole || "Agents"}
                      onChange={(e) => handleRoleChange(user, e.target.value)}
                    >
                      <MenuItem value="Webmin">Webmin</MenuItem>
                      <MenuItem value="Admin">Admin</MenuItem>
                      <MenuItem value="Agents">Agents</MenuItem>
                    </Select>
                  </TableCell>
                  <TableCell align="right">
                    <IconButton
                      size="small"
                      onClick={(e) => handleOpenMenu(e, user.id)}
                      aria-label="row actions"
                    >
                      <MoreVertIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        <Menu anchorEl={menuAnchorEl} open={menuOpen} onClose={handleCloseMenu}>
          <MenuItem onClick={handleToggleBan}>
            <ListItemIcon>
              {activeUser && isBannedUser(activeUser) ? (
                <CheckCircleOutlineIcon fontSize="small" />
              ) : (
                <BlockOutlinedIcon fontSize="small" />
              )}
            </ListItemIcon>
            <ListItemText>
              {activeUser && isBannedUser(activeUser) ? "Unban" : "Ban"}
            </ListItemText>
          </MenuItem>
          <MenuItem onClick={handleDelete}>
            <ListItemIcon>
              <DeleteOutlineIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>Delete</ListItemText>
          </MenuItem>
        </Menu>

        <Dialog open={Boolean(roleDialog)} onClose={handleCancelRoleChange}>
          <DialogTitle>Confirm Role Change</DialogTitle>
          <DialogContent>
            <Typography variant="body2">
              Changing user role for "{roleDialog?.username}", are you confirm
              to proceed?
            </Typography>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCancelRoleChange}>Cancel</Button>
            <Button variant="contained" onClick={handleConfirmRoleChange}>
              Confirm
            </Button>
          </DialogActions>
        </Dialog>
      </TableContainer>
    </div>
  );
}

export default UserMgmtTable;

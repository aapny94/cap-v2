import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Avatar,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import {
  fetchCurrentUser,
  updateCurrentUserPassword,
  updateCurrentUserProfile,
} from "../api/userApi";
import userDefault from "../assets/userrDefault.jpg";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import AlternateEmailIcon from "@mui/icons-material/AlternateEmail";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import PhoneOutlinedIcon from "@mui/icons-material/PhoneOutlined";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";

function resolveAvatarUrl(user, avatarFile, baseUrl) {
  if (avatarFile) return URL.createObjectURL(avatarFile);
  const rawAvatarUrl =
    user?.avatar?.url ||
    user?.avatar?.data?.attributes?.url ||
    user?.avatar?.data?.url ||
    user?.avatar?.data?.[0]?.attributes?.url ||
    user?.avatar?.data?.[0]?.url ||
    "";
  if (!rawAvatarUrl) return userDefault;
  return /^https?:\/\//i.test(rawAvatarUrl)
    ? rawAvatarUrl
    : `${baseUrl}${rawAvatarUrl}`;
}

function ProfileDetail({ icon, label, value }) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, p: 1.75, minWidth: 0, borderRadius: 2.5, border: "1px solid #2b2b2b", bgcolor: "rgba(255,255,255,.018)" }}>
      <Box sx={{ width: 36, height: 36, flex: "0 0 auto", borderRadius: 2, display: "grid", placeItems: "center", color: "#9f2f2f", bgcolor: "rgba(159, 47, 47,.09)" }}>{icon}</Box>
      <Box sx={{ minWidth: 0 }}><Typography variant="caption" sx={{ display: "block", color: "#858585", letterSpacing: ".04em" }}>{label}</Typography><Typography variant="body2" sx={{ mt: .2, color: "#ededed", overflow: "hidden", textOverflow: "ellipsis" }}>{value || "—"}</Typography></Box>
    </Box>
  );
}

function UserSetting() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editOpen, setEditOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [avatarFile, setAvatarFile] = useState(null);
  const [formValues, setFormValues] = useState({
    username: "",
    email: "",
    name: "",
    phone: "",
  });
  const [passwordValues, setPasswordValues] = useState({
    password: "",
    confirmPassword: "",
  });

  const baseUrl = import.meta.env.VITE_STRAPI_URL || "";

  const loadUser = async () => {
    setError("");
    const data = await fetchCurrentUser({ populate: "*" });
    setUser(data);
    setFormValues({
      username: data?.username || "",
      email: data?.email || "",
      name: data?.name || "",
      phone: data?.phone || "",
    });
  };

  useEffect(() => {
    let isMounted = true;
    loadUser()
      .catch((err) => {
        if (isMounted) setError(err?.message || "Failed to load user");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const avatarUrl = useMemo(
    () => resolveAvatarUrl(user, avatarFile, baseUrl),
    [user, avatarFile, baseUrl],
  );

  const handleEditOpen = () => {
    setSuccess("");
    setEditOpen(true);
  };
  const handleEditClose = () => {
    setAvatarFile(null);
    setEditOpen(false);
  };

  const handlePasswordOpen = () => {
    setSuccess("");
    setPasswordOpen(true);
  };
  const handlePasswordClose = () => {
    setPasswordValues({ password: "", confirmPassword: "" });
    setPasswordOpen(false);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleAvatarChange = (e) => {
    setAvatarFile(e.target.files?.[0] || null);
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleEditSubmit = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await updateCurrentUserProfile({ ...formValues, avatar: avatarFile });
      await loadUser();
      setSuccess("Profile updated successfully.");
      handleEditClose();
    } catch (err) {
      setError(err?.message || "Failed to update profile");
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    setSubmitting(true);
    setError("");
    if (passwordValues.password !== passwordValues.confirmPassword) {
      setError("Passwords do not match.");
      setSubmitting(false);
      return;
    }
    try {
      await updateCurrentUserPassword(passwordValues.password);
      setSuccess("Password updated successfully.");
      handlePasswordClose();
    } catch (err) {
      setError(err?.message || "Failed to update password");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Paper sx={{ p: 3, display: "flex", justifyContent: "center", borderRadius: 3, border: "1px solid #292929", background: "linear-gradient(145deg,#181818,#111)" }}>
        <CircularProgress size={28} />
      </Paper>
    );
  }

  return (
    <Paper elevation={0} sx={{ p: { xs: 2.5, md: 3 }, borderRadius: 3, border: "1px solid #292929", background: "radial-gradient(circle at 100% 0%, rgba(159, 47, 47,.07), transparent 30%), linear-gradient(145deg,#181818,#111)" }}>
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: { xs: "flex-start", sm: "center" }, gap: 2, mb: 2.5, flexDirection: { xs: "column", sm: "row" } }}>
        <Box><Typography variant="overline" sx={{ color: "#9f2f2f", letterSpacing: ".14em" }}>Personal account</Typography><Typography variant="h6" sx={{ fontWeight: 700, mt: -.5 }}>Profile & security</Typography><Typography variant="body2" sx={{ color: "#888", mt: .35 }}>Your account identity and login preferences.</Typography></Box>
        <Stack direction="row" spacing={1.5}>
          <Button variant="contained" onClick={handleEditOpen} sx={{ bgcolor: "#9f2f2f", color: "#111", textTransform: "none", borderRadius: 2.5, "&:hover": { bgcolor: "#b84a46" } }}>
            Edit Profile
          </Button>
          <Button variant="outlined" onClick={handlePasswordOpen} sx={{ color: "#9f2f2f", borderColor: "rgba(159, 47, 47,.5)", textTransform: "none", borderRadius: 2.5 }}>
            Change Password
          </Button>
        </Stack>
      </Box>

      <Box sx={{ position: "relative", overflow: "hidden", display: "flex", alignItems: "center", gap: 2.25, mb: 2.5, p: 2.5, borderRadius: 3, border: "1px solid rgba(159, 47, 47,.17)", bgcolor: "rgba(159, 47, 47,.045)", "&:after": { content: '""', position: "absolute", width: 180, height: 180, borderRadius: "50%", right: -70, top: -100, bgcolor: "rgba(159, 47, 47,.06)" } }}>
        <Avatar
          src={avatarUrl}
          alt={user?.username || "User"}
          sx={{ width: 76, height: 76, border: "3px solid rgba(159, 47, 47,.28)", boxShadow: "0 10px 28px rgba(0,0,0,.35)" }}
        />
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            {user?.name || user?.username || "User"}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {user?.email || "-"}
          </Typography>
          <Box sx={{ display: "inline-flex", alignItems: "center", gap: .6, mt: 1, px: 1, py: .35, borderRadius: 5, color: "#72d5a6", bgcolor: "rgba(86,190,140,.1)", fontSize: ".72rem" }}><ShieldOutlinedIcon sx={{ fontSize: 14 }} /> Account active</Box>
        </Box>
      </Box>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", md: "repeat(2, minmax(0, 1fr))" },
          gap: 2,
          mb: 2,
        }}
      >
        <ProfileDetail icon={<PersonOutlineIcon sx={{ fontSize: 19 }} />} label="Username" value={user?.username} />
        <ProfileDetail icon={<AlternateEmailIcon sx={{ fontSize: 19 }} />} label="Email address" value={user?.email} />
        <ProfileDetail icon={<BadgeOutlinedIcon sx={{ fontSize: 19 }} />} label="Display name" value={user?.name} />
        <ProfileDetail icon={<PhoneOutlinedIcon sx={{ fontSize: 19 }} />} label="Phone number" value={user?.phone ? `+60${user.phone}` : ""} />
      </Box>
      {error ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      ) : null}
      {success ? (
        <Alert severity="success" sx={{ mb: 2 }}>
          {success}
        </Alert>
      ) : null}

      <Dialog open={editOpen} onClose={handleEditClose} maxWidth="sm" fullWidth PaperProps={{ sx: { borderRadius: 4, border: "1px solid #303030", background: "radial-gradient(circle at 100% 0%, rgba(159, 47, 47,.12), transparent 36%), linear-gradient(145deg,#1b1b1b,#101010)" } }}>
        <DialogTitle sx={{ px: 3, pt: 3 }}>Edit Profile</DialogTitle>
        <DialogContent dividers sx={{ px: 3, borderColor: "#2b2b2b" }}>
          <Box component="form" onSubmit={handleEditSubmit} sx={{ mt: 1 }}>
            <Stack spacing={2}>
              <Box sx={{ display: "flex", justifyContent: "center", mb: 1 }}>
                <Box
                  component="label"
                  sx={{
                    position: "relative",
                    width: 96,
                    height: 96,
                    borderRadius: "50%",
                    overflow: "hidden",
                    cursor: "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: "1px solid #3e3e3e",
                    transition: "box-shadow 0.2s ease, transform 0.2s ease",
                    "&:hover .avatar-overlay": {
                      opacity: 1,
                    },
                    "&:hover": {
                      boxShadow:
                        "0 0 0 3px rgba(255, 186, 0, 0.25), 0 0 18px rgba(255, 186, 0, 0.35)",
                      transform: "translateY(-1px)",
                    },
                  }}
                >
                  <Avatar
                    src={avatarUrl}
                    alt={user?.username || "User"}
                    sx={{ width: "100%", height: "100%" }}
                  />
                  <Box
                    className="avatar-overlay"
                    sx={{
                      position: "absolute",
                      inset: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      backgroundColor: "rgba(0, 0, 0, 0.55)",
                      color: "#fff",
                      fontSize: "0.8rem",
                      fontWeight: 600,
                      opacity: 0,
                      transition: "opacity 0.2s ease",
                      textAlign: "center",
                      px: 1,
                    }}
                  >
                    Change Avatar
                  </Box>
                  <input type="file" hidden onChange={handleAvatarChange} />
                </Box>
              </Box>
              {avatarFile ? (
                <Typography variant="body2" sx={{ textAlign: "center" }}>
                  {avatarFile.name}
                </Typography>
              ) : null}

              <TextField
                label="Username"
                name="username"
                value={formValues.username}
                onChange={handleFormChange}
                fullWidth
                required
              />
              <TextField
                label="Email"
                name="email"
                type="email"
                value={formValues.email}
                onChange={handleFormChange}
                fullWidth
                required
              />
              <TextField
                label="Name"
                name="name"
                value={formValues.name}
                onChange={handleFormChange}
                fullWidth
              />
              <TextField
                label="Phone"
                name="phone"
                value={formValues.phone}
                onChange={handleFormChange}
                fullWidth
              />
            </Stack>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={handleEditClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            onClick={handleEditSubmit}
            variant="contained"
            sx={{ bgcolor: "#9f2f2f", color: "#111", textTransform: "none", "&:hover": { bgcolor: "#b84a46" } }}
            disabled={submitting}
          >
            Confirm
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog
        open={passwordOpen}
        onClose={handlePasswordClose}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 4, border: "1px solid #303030", background: "radial-gradient(circle at 100% 0%, rgba(159, 47, 47,.12), transparent 36%), linear-gradient(145deg,#1b1b1b,#101010)" } }}
      >
        <DialogTitle sx={{ px: 3, pt: 3 }}>Update Password</DialogTitle>
        <DialogContent dividers sx={{ px: 3, borderColor: "#2b2b2b" }}>
          <Box component="form" onSubmit={handlePasswordSubmit} sx={{ mt: 1 }}>
            <Stack spacing={2}>
              <TextField
                label="New Password"
                name="password"
                type="password"
                value={passwordValues.password}
                onChange={handlePasswordChange}
                fullWidth
                required
              />
              <TextField
                label="Confirm Password"
                name="confirmPassword"
                type="password"
                value={passwordValues.confirmPassword}
                onChange={handlePasswordChange}
                fullWidth
                required
              />
            </Stack>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={handlePasswordClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            onClick={handlePasswordSubmit}
            variant="contained"
            sx={{ bgcolor: "#9f2f2f", color: "#111", textTransform: "none", "&:hover": { bgcolor: "#b84a46" } }}
            disabled={submitting}
          >
            Confirm
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}

export default UserSetting;

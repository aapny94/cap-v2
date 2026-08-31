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
import { fetchOrganizations, updateOrganization } from "../api/companyApi";
import iconLogo from "../assets/iconLogo.png";
import BusinessOutlinedIcon from "@mui/icons-material/BusinessOutlined";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";

function resolveLogoUrl(org, logoFile, baseUrl) {
  if (logoFile) return URL.createObjectURL(logoFile);
  const rawLogoUrl =
    org?.icon_logo?.url ||
    org?.icon_logo?.[0]?.url ||
    org?.icon_logo?.data?.url ||
    org?.icon_logo?.data?.attributes?.url ||
    org?.icon_logo?.data?.[0]?.url ||
    org?.icon_logo?.data?.[0]?.attributes?.url ||
    "";
  if (!rawLogoUrl) return iconLogo;
  return /^https?:\/\//i.test(rawLogoUrl)
    ? rawLogoUrl
    : `${baseUrl}${rawLogoUrl}`;
}

function resolveDocLogoUrl(org, docLogoFile, baseUrl) {
  if (docLogoFile) return URL.createObjectURL(docLogoFile);
  const rawDocLogoUrl =
    org?.doc_logo?.url ||
    org?.doc_logo?.[0]?.url ||
    org?.doc_logo?.data?.url ||
    org?.doc_logo?.data?.attributes?.url ||
    org?.doc_logo?.data?.[0]?.url ||
    org?.doc_logo?.data?.[0]?.attributes?.url ||
    "";
  if (!rawDocLogoUrl) return iconLogo;
  return /^https?:\/\//i.test(rawDocLogoUrl)
    ? rawDocLogoUrl
    : `${baseUrl}${rawDocLogoUrl}`;
}

function formatAddress(address) {
  if (!address) return "";
  const parts = [
    address.unit,
    joinAddressLines(address.address),
    address.city,
    address.state,
    address.postcode,
  ].filter(Boolean);
  return parts.join(", ");
}

function joinAddressLines(address) {
  if (!address) return "";
  const lines = Object.entries(address)
    .filter(([key, value]) => key.startsWith("line") && value)
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
    .map(([, value]) => value);
  return lines.join(", ");
}

function splitAddressLines(value) {
  const parts = String(value || "")
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  const lines = {};
  parts.forEach((part, index) => {
    lines[`line${index + 1}`] = part;
  });
  return lines;
}

function CompanyDetail({ icon, label, value, wide = false }) {
  return (
    <Box sx={{ gridColumn: wide ? { md: "1 / -1" } : "auto", display: "flex", alignItems: "center", gap: 1.5, p: 1.75, minWidth: 0, borderRadius: 2.5, border: "1px solid #2b2b2b", bgcolor: "rgba(255,255,255,.018)" }}>
      <Box sx={{ width: 36, height: 36, flex: "0 0 auto", borderRadius: 2, display: "grid", placeItems: "center", color: "#9f2f2f", bgcolor: "rgba(159, 47, 47,.09)" }}>{icon}</Box>
      <Box sx={{ minWidth: 0 }}><Typography variant="caption" sx={{ display: "block", color: "#858585", letterSpacing: ".04em" }}>{label}</Typography><Typography variant="body2" sx={{ mt: .2, color: "#ededed" }}>{value || "—"}</Typography></Box>
    </Box>
  );
}

function CompanySetting() {
  const [org, setOrg] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editOpen, setEditOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [logoFile, setLogoFile] = useState(null);
  const [docLogoFile, setDocLogoFile] = useState(null);
  const [formValues, setFormValues] = useState({
    company_name: "",
    official_name: "",
    ssm: "",
    city: "",
    state: "",
    postcode: "",
    unit: "",
    addressLine: "",
  });

  const baseUrl = import.meta.env.VITE_STRAPI_URL || "";

  const loadOrganization = async () => {
    setError("");
    const data = await fetchOrganizations({
      populate: "*",
      searchParams: {
        "sort[0]": "id:asc",
        "pagination[limit]": 1,
      },
    });
    const firstOrg = data?.data?.[0] || data?.[0] || null;
    setOrg(firstOrg);
    setFormValues({
      company_name: firstOrg?.company_name || "",
      official_name: firstOrg?.official_name || "",
      ssm: firstOrg?.ssm || "",
      city: firstOrg?.address?.city || "",
      state: firstOrg?.address?.state || "",
      postcode: firstOrg?.address?.postcode || "",
      unit: firstOrg?.address?.unit || "",
      addressLine: joinAddressLines(firstOrg?.address?.address),
    });
  };

  useEffect(() => {
    let isMounted = true;
    loadOrganization()
      .catch((err) => {
        if (isMounted) setError(err?.message || "Failed to load organization");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const logoUrl = useMemo(
    () => resolveLogoUrl(org, logoFile, baseUrl),
    [org, logoFile, baseUrl],
  );
  const docLogoUrl = useMemo(
    () => resolveDocLogoUrl(org, docLogoFile, baseUrl),
    [org, docLogoFile, baseUrl],
  );
  const addressText = useMemo(() => formatAddress(org?.address), [org]);

  const handleEditOpen = () => {
    setSuccess("");
    setEditOpen(true);
  };

  const handleEditClose = () => {
    setLogoFile(null);
    setDocLogoFile(null);
    setEditOpen(false);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleLogoChange = (e) => {
    setLogoFile(e.target.files?.[0] || null);
  };
  const handleDocLogoChange = (e) => {
    setDocLogoFile(e.target.files?.[0] || null);
  };

  const handleEditSubmit = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    const orgId = org?.id;
    const orgIdentifier = org?.documentId || org?.id;
    if (!orgId || !orgIdentifier) {
      setError("No organization found to update");
      return;
    }

    setSubmitting(true);
    setError("");

    const address = {
      city: formValues.city,
      state: formValues.state,
      postcode: formValues.postcode,
      unit: formValues.unit,
    };
    if (formValues.addressLine) {
      address.address = splitAddressLines(formValues.addressLine);
    }

    try {
      await updateOrganization(
        orgIdentifier,
        {
          company_name: formValues.company_name,
          official_name: formValues.official_name,
          ssm: formValues.ssm,
          address,
          icon_logo: logoFile,
          doc_logo: docLogoFile,
        },
        { orgId },
      );
      await loadOrganization();
      setSuccess("Organization updated successfully.");
      handleEditClose();
    } catch (err) {
      setError(err?.message || "Failed to update organization");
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
        <Box><Typography variant="overline" sx={{ color: "#9f2f2f", letterSpacing: ".14em" }}>Organization</Typography><Typography variant="h6" sx={{ fontWeight: 700, mt: -.5 }}>Company identity</Typography><Typography variant="body2" sx={{ color: "#888", mt: .35 }}>Branding and legal details used across documents.</Typography></Box>
        <Stack direction="row" spacing={1.5}>
          <Button variant="contained" onClick={handleEditOpen} sx={{ bgcolor: "#9f2f2f", color: "#111", textTransform: "none", borderRadius: 2.5, "&:hover": { bgcolor: "#b84a46" } }}>
            Edit Details
          </Button>
        </Stack>
      </Box>
      <Box sx={{ position: "relative", overflow: "hidden", display: "flex", alignItems: "center", gap: 2.25, mb: 2.5, p: 2.5, borderRadius: 3, border: "1px solid rgba(159, 47, 47,.17)", bgcolor: "rgba(159, 47, 47,.045)", "&:after": { content: '""', position: "absolute", width: 180, height: 180, borderRadius: "50%", right: -70, top: -100, bgcolor: "rgba(159, 47, 47,.06)" } }}>
        <Avatar
          src={logoUrl}
          alt={org?.company_name || "Organization"}
          sx={{ width: 76, height: 76, border: "3px solid rgba(159, 47, 47,.28)", bgcolor: "#fff", boxShadow: "0 10px 28px rgba(0,0,0,.35)" }}
        />
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 700 }}>{org?.company_name || "Stacka"}</Typography>
          <Typography variant="body2" color="text.secondary">
            {org?.official_name || "No Info Available"}
          </Typography>
          <Box sx={{ display: "inline-flex", alignItems: "center", gap: .6, mt: 1, px: 1, py: .35, borderRadius: 5, color: "#9f2f2f", bgcolor: "rgba(159, 47, 47,.1)", fontSize: ".72rem" }}><VerifiedOutlinedIcon sx={{ fontSize: 14 }} /> Organization profile</Box>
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
        <CompanyDetail icon={<BusinessOutlinedIcon sx={{ fontSize: 19 }} />} label="Company name" value={org?.company_name} />
        <CompanyDetail icon={<BadgeOutlinedIcon sx={{ fontSize: 19 }} />} label="Official name" value={org?.official_name} />
        <CompanyDetail icon={<VerifiedOutlinedIcon sx={{ fontSize: 19 }} />} label="SSM registration" value={org?.ssm} />
        <CompanyDetail wide icon={<LocationOnOutlinedIcon sx={{ fontSize: 19 }} />} label="Registered address" value={addressText} />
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
        <DialogTitle sx={{ px: 3, pt: 3 }}>Edit Organization</DialogTitle>
        <DialogContent dividers sx={{ px: 3, borderColor: "#2b2b2b" }}>
          <Box component="form" onSubmit={handleEditSubmit} sx={{ mt: 1 }}>
            <Stack spacing={2}>
              <div style={{ display: "flex", padding: 2, gap: 16 }}>
                <Box
                  sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 1,
                  }}
                >
                  <Typography variant="caption">Company Icon</Typography>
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
                    title="Company Icon"
                  >
                    <Avatar
                      src={logoUrl}
                      alt={org?.company_name || "Organization"}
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
                      Change Logo
                    </Box>
                    <input type="file" hidden onChange={handleLogoChange} />
                  </Box>
                  {logoFile ? (
                    <Typography variant="body2" sx={{ textAlign: "center" }}>
                      {logoFile.name}
                    </Typography>
                  ) : null}
                </Box>

                <Box
                  sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 1,
                  }}
                >
                  <Typography variant="caption">Document Logo</Typography>
                  <Box
                    component="label"
                    sx={{
                      position: "relative",
                      width: 160,
                      height: 96,
                      borderRadius: 2,
                      overflow: "hidden",
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      border: "1px solid #3e3e3e",
                      transition: "box-shadow 0.2s ease, transform 0.2s ease",
                      "&:hover .doc-overlay": {
                        opacity: 1,
                      },
                      "&:hover": {
                        boxShadow:
                          "0 0 0 3px rgba(255, 186, 0, 0.25), 0 0 18px rgba(255, 186, 0, 0.35)",
                        transform: "translateY(-1px)",
                      },
                    }}
                    title="Document Logo"
                  >
                    <Box
                      component="img"
                      src={docLogoUrl}
                      alt={org?.company_name || "Document Logo"}
                      sx={{
                        width: "100%",
                        height: "100%",
                        objectFit: "contain",
                        p: 1,
                      }}
                    />
                    <Box
                      className="doc-overlay"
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
                      Change Doc Logo
                    </Box>
                    <input type="file" hidden onChange={handleDocLogoChange} />
                  </Box>
                  {docLogoFile ? (
                    <Typography variant="body2" sx={{ textAlign: "center" }}>
                      {docLogoFile.name}
                    </Typography>
                  ) : null}
                </Box>
              </div>

              <TextField
                label="Company Name"
                name="company_name"
                value={formValues.company_name}
                onChange={handleFormChange}
                fullWidth
                required
              />
              <TextField
                label="Official Name"
                name="official_name"
                value={formValues.official_name}
                onChange={handleFormChange}
                fullWidth
              />
              <TextField
                label="SSM"
                name="ssm"
                value={formValues.ssm}
                onChange={handleFormChange}
                fullWidth
              />
              <TextField
                label="Unit"
                name="unit"
                value={formValues.unit}
                onChange={handleFormChange}
                fullWidth
              />
              <TextField
                label="Address Line"
                name="addressLine"
                value={formValues.addressLine}
                onChange={handleFormChange}
                fullWidth
              />
              <TextField
                label="City"
                name="city"
                value={formValues.city}
                onChange={handleFormChange}
                fullWidth
              />
              <TextField
                label="State"
                name="state"
                value={formValues.state}
                onChange={handleFormChange}
                fullWidth
              />
              <TextField
                label="Postcode"
                name="postcode"
                value={formValues.postcode}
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
    </Paper>
  );
}

export default CompanySetting;

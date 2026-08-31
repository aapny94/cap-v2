import { useState } from "react";
import { Link as RouterLink } from "react-router-dom";
import { Alert, Box, Button, Link, TextField, Typography } from "@mui/material";
import { requestPasswordReset } from "../api/authApi";

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [debugResetUrl, setDebugResetUrl] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setDebugResetUrl("");
    if (!String(email || "").trim()) {
      setError("Email is required.");
      return;
    }

    setLoading(true);
    try {
      const res = await requestPasswordReset(email);
      setSuccess(
        res?.message || "If this email exists, a reset link has been sent.",
      );
      setDebugResetUrl(String(res?.debugResetUrl || "").trim());
    } catch (err) {
      setError(err?.message || "Failed to request password reset.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        maxWidth: 420,
        mt: 8,
        mx: "auto",
        p: 4,
        backgroundColor: "#0A0A0A",
        border: "0.5px solid #3e3e3e",
        borderRadius: 3,
      }}
    >
      <Typography variant="h5" sx={{ mb: 2, textAlign: "center" }}>
        Forgot Password
      </Typography>
      <Typography variant="body2" sx={{ opacity: 0.8, mb: 2 }}>
        Enter your account email. We will send you a reset link valid for 2
        hours.
      </Typography>
      <Box component="form" onSubmit={handleSubmit}>
        <TextField
          fullWidth
          required
          type="email"
          label="Email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Button
          type="submit"
          variant="contained"
          fullWidth
          sx={{ mt: 2, textTransform: "none" }}
          disabled={loading}
        >
          {loading ? "Sending..." : "Send Reset Link"}
        </Button>
      </Box>
      {error ? <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert> : null}
      {success ? <Alert severity="success" sx={{ mt: 2 }}>{success}</Alert> : null}
      {debugResetUrl ? (
        <Alert severity="info" sx={{ mt: 2, wordBreak: "break-all" }}>
          Debug reset link: {debugResetUrl}
        </Alert>
      ) : null}
      <Link
        component={RouterLink}
        to="/login"
        underline="hover"
        sx={{ display: "inline-block", mt: 2 }}
      >
        Back to Login
      </Link>
    </Box>
  );
}

export default ForgotPasswordPage;

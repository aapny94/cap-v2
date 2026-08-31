import { useMemo, useState } from "react";
import { Link as RouterLink, useNavigate, useSearchParams } from "react-router-dom";
import { Alert, Box, Button, Link, TextField, Typography } from "@mui/material";
import { resetPasswordWithToken } from "../api/authApi";

function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const code = useMemo(() => String(searchParams.get("code") || ""), [searchParams]);
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!code) {
      setError("Missing reset token. Please open the link from your email.");
      return;
    }
    if (!password || !passwordConfirmation) {
      setError("Please fill in both password fields.");
      return;
    }
    if (password !== passwordConfirmation) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await resetPasswordWithToken({
        code,
        password,
        passwordConfirmation,
      });
      setSuccess(res?.message || "Password reset successful.");
      setTimeout(() => navigate("/login", { replace: true }), 1200);
    } catch (err) {
      setError(err?.message || "Failed to reset password.");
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
        Reset Password
      </Typography>
      <Box component="form" onSubmit={handleSubmit}>
        <TextField
          fullWidth
          required
          type="password"
          label="New Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          sx={{ mb: 2 }}
        />
        <TextField
          fullWidth
          required
          type="password"
          label="Confirm New Password"
          value={passwordConfirmation}
          onChange={(event) => setPasswordConfirmation(event.target.value)}
        />
        <Button
          type="submit"
          variant="contained"
          fullWidth
          sx={{ mt: 2, textTransform: "none" }}
          disabled={loading}
        >
          {loading ? "Updating..." : "Reset Password"}
        </Button>
      </Box>
      {error ? <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert> : null}
      {success ? <Alert severity="success" sx={{ mt: 2 }}>{success}</Alert> : null}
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

export default ResetPasswordPage;


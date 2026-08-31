import React, { useEffect, useState } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { Box, Button, Typography, TextField, Alert, Link } from "@mui/material";
import mainLogo from "../assets/stacka.png";
import { fetchOrganizations } from "../api/companyApi";

const TOKEN_KEY = import.meta.env.VITE_TOKEN_KEY || "app_token";

function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [company, setCompany] = useState(null);
  const navigate = useNavigate();

  const envVersion = import.meta.env.VITE_VERSION;

  const TOKEN_EXPIRY_HOURS = 2; // Token valid for 2 hours

  useEffect(() => {
    let isMounted = true;
    fetchOrganizations()
      .then((data) => {
        const firstOrg = data?.data?.[0] || data?.[0] || null;
        if (isMounted) setCompany(firstOrg);
      })
      .catch(() => {
        if (isMounted) setCompany(null);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const rawCompanyLogoUrl =
    company?.icon_logo?.url ||
    company?.icon_logo?.[0]?.url ||
    company?.icon_logo?.data?.url ||
    company?.icon_logo?.data?.attributes?.url ||
    company?.icon_logo?.data?.[0]?.url ||
    company?.icon_logo?.data?.[0]?.attributes?.url ||
    "";
  const baseUrl = import.meta.env.VITE_STRAPI_URL || "";
  const companyLogoUrl = rawCompanyLogoUrl
    ? /^https?:\/\//i.test(rawCompanyLogoUrl)
      ? rawCompanyLogoUrl
      : `${baseUrl}${rawCompanyLogoUrl}`
    : mainLogo;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const response = await fetch(
        `${import.meta.env.VITE_STRAPI_URL}/api/auth/local`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            identifier: username,
            password: password,
          }),
        },
      );
      const data = await response.json();
      if (data.jwt) {
        localStorage.setItem(TOKEN_KEY, data.jwt);
        localStorage.setItem(TOKEN_KEY + "_user", JSON.stringify(data.user));
        localStorage.setItem(
          TOKEN_KEY + "_expiry",
          Date.now() + TOKEN_EXPIRY_HOURS * 60 * 60 * 1000,
        );

        console.log("JWT token:", localStorage.getItem(TOKEN_KEY));
        console.log("User object:", localStorage.getItem(TOKEN_KEY + "_user"));
        console.log(
          "Token expiry:",
          localStorage.getItem(TOKEN_KEY + "_expiry"),
        );

        navigate("/");
      } else {
        setError(data.error?.message || "Invalid credentials");
      }
    } catch (err) {
      setError("Login failed");
    }
  };

  return (
    <>
      <Box
        style={{
          maxWidth: 400,
          height: 480,
          margin: "auto",
          padding: "2rem",
          paddingLeft: "4rem",
          paddingRight: "4rem",
          backgroundColor: "#0A0A0A",
          border: ".012rem solid #3e3e3e",
          borderRadius: 25,
        }}
      >
        <img
          className="logoMain"
          style={{
            margin: "auto",
            maxWidth: "4.5rem",
            marginTop: "1rem",
            margin: "auto",
            display: "block",
          }}
          src={companyLogoUrl}
          alt=""
        />

        <Typography
          variant="h5"
          component="h1"
          gutterBottom
          style={{
            textAlign: "center",
            marginTop: "1.5rem",
            fontSize: "1.2rem",
          }}
        >
          Login
        </Typography>

        <Box component="form" onSubmit={handleSubmit} noValidate>
          <TextField
            id="username"
            label="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            margin="normal"
            fullWidth
            required
          />

          <TextField
            id="password"
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            margin="normal"
            fullWidth
            required
            style={{ marginTop: 1 }}
          />

          <Button
            type="submit"
            variant="contained"
            sx={{
              width: "100%",
              textTransform: "none",
              marginTop: "2rem",
            }}
          >
            Login
          </Button>
          <Link
            component={RouterLink}
            to="/forgot-password"
            underline="hover"
            sx={{ display: "inline-block", mt: 1, mb: 1, width: "100%", textAlign: "center", margin: "auto" , fontSize: "14px", pt: "9px" }}
          >
            Forgot password?
          </Link>
          {error && (
            <Alert
              severity="error"
              sx={{
                mt: 1,
                display: "flex",
                flexDirection: "row",
                justifyContent: "center",
                background: "none",
              }}
            >
              {error}
            </Alert>
          )}
        </Box>
        <Typography
          variant="body2"
          sx={{
            textAlign: "center",
            marginTop: "2rem",
            marginBottom: "-3rem",
            color: "rgba(255,255,255,0.7)",
          }}
        >
          Version: {envVersion}
        </Typography>
      </Box>
    </>
  );
}

export default Login;

import { useState } from "react";
import {
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
  Alert,
} from "@mui/material";
import { createUser } from "../api/userApi";

function RegisterUserForm({
  formId = "register-user-form",
  showSubmit = true,
  onSuccess,
}) {
  const [formValues, setFormValues] = useState({
    username: "",
    email: "",
    password: "",
    UserRole: "",
    phone: "",
    name: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormValues((prev) => ({ ...prev, [name]: value }));
  };



  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess(false);
    setIsSubmitting(true);
    try {
      const payload = {
        ...formValues,
      };
      await createUser(payload, { confirmed: true });
      setSuccess(true);
      if (onSuccess) onSuccess();
    } catch (err) {
      setError(err?.message || "Failed to create user");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Box
      component="form"
      id={formId}
      onSubmit={handleSubmit}
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
        gap: 2,
        width: "100%",
        py: 1,
        "& .MuiOutlinedInput-root": {
          borderRadius: 2,
          backgroundColor: "rgba(255,255,255,0.02)",
          "&:hover .MuiOutlinedInput-notchedOutline": {
            borderColor: "rgba(159, 47, 47, 0.45)",
          },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
            borderColor: "#9f2f2f",
          },
        },
      }}
      noValidate
    >

      <TextField
        label="Username"
        name="username"
        value={formValues.username}
        onChange={handleChange}
        required
        fullWidth
      />

      <TextField
        label="Email"
        name="email"
        type="email"
        value={formValues.email}
        onChange={handleChange}
        required
        fullWidth
      />

      <TextField
        label="Password"
        name="password"
        type="password"
        value={formValues.password}
        onChange={handleChange}
        required
        fullWidth
        sx={{ gridColumn: { sm: "1 / -1" } }}
      />



      <FormControl fullWidth required sx={{ gridColumn: { sm: "1 / -1" } }}>
        <InputLabel id="userrole-label">User Role</InputLabel>
        <Select
          labelId="userrole-label"
          label="User Role"
          name="UserRole"
          value={formValues.UserRole}
          onChange={handleChange}
        >
          <MenuItem value="Webmin">Webmin</MenuItem>
          <MenuItem value="Admin">Admin</MenuItem>
          <MenuItem value="Agents">Agents</MenuItem>
        </Select>
      </FormControl>

      <TextField
        label="Phone"
        name="phone"
        type="tel"
        value={formValues.phone}
        onChange={handleChange}
        fullWidth
      />

      <TextField
        label="Name"
        name="name"
        value={formValues.name}
        onChange={handleChange}
        required
        fullWidth
      />

      {showSubmit ? (
        <Button
          type="submit"
          variant="contained"
          disabled={isSubmitting}
          sx={{ gridColumn: { sm: "1 / -1" } }}
        >
          Register
        </Button>
      ) : null}
      {success ? (
        <Alert severity="success" sx={{ gridColumn: { sm: "1 / -1" } }}>
          New user registered successfully.
        </Alert>
      ) : null}
      {error ? (
        <Alert severity="error" sx={{ gridColumn: { sm: "1 / -1" } }}>
          {error}
        </Alert>
      ) : null}
    </Box>
  );
}

export default RegisterUserForm;

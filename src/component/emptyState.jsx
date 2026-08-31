import { Box, Typography } from "@mui/material";

function EmptyState({ icon, children, action, minHeight = 180, color = "#9f2f2f" }) {
  return (
    <Box
      sx={{
        minHeight,
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: 1,
        textAlign: "center",
        color,
        py: 3,
      }}
    >
      {icon}
      <Typography variant="body2" sx={{ opacity: 0.65, color: "#fff" }}>
        {children}
      </Typography>
      {action}
    </Box>
  );
}

export default EmptyState;

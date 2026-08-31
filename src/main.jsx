import "./index.css";
import App from "./App.jsx";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";

const theme = createTheme({
  palette: {
    success: { main: "#c0ff88" },
    info: { main: "#38bdf8" },
    warning: { main: "#f59e0b" },
    error: { main: "#ef4444" },
    background: {
      default: "#121212",
      paper: "#1c1c1c",
    },
    primary: {
      main: "#9f2f2f",
    },
    secondary: {
      main: "#e0881d",
    },
    text: {
      primary: "#ffffff",
      secondary: "#888888",
    },
  },
  components: {
    MuiTabs: {
      styleOverrides: {
        root: {
          minHeight: 28,
          paddingLeft: 16,
          paddingTop: 4,
          paddingBottom: 4,
          paddingRight: 16,
        },
        indicator: {
          height: 0,
          backgroundColor: "#ff0000",
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          textTransform: "none",
          minHeight: 28,
          height: 28,
          paddingTop: 0,
          paddingBottom: 0,
          paddingLeft: 10,
          paddingRight: 10,
          color: "#9ca3af",
          borderRadius: "50px",
          border: "none",
          "&.Mui-selected": {
            color: "#292929",
            backgroundColor: "#9f2f2f",
            fontWeight: 900,
          },
        },
      },
    },
    MuiSelect: {
      styleOverrides: {
        icon: {
          color: "#e6e6e6",
        },
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          "& .MuiSvgIcon-root": {
            color: "#e6e6e6",
          },
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          borderRadius: 20, // radius
          padding: "8px 4px", // overall padding if you want
        },
      },
    },
    MuiDialogTitle: {
      styleOverrides: {
        root: {
          padding: "16px 24px 8px",
        },
      },
    },
    MuiDialogContent: {
      styleOverrides: {
        root: {
          padding: "12px 24px",
        },
      },
    },
    MuiDialogActions: {
      styleOverrides: {
        root: {
          padding: "8px 24px 20px",
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        head: {
          height: 20,
          color: "#ffffff",
          padding: 5,
          paddingLeft: 16,
          fontWeight: 600,
          backgroundColor: "#373737",
        },
        body: {
          height: 50,
          color: "#e6e6e6",
        },
        root: {
          borderColor: "#2a2a2a",
          backgroundColor: "#0A0A0A",
          color: "#e6e6e6",
          "& .MuiSvgIcon-root": {
            color: "#e6e6e6",
          },
          "& .MuiIconButton-root": {
            color: "#e6e6e6",
          },
          "&:first-of-type": {
            paddingLeft: "2rem",
          },
          "&:last-of-type": {
            paddingRight: "2rem",
          },
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          backgroundColor: "#0A0A0A",
          "&:hover": { backgroundColor: "#1a1a1a" },
        },
      },
    },
    MuiSvgIcon: {
      styleOverrides: {
        root: {
          color: "inherit",
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          backgroundColor: "transparent",
          border: "1px solid currentColor",
          boxShadow: "none",
          borderRadius: 8,
        },
        icon: {
          color: "currentColor !important",
          "& .MuiSvgIcon-root": {
            color: "currentColor !important",
          },
        },
        message: {
          color: "inherit",
        },
      },
    },
    MuiTextField: {
      defaultProps: {
        variant: "outlined",
        size: "small",
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          backgroundColor: "#171717",
          borderColor: "#000000",
          color: "#757575",
          height: 45,
          fontSize: 14,
        },
        notchedOutline: {
          borderColor: "#3e3e3e",
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: {
          color: "#909090",
          paddingTop: 2,
        },
      },
    },
  },
});

ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <App />
    </ThemeProvider>{" "}
  </BrowserRouter>,
);

import "./index.css";
import App from "./App.jsx";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { createTheme, ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";

const theme = createTheme({
  palette: {
    background: {
      default: "#121212",
      paper: "#1E1E1E",
    },
    primary: {
      main: "#FFBA00",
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

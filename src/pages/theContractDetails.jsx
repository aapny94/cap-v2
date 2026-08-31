import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, Box, Button, CircularProgress } from "@mui/material";
import Header from "../component/header";
import Menu from "../component/menu";
import { fetchTheContractById } from "../api/theContractApi";

function formatDateTime(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleString();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function toContractHtml(contract) {
  if (!contract) return "<p>No contract content.</p>";
  if (typeof contract === "string") return `<p>${escapeHtml(contract)}</p>`;
  if (typeof contract?.rawHtml === "string" && contract.rawHtml.trim()) {
    return contract.rawHtml;
  }

  const blocks = Array.isArray(contract?.blocks) ? contract.blocks : [];
  if (!blocks.length) {
    const plainText = String(contract?.plainText || "").trim();
    return plainText ? `<p>${escapeHtml(plainText)}</p>` : "<p>No contract content.</p>";
  }

  return blocks
    .map((block) => {
      if (typeof block?.html === "string" && block.html.trim()) return block.html;
      const type = String(block?.type || "p").toLowerCase();
      if (type === "ul" || type === "ol") {
        const items = Array.isArray(block?.items) ? block.items : [];
        const listItems = items.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
        return `<${type}>${listItems}</${type}>`;
      }
      const safeTag = ["h1", "h2", "h3", "p"].includes(type) ? type : "p";
      return `<${safeTag}>${escapeHtml(block?.text || "")}</${safeTag}>`;
    })
    .join("");
}

function TheContractDetails() {
  const { contractId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [record, setRecord] = useState(null);

  useEffect(() => {
    let isMounted = true;

    fetchTheContractById(contractId, { populate: "*" })
      .then((res) => {
        if (!isMounted) return;
        setRecord(res?.data || res || null);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err?.message || "Failed to load contract");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [contractId]);

  const data = useMemo(() => {
    const attrs = record?.attributes || record || {};
    return {
      version: attrs?.version || "",
      isActive: Boolean(attrs?.isActive ?? false),
      contract: attrs?.contract ?? null,
    };
  }, [record]);
  const contractHtml = useMemo(() => toContractHtml(data.contract), [data.contract]);

  return (
    <div className="mainPageLayout">
      <Header />
      <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
        <Menu />
        <div
          style={{
            padding: "1rem",
            flex: 1,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div className="mainPage" style={{ position: "relative", overflow: "hidden" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                width: "100%",
                justifyContent: "space-between",
                position: "sticky",
                top: 0,
                background:
                  "linear-gradient(0deg, #0a0a0a00 0%, #0a0a0a 50%,  #0a0a0a 100%)",
                zIndex: 2,
                paddingRight: "1rem",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <h1 style={{ margin: 0 }}>Contract Details</h1>
              <Box sx={{ display: "flex", gap: 1 }}>
                <Button variant="text" size="small" onClick={() => navigate("/the-contracts")}>
                  Back
                </Button>
                <Button
                  variant="contained"
                  size="small"
                  onClick={() =>
                    navigate(`/the-contracts/${encodeURIComponent(contractId)}/edit`)
                  }
                >
                  Edit
                </Button>
              </Box>
            </div>

            {loading ? (
              <div style={{ display: "flex", justifyContent: "center", padding: "1rem" }}>
                <CircularProgress size={24} />
              </div>
            ) : error ? (
              <Alert severity="error">{error}</Alert>
            ) : (
              <Box
                sx={{
                  p: 2,
                  display: "flex",
                  flexDirection: "column",
                  gap: 1,
                  flex: 1,
                  minHeight: 0,
                  overflow: "hidden",
                }}
              >
                <Box sx={{ mb: 2 }}>
                  <div>Version: {formatDateTime(data.version)}</div>
                  <div>Status: {data.isActive ? "Active" : "Inactive"}</div>
                </Box>
                <Box
                  sx={{
                    m: 0,
                    flex: 1,
                    minHeight: 0,
                    p: 2,
                    borderRadius: 1,
                    border: "1px solid rgba(255,255,255,0.2)",
                    backgroundColor: "rgba(0,0,0,0.2)",
                    overflowY: "auto",
                    direction: "ltr",
                    textAlign: "left",
                    unicodeBidi: "embed",
                    "& p, & li, & h1, & h2, & h3": {
                      marginTop: 0,
                    },
                  }}
                  dangerouslySetInnerHTML={{ __html: contractHtml }}
                />
              </Box>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default TheContractDetails;

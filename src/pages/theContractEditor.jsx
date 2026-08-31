import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, Box, Button } from "@mui/material";
import FormatBoldIcon from "@mui/icons-material/FormatBold";
import FormatItalicIcon from "@mui/icons-material/FormatItalic";
import FormatUnderlinedIcon from "@mui/icons-material/FormatUnderlined";
import FormatListBulletedIcon from "@mui/icons-material/FormatListBulleted";
import FormatListNumberedIcon from "@mui/icons-material/FormatListNumbered";
import HorizontalRuleIcon from "@mui/icons-material/HorizontalRule";
import Header from "../component/header";
import Menu from "../component/menu";
import {
  createTheContract,
  fetchTheContractById,
  updateTheContract,
} from "../api/theContractApi";

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function jsonToEditorHtml(contractJson) {
  if (!contractJson) return "<p></p>";
  if (typeof contractJson === "string") {
    return `<p>${escapeHtml(contractJson)}</p>`;
  }
  if (
    typeof contractJson === "object" &&
    typeof contractJson.rawHtml === "string"
  ) {
    return contractJson.rawHtml || "<p></p>";
  }
  const blocks = Array.isArray(contractJson?.blocks) ? contractJson.blocks : [];
  if (!blocks.length) return "<p></p>";

  const html = blocks
    .map((block) => {
      if (typeof block?.html === "string" && block.html) return block.html;
      if (block?.type === "ul" || block?.type === "ol") {
        const items = Array.isArray(block?.items) ? block.items : [];
        const listTag = block.type;
        const listItems = items
          .map((item) => `<li>${escapeHtml(item)}</li>`)
          .join("");
        return `<${listTag}>${listItems}</${listTag}>`;
      }
      const safeTag = ["h1", "h2", "h3", "p"].includes(block?.type)
        ? block.type
        : "p";
      return `<${safeTag}>${escapeHtml(block?.text || "")}</${safeTag}>`;
    })
    .join("");
  return html || "<p></p>";
}

function htmlToContractJson(html) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(`<div>${html}</div>`, "text/html");
  const root = doc.body.firstElementChild;
  const blocks = [];

  if (root) {
    Array.from(root.children).forEach((node) => {
      const tag = node.tagName.toLowerCase();
      if (tag === "ul" || tag === "ol") {
        const items = Array.from(node.querySelectorAll("li"))
          .map((li) => li.textContent?.trim() || "")
          .filter(Boolean);
        blocks.push({
          type: tag,
          items,
          html: node.outerHTML,
        });
      } else {
        blocks.push({
          type: ["h1", "h2", "h3", "p"].includes(tag) ? tag : "p",
          text: node.textContent?.trim() || "",
          html: node.outerHTML,
        });
      }
    });
  }

  return {
    format: "richtext-v1",
    rawHtml: html,
    plainText: (root?.textContent || "").trim(),
    blocks,
  };
}

function TheContractEditor() {
  const { contractId } = useParams();
  const navigate = useNavigate();
  const editorRef = useRef(null);
  const isCreate = !contractId;

  const [loading, setLoading] = useState(!isCreate);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [initialEditorHtml, setInitialEditorHtml] = useState("<p></p>");

  useEffect(() => {
    if (!isCreate || !editorRef.current) return;
    if (!editorRef.current.innerHTML.trim()) {
      editorRef.current.innerHTML = initialEditorHtml;
    }
  }, [isCreate, initialEditorHtml]);

  useEffect(() => {
    if (isCreate) return undefined;
    let isMounted = true;

    fetchTheContractById(contractId, { populate: "*" })
      .then((res) => {
        if (!isMounted) return;
        const record = res?.data || res || {};
        const attrs = record?.attributes || record;
        const nextHtml = jsonToEditorHtml(attrs?.contract);
        setInitialEditorHtml(nextHtml);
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
  }, [contractId, isCreate]);

  useEffect(() => {
    if (!editorRef.current) return;
    editorRef.current.innerHTML = initialEditorHtml || "<p></p>";
  }, [initialEditorHtml, loading]);

  const runCommand = (command, value = null) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(command, false, value);
  };

  const handleSave = async () => {
    if (!editorRef.current) return;
    setSaving(true);
    setError("");
    try {
      const payload = {
        contract: htmlToContractJson(editorRef.current.innerHTML),
      };

      if (isCreate) {
        await createTheContract({
          ...payload,
          version: new Date().toISOString(),
        });
      } else {
        await updateTheContract(contractId, payload);
      }

      navigate("/the-contracts");
    } catch (err) {
      setError(err?.message || "Failed to save contract");
    } finally {
      setSaving(false);
    }
  };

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
          <div
            className="mainPage"
            style={{ position: "relative", overflow: "hidden" }}
          >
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
              <h1 style={{ margin: 0 }}>
                {isCreate ? "Add The Contract" : "Edit The Contract"}
              </h1>
              <Box sx={{ display: "flex", gap: 1 }}>
                <Button
                  variant="text"
                  size="small"
                  onClick={() => navigate("/the-contracts")}
                >
                  Cancel
                </Button>
                <Button
                  variant="contained"
                  size="small"
                  onClick={handleSave}
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save"}
                </Button>
              </Box>
            </div>

            {error && <Alert severity="error">{error}</Alert>}

            {!loading && (
              <Box
                sx={{
                  pl: 2,
                  pr: 2,
                  pb: 2,
                  display: "flex",
                  flexDirection: "column",
                  gap: 1,
                  flex: 1,
                  minHeight: 0,
                  overflow: "hidden",
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    gap: 1,
                    flexWrap: "wrap",
                    backgroundColor: "rgba(255,255,255,0.05)",
                    borderRadius: "8px",
                    p: 1,
                  }}
                >
                  <Button size="small" onClick={() => runCommand("bold")}>
                    <FormatBoldIcon fontSize="small" />
                  </Button>
                  <Button size="small" onClick={() => runCommand("italic")}>
                    <FormatItalicIcon fontSize="small" />
                  </Button>
                  <Button size="small" onClick={() => runCommand("underline")}>
                    <FormatUnderlinedIcon fontSize="small" />
                  </Button>
                  <Button
                    size="small"
                    onClick={() => runCommand("formatBlock", "<h1>")}
                  >
                    H1
                  </Button>
                  <Button
                    size="small"
                    onClick={() => runCommand("formatBlock", "<h2>")}
                  >
                    H2
                  </Button>
                  <Button
                    size="small"
                    onClick={() => runCommand("formatBlock", "<p>")}
                  >
                    P
                  </Button>
                  <Button
                    size="small"
                    onClick={() => runCommand("insertUnorderedList")}
                  >
                    <FormatListBulletedIcon fontSize="small" />
                  </Button>
                  <Button
                    size="small"
                    onClick={() => runCommand("insertOrderedList")}
                  >
                    <FormatListNumberedIcon fontSize="small" />
                  </Button>
                  <Button
                    size="small"
                    onClick={() => runCommand("insertHorizontalRule")}
                  >
                    <HorizontalRuleIcon fontSize="small" />
                  </Button>
                  <Button
                    size="small"
                    onClick={() => runCommand("fontSize", "2")}
                  >
                    S
                  </Button>
                  <Button
                    size="small"
                    onClick={() => runCommand("fontSize", "3")}
                  >
                    M
                  </Button>
                  <Button
                    size="small"
                    onClick={() => runCommand("fontSize", "5")}
                  >
                    L
                  </Button>
                </Box>

                <Box
                  ref={editorRef}
                  contentEditable
                  dir="ltr"
                  suppressContentEditableWarning
                  sx={{
                    flex: 1,
                    minHeight: 0,
                    overflowY: "auto",
                    border: "1px solid rgba(255,255,255,0.2)",
                    borderRadius: "8px",
                    p: 2,
                    outline: "none",
                    backgroundColor: "rgba(0,0,0,0.2)",
                    direction: "ltr",
                    textAlign: "left",
                    unicodeBidi: "embed",
                    "& *": {
                      direction: "ltr",
                      textAlign: "left",
                    },
                  }}
                />
                <Box
                  sx={{
                    border: "1px solid rgba(255,255,255,0.2)",
                    borderRadius: "8px",
                    p: 1.5,
                    backgroundColor: "rgba(255,255,255,0.03)",
                  }}
                >
                  <Box sx={{ fontSize: "0.9rem", fontWeight: 700, mb: 1 }}>
                    Dynamic Tags
                  </Box>
                  <Box sx={{ display: "grid", gap: 1 }}>
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                        flexWrap: "wrap",
                      }}
                    >
                      <Box sx={{ minWidth: 110, opacity: 0.85 }}>Customer</Box>
                      <Box
                        sx={{
                          fontFamily: "monospace",
                          px: 1,
                          py: 0.25,
                          borderRadius: "6px",
                          backgroundColor: "rgba(25,118,210,0.2)",
                          border: "1px solid rgba(25,118,210,0.45)",
                        }}
                      >
                        {"<CustomerName>"}
                      </Box>
                    </Box>
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                        flexWrap: "wrap",
                      }}
                    >
                      <Box sx={{ minWidth: 110, opacity: 0.85 }}>
                        Project ID
                      </Box>
                      <Box
                        sx={{
                          fontFamily: "monospace",
                          px: 1,
                          py: 0.25,
                          borderRadius: "6px",
                          backgroundColor: "rgba(25,118,210,0.2)",
                          border: "1px solid rgba(25,118,210,0.45)",
                        }}
                      >
                        {"<ProjectID>"}
                      </Box>
                    </Box>
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                        flexWrap: "wrap",
                      }}
                    >
                      <Box sx={{ minWidth: 110, opacity: 0.85 }}>
                        Contract Date
                      </Box>
                      <Box
                        sx={{
                          fontFamily: "monospace",
                          px: 1,
                          py: 0.25,
                          borderRadius: "6px",
                          backgroundColor: "rgba(25,118,210,0.2)",
                          border: "1px solid rgba(25,118,210,0.45)",
                        }}
                      >
                        {"<Date>"}
                      </Box>
                    </Box>
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                        flexWrap: "wrap",
                      }}
                    >
                      <Box sx={{ minWidth: 110, opacity: 0.85 }}>
                        Customer NRIC
                      </Box>
                      <Box
                        sx={{
                          fontFamily: "monospace",
                          px: 1,
                          py: 0.25,
                          borderRadius: "6px",
                          backgroundColor: "rgba(25,118,210,0.2)",
                          border: "1px solid rgba(25,118,210,0.45)",
                        }}
                      >
                        {"<CustomerNRIC>"}
                      </Box>
                    </Box>
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                        flexWrap: "wrap",
                      }}
                    >
                      <Box sx={{ minWidth: 110, opacity: 0.85 }}>
                        Address
                      </Box>
                      <Box
                        sx={{
                          fontFamily: "monospace",
                          px: 1,
                          py: 0.25,
                          borderRadius: "6px",
                          backgroundColor: "rgba(25,118,210,0.2)",
                          border: "1px solid rgba(25,118,210,0.45)",
                        }}
                      >
                        {"<Address>"}
                      </Box>
                    </Box>
                  </Box>
                </Box>
              </Box>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default TheContractEditor;

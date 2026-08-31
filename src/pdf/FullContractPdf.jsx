import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: {
    padding: 28,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#1a1a1a",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  docLogo: {
    width: 190,
    height: 62.1,
    objectFit: "contain",
  },
  companyInfo: {
    alignItems: "flex-end",
    width: "45%",
    textAlign: "right",
  },
  companyName: {
    fontSize: 12,
    fontWeight: 700,
  },
  ssm: {
    fontSize: 9,
    fontWeight: 700,
  },
  address: {
    fontSize: 9,
  },
  title: {
    fontSize: 16,
    fontWeight: 700,
    textAlign: "right",
    marginBottom: 10,
  },
  topInfoRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 10,
  },
  topInfoBox: {
    flex: 1,
    backgroundColor: "#f2f2f2",
    borderRadius: 4,
    padding: 8,
  },
  topInfoLabel: {
    fontWeight: 700,
  },
  paneContainerOuter: {
    padding: 12,
    borderRadius: 5,
    backgroundColor: "#f5f5f5",
    marginBottom: 8,
  },
  paneContainerInner: {
    flexDirection: "row",
    marginBottom: 8,
    gap: 12,
  },
  subPane: {
    fontSize: 8,
    fontWeight: 400,
    marginBottom: 2,
  },
  mainPane: {
    fontSize: 10,
    fontWeight: 600,
  },
  sectionWrap: {
    marginTop: 12,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: 700,
    marginBottom: 8,
  },
  numberedRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  numberedIndex: {
    width: 20,
    fontWeight: 700,
  },
  numberedText: {
    flex: 1,
    lineHeight: 1,
  },
  termDetailBox: {
    marginLeft: 20,
    marginBottom: 10,
    borderRadius: 4,
    paddingTop: 10,
    backgroundColor: "#f3f4f6",
    borderLeftWidth: 2,
    borderLeftColor: "#1f2937",
  },
  termDetailText: {
    lineHeight: 1,
    padding: 6,
  },
  contractBlock: {
    marginBottom: 6,
    lineHeight: 1,
  },
  contractH1: {
    fontSize: 16,
    fontWeight: 700,
    marginTop: 10,
    marginBottom: 8,
  },
  contractH2: {
    fontSize: 13,
    fontWeight: 700,
    marginTop: 8,
    marginBottom: 6,
  },
  contractH3: {
    fontSize: 11,
    fontWeight: 700,
    marginTop: 6,
    marginBottom: 4,
  },
  contractParagraph: {
    marginBottom: 6,
    lineHeight: 1.45,
  },
  contractStyledParagraph: {
    marginBottom: 8,
    lineHeight: 1.45,
  },
  contractListRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 5,
  },
  contractListMarker: {
    width: 18,
    fontWeight: 700,
  },
  contractListText: {
    flex: 1,
    lineHeight: 1,
  },
  contractDivider: {
    borderBottomWidth: 1,
    borderBottomColor: "#4b5563",
    marginTop: 8,
    marginBottom: 10,
  },
  tableHeader: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#d0d0d0",
    paddingBottom: 4,
    marginBottom: 4,
    fontWeight: 600,
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 3,
    borderBottomWidth: 0.5,
    borderBottomColor: "#e6e6e6",
  },
  tbcTableRow: {
    backgroundColor: "#fff7cc",
  },
  cancelledTableRow: {
    backgroundColor: "#ffe1e1",
  },
  subtotalRow: {
    flexDirection: "row",
    paddingVertical: 4,
    backgroundColor: "#111111",
    color: "#ffffff",
  },
  colJob: { width: "46%", paddingLeft: 6 },
  itemDescription: {
    marginTop: 2,
    fontSize: 7,
    lineHeight: 1.3,
    color: "#666666",
  },
  colQty: { width: "8%", textAlign: "right" },
  colUnit: { width: "8%", textAlign: "center" },
  colPrice: { width: "19%", textAlign: "right" },
  colAmount: { width: "19%", textAlign: "right", paddingRight: 6 },
  areaRow: {
    flexDirection: "row",
    paddingVertical: 4,
  },
  areaBadge: {
    backgroundColor: "#e0e0e0",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    alignSelf: "flex-start",
  },
  areaBadgeText: {
    fontSize: 9,
  },
  totals: {
    marginTop: 12,
    alignItems: "flex-end",
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    width: "40%",
    marginBottom: 2,
  },
  subItem: {
    marginLeft: 12,
    lineHeight: 1,
  },
  noteItem: {
    marginLeft: 24,
    lineHeight: 1,
  },
  quotationSectionTitle: {
    marginTop: 12,
    marginBottom: 6,
    fontSize: 10,
    backgroundColor: "#e5e5e5",
    padding: 3,
    fontWeight: 600,
  },
});

function toNumber(value) {
  if (value === undefined || value === null || value === "") return 0;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

function toBoolean(value) {
  return value === true || String(value).toLowerCase() === "true";
}

function isTbcRow(row) {
  return toBoolean(row?.tbc ?? row?.TBC);
}

function isCancelledRow(row) {
  return toBoolean(row?.cancel ?? row?.Cancel ?? row?.cancelled ?? row?.Cancelled);
}

function resolveRowHighlightColor(row) {
  if (!toBoolean(row?.highlight ?? row?.HL)) return null;
  const color = String(row?.highlightColor || "");
  return /^#[0-9a-f]{6}$/i.test(color) ? color : "#fff7cc";
}

function isHiddenRow(row) {
  return toBoolean(row?.hide ?? row?.Hide);
}

function formatRm(value) {
  return `RM ${toNumber(value).toLocaleString("en-MY", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDueDate(value) {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function parseTermDateValue(term) {
  const raw = term?.dueDate || term?.date || "";
  if (!raw) return Number.POSITIVE_INFINITY;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return Number.POSITIVE_INFINITY;
  return parsed.getTime();
}

function resolveAmount(row) {
  if (isHiddenRow(row)) return 0;
  if (isTbcRow(row) || isCancelledRow(row)) {
    const quantity = toNumber(row?.quantity ?? row?.qty);
    const unitPrice = toNumber(
      row?.unitPrice ?? row?.unit_price ?? row?.newCost ?? row?.new_cost,
    );
    return quantity * unitPrice;
  }
  if (row?.amount !== undefined && row?.amount !== null && row?.amount !== "") {
    return toNumber(row.amount);
  }
  const quantity = toNumber(row?.quantity ?? row?.qty);
  const price = toNumber(
    row?.newCost ?? row?.new_cost ?? row?.unitPrice ?? row?.unit_price,
  );
  return quantity * price;
}

function resolveUnitPrice(row) {
  if (isTbcRow(row) || isCancelledRow(row)) {
    return toNumber(
      row?.unitPrice ?? row?.unit_price ?? row?.newCost ?? row?.new_cost,
    );
  }
  const amount = resolveAmount(row);
  const quantity = toNumber(row?.quantity ?? row?.qty);
  if (!quantity) return 0;
  return amount / quantity;
}

function inferInlineTextStyle(htmlSnippet) {
  const source = String(htmlSnippet || "");
  if (!source.trim()) return null;
  const style = {};

  const pxSizeMatch = source.match(/font-size\s*:\s*([\d.]+)px/i);
  if (pxSizeMatch?.[1]) {
    const parsed = Number(pxSizeMatch[1]);
    if (Number.isFinite(parsed) && parsed > 0) {
      style.fontSize = parsed;
    }
  }

  if (style.fontSize === undefined) {
    const htmlFontSizeMatch = source.match(/<font[^>]*size=["']?(\d+)["']?/i);
    if (htmlFontSizeMatch?.[1]) {
      const htmlSize = Number(htmlFontSizeMatch[1]);
      const sizeMap = { 1: 8, 2: 10, 3: 12, 4: 14, 5: 18, 6: 24, 7: 32 };
      if (Number.isFinite(htmlSize) && sizeMap[htmlSize]) {
        style.fontSize = sizeMap[htmlSize];
      }
    }
  }

  const weightMatch = source.match(/font-weight\s*:\s*([^;"']+)/i);
  if (weightMatch?.[1]) {
    const weightValue = String(weightMatch[1]).trim().toLowerCase();
    if (weightValue === "bold") style.fontWeight = 700;
    if (/^\d+$/.test(weightValue)) style.fontWeight = Number(weightValue);
  } else if (/<(strong|b)\b/i.test(source)) {
    style.fontWeight = 700;
  }

  const letterSpacingMatch = source.match(/letter-spacing\s*:\s*([\d.]+)px/i);
  if (letterSpacingMatch?.[1]) {
    const parsed = Number(letterSpacingMatch[1]);
    if (Number.isFinite(parsed)) style.letterSpacing = parsed;
  }

  return Object.keys(style).length ? style : null;
}

function parseInlineRunsFromHtmlSnippet(htmlSnippet, fallbackText = "") {
  const raw = String(htmlSnippet || "").trim();
  if (!raw || typeof DOMParser === "undefined") {
    const text = String(fallbackText || "");
    return text ? [{ text }] : [];
  }
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div>${raw}</div>`, "text/html");
    const root = doc.body.firstElementChild;
    if (!root) {
      const text = String(fallbackText || "");
      return text ? [{ text }] : [];
    }

    const runs = [];
    const pushRun = (run) => {
      const text = String(run?.text || "");
      if (!text) return;
      const prev = runs[runs.length - 1];
      const sameStyle =
        prev &&
        Boolean(prev.bold) === Boolean(run.bold) &&
        Boolean(prev.italic) === Boolean(run.italic) &&
        Boolean(prev.underline) === Boolean(run.underline);
      if (sameStyle) {
        prev.text += text;
        return;
      }
      runs.push({
        text,
        bold: Boolean(run.bold),
        italic: Boolean(run.italic),
        underline: Boolean(run.underline),
      });
    };

    const walk = (node, state) => {
      if (!node) return;
      if (node.nodeType === 3) {
        pushRun({ ...state, text: node.nodeValue || "" });
        return;
      }
      if (node.nodeType !== 1) return;
      const tag = String(node.tagName || "").toLowerCase();
      if (tag === "br") {
        pushRun({ ...state, text: "\n" });
        return;
      }

      const styleAttr = String(node.getAttribute?.("style") || "").toLowerCase();
      const weightMatch = styleAttr.match(/font-weight\s*:\s*([^;]+)/i);
      const weightValue = String(weightMatch?.[1] || "").trim().toLowerCase();
      const numericWeight = /^\d+$/.test(weightValue) ? Number(weightValue) : 0;
      const hasBoldStyle =
        weightValue === "bold" || (Number.isFinite(numericWeight) && numericWeight >= 600);
      const hasItalicStyle =
        /font-style\s*:\s*italic/i.test(styleAttr) || /font-style\s*:\s*oblique/i.test(styleAttr);
      const hasUnderlineStyle = /text-decoration[^;]*underline/i.test(styleAttr);

      const nextState = {
        bold: state.bold || tag === "b" || tag === "strong" || hasBoldStyle,
        italic: state.italic || tag === "i" || tag === "em" || hasItalicStyle,
        underline: state.underline || tag === "u" || hasUnderlineStyle,
      };

      Array.from(node.childNodes || []).forEach((child) => walk(child, nextState));
    };

    Array.from(root.childNodes || []).forEach((child) =>
      walk(child, { bold: false, italic: false, underline: false }),
    );

    if (!runs.length) {
      const text = String(fallbackText || "");
      return text ? [{ text }] : [];
    }
    return runs;
  } catch {
    const text = String(fallbackText || "");
    return text ? [{ text }] : [];
  }
}

function shouldRenderAsSectionTitle(block = {}, inlineStyle = null) {
  const text = String(block?.text || "").trim();
  if (!text) return false;
  const type = String(block?.type || "").toLowerCase();
  if (type === "h1" || type === "h2" || type === "h3") return true;
  const looksBold = Number(inlineStyle?.fontWeight || 0) >= 700;
  const looksLarge = Number(inlineStyle?.fontSize || 0) >= 16;
  const shortTitle = text.length <= 80;
  return looksBold && looksLarge && shortTitle;
}

function normalizeContractBlocks(blocks = []) {
  const normalized = [];
  for (let i = 0; i < blocks.length; i += 1) {
    const current = blocks[i] || {};
    const currentText = String(current?.text || "").trim();
    const next = blocks[i + 1] || null;
    const nextText = String(next?.text || "").trim();

    // Handle editor output that splits numbered list as:
    // "1." (p) followed by content paragraph (p)
    if (
      current?.kind === "p" &&
      /^\d+[.)]?$/.test(currentText) &&
      next &&
      next.kind === "p" &&
      nextText
    ) {
      normalized.push({
        kind: "ol",
        items: [nextText],
      });
      i += 1;
      continue;
    }

    normalized.push(current);
  }

  return normalized.map((block, index) => {
    if (block?.kind !== "p") return block;
    if (block?.asSectionTitle) return block;
    const text = String(block?.text || "").trim();
    if (!text) return block;
    const next = normalized[index + 1] || null;
    const looksLikeTitle = text.length <= 80;
    const followedByList = next?.kind === "ol" || next?.kind === "ul";
    if (looksLikeTitle && followedByList) {
      return { ...block, asSectionTitle: true };
    }
    return block;
  });
}

function contractJsonToBlocks(contractJson) {
  if (!contractJson) return [];
  if (typeof contractJson === "string") {
    return [{ kind: "p", text: contractJson }];
  }
  const parseFromRawHtml = () => {
    const rawHtml = String(contractJson?.rawHtml || "").trim();
    if (!rawHtml || typeof DOMParser === "undefined") return [];
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(`<div>${rawHtml}</div>`, "text/html");
      const root = doc.body.firstElementChild;
      if (!root) return [];
      const parsedBlocks = [];
      const walkNodes = (nodes) => {
        Array.from(nodes || []).forEach((node) => {
          const tag = String(node?.tagName || "").toLowerCase();
          if (!tag) return;
          if (tag === "h1" || tag === "h2" || tag === "h3") {
            const text = String(node.textContent || "").trim();
            if (text) {
              parsedBlocks.push({
                kind: tag,
                text,
                runs: parseInlineRunsFromHtmlSnippet(node.innerHTML || "", text),
              });
            }
            return;
          }
          if (tag === "p") {
            const text = String(node.textContent || "").trim();
            if (text) {
              const inlineStyle = inferInlineTextStyle(node.outerHTML || "");
              parsedBlocks.push({
                kind: "p",
                text,
                runs: parseInlineRunsFromHtmlSnippet(node.innerHTML || "", text),
                inlineStyle,
                asSectionTitle: shouldRenderAsSectionTitle(
                  { type: "p", text },
                  inlineStyle,
                ),
              });
            }
            return;
          }
          if (tag === "ul" || tag === "ol") {
            const items = Array.from(node.querySelectorAll(":scope > li"))
              .map((li) => {
                const text = String(li.textContent || "").trim();
                return text
                  ? {
                      text,
                      runs: parseInlineRunsFromHtmlSnippet(li.innerHTML || "", text),
                    }
                  : null;
              })
              .filter(Boolean);
            if (items.length) parsedBlocks.push({ kind: tag, items });
            return;
          }
          if (tag === "hr") {
            parsedBlocks.push({ kind: "line" });
            return;
          }
          if (tag === "br") return;
          if (node.children?.length) {
            walkNodes(node.children);
            return;
          }
          const fallbackText = String(node.textContent || "").trim();
          if (fallbackText) parsedBlocks.push({ kind: "p", text: fallbackText });
        });
      };
      walkNodes(root.children);
      return normalizeContractBlocks(parsedBlocks);
    } catch {
      return [];
    }
  };

  const rawHtmlBlocks = parseFromRawHtml();
  if (rawHtmlBlocks.length) return rawHtmlBlocks;

  const blocks = Array.isArray(contractJson?.blocks) ? contractJson.blocks : [];
  if (!blocks.length) {
    const plainText = String(contractJson?.plainText || "").trim();
    return plainText ? [{ kind: "p", text: plainText }] : [];
  }

  const normalized = [];
  const splitInlineOrderedItems = (text) => {
    const source = String(text || "").replace(/\s+/g, " ").trim();
    if (!source) return null;
    const regex = /(\d+)[.)]\s+/g;
    const markers = [];
    let match;
    while ((match = regex.exec(source)) !== null) {
      markers.push({
        index: match.index,
        markerLength: match[0].length,
      });
    }
    if (markers.length < 2) return null;

    const firstMarkerIndex = markers[0].index;
    const intro = source.slice(0, firstMarkerIndex).trim();
    const items = markers
      .map((entry, idx) => {
        const start = entry.index + entry.markerLength;
        const end = idx < markers.length - 1 ? markers[idx + 1].index : source.length;
        return source.slice(start, end).trim();
      })
      .filter(Boolean);
    if (items.length < 2) return null;
    return { intro, items };
  };

  blocks.forEach((block) => {
    const type = String(block?.type || "p").toLowerCase();
    if (type === "hr" || /<hr\b/i.test(String(block?.html || ""))) {
      normalized.push({ kind: "line" });
      return;
    }
    const inlineStyle = inferInlineTextStyle(block?.html || "");
    if (type === "ul" || type === "ol") {
      let items = [];
      if (typeof block?.html === "string" && block.html.trim() && typeof DOMParser !== "undefined") {
        try {
          const parser = new DOMParser();
          const doc = parser.parseFromString(`<div>${block.html}</div>`, "text/html");
          const root = doc.body.firstElementChild;
          const listNode =
            root?.querySelector?.("ul,ol") ||
            (["ul", "ol"].includes(String(root?.tagName || "").toLowerCase()) ? root : null);
          if (listNode) {
            items = Array.from(listNode.querySelectorAll(":scope > li"))
              .map((li) => {
                const text = String(li.textContent || "").trim();
                return text
                  ? {
                      text,
                      runs: parseInlineRunsFromHtmlSnippet(li.innerHTML || "", text),
                    }
                  : null;
              })
              .filter(Boolean);
          }
        } catch {
          items = [];
        }
      }
      if (!items.length) {
        items = (Array.isArray(block?.items) ? block.items : [])
          .map((item) => {
            const text = String(item || "").trim();
            return text ? { text } : null;
          })
          .filter(Boolean);
      }
      if (items.length) normalized.push({ kind: type, items });
      return;
    }
    const text = String(block?.text || "").trim();
    if (!text) return;
    const inlineOrdered = splitInlineOrderedItems(text);
    if (inlineOrdered) {
      if (inlineOrdered.intro) {
        normalized.push({ kind: "p", text: inlineOrdered.intro });
      }
      normalized.push({ kind: "ol", items: inlineOrdered.items });
      return;
    }
    if (type === "h1" || type === "h2" || type === "h3") {
      normalized.push({
        kind: type,
        text,
        runs: parseInlineRunsFromHtmlSnippet(block?.html || "", text),
      });
      return;
    }
    normalized.push({
      kind: "p",
      text,
      runs: parseInlineRunsFromHtmlSnippet(block?.html || "", text),
      inlineStyle,
      asSectionTitle: shouldRenderAsSectionTitle(block, inlineStyle),
    });
  });
  return normalizeContractBlocks(normalized);
}

function FullContractPdf({
  project,
  sections = [],
  headingId,
  customerName,
  organizationName = "",
  addressText,
  customerNric = "",
  contractDate = "",
  quoteSubtotal = "RM 0.00",
  discountText = "0%",
  totalCost = "RM 0.00",
  paymentTerms = [],
  contractItems = [],
  contractContent = null,
  company = {},
}) {
  const attrs = project?.attributes || project || {};
  const reference = headingId || attrs?.projectID || attrs?.projectId || "Project";
  const dynamicTagValues = {
    "<CustomerName>": customerName || "-",
    "<ProjectID>": reference || "-",
    "<Date>": contractDate || "-",
    "<CustomerNRIC>": customerNric || "-",
    "<Address>": addressText || "-",
    "<Adress>": addressText || "-",
  };
  const dynamicTagPattern =
    /(<CustomerName>|<ProjectID>|<Date>|<CustomerNRIC>|<Address>|<Adress>)/g;
  const toRunStyle = (run) => {
    const style = {};
    if (run?.bold) {
      style.fontFamily = "Helvetica-Bold";
      style.fontWeight = 700;
    }
    if (run?.italic) {
      style.fontStyle = "italic";
    }
    if (run?.underline) {
      style.textDecoration = "underline";
    }
    return Object.keys(style).length ? style : undefined;
  };
  const renderDynamicRuns = (runs, fallbackText, keyPrefix) => {
    const safeRuns =
      Array.isArray(runs) && runs.length
        ? runs
        : [{ text: String(fallbackText ?? "") }];
    const nodes = [];
    safeRuns.forEach((run, runIndex) => {
      const rawText = String(run?.text || "");
      if (!rawText) return;
      const runStyle = toRunStyle(run);
      const parts = rawText.split(dynamicTagPattern).filter((part) => part !== "");
      parts.forEach((part, partIndex) => {
        if (Object.prototype.hasOwnProperty.call(dynamicTagValues, part)) {
          nodes.push(
            <Text
              key={`${keyPrefix}-${runIndex}-${partIndex}`}
              style={[
                runStyle,
                { fontFamily: "Helvetica-Bold", fontWeight: 700 },
              ]}
            >
              {dynamicTagValues[part]}
            </Text>,
          );
          return;
        }
        nodes.push(
          <Text key={`${keyPrefix}-${runIndex}-${partIndex}`} style={runStyle}>
            {part}
          </Text>,
        );
      });
    });
    return nodes.length ? nodes : <Text>{fallbackText || ""}</Text>;
  };
  const renderDynamicText = (value, baseStyle, keyPrefix, suffix = "") => {
    const source = String(value ?? "");
    const wholeTagMatch = source.trim().match(
      /^(<CustomerName>|<ProjectID>|<Date>|<CustomerNRIC>|<Address>|<Adress>)$/,
    );
    if (wholeTagMatch?.[1]) {
      return (
        <Text style={[baseStyle, { fontFamily: "Helvetica-Bold", fontWeight: 700 }]}>
          {dynamicTagValues[wholeTagMatch[1]]}
          {suffix || ""}
        </Text>
      );
    }
    const parts = source.split(dynamicTagPattern).filter((part) => part !== "");
    return (
      <Text style={baseStyle}>
        {parts.map((part, index) => {
          if (Object.prototype.hasOwnProperty.call(dynamicTagValues, part)) {
            return (
              <Text
                key={`${keyPrefix}-${index}`}
                style={{ fontFamily: "Helvetica-Bold", fontWeight: 700 }}
              >
                {dynamicTagValues[part]}
              </Text>
            );
          }
          return <Text key={`${keyPrefix}-${index}`}>{part}</Text>;
        })}
        {suffix ? <Text>{suffix}</Text> : null}
      </Text>
    );
  };
  const safePaymentTerms = Array.isArray(paymentTerms) ? paymentTerms : [];
  const safeContractItems = Array.isArray(contractItems) ? contractItems : [];
  const grandTotalValue = toNumber(String(totalCost).replace(/[^\d.-]/g, ""));
  const visiblePaymentTerms = safePaymentTerms.filter((term) => term?.term);
  const orderedPaymentTerms = (() => {
    const nonDefaults = visiblePaymentTerms.filter((term) => !term?.isDefault);
    const defaults = visiblePaymentTerms
      .filter((term) => term?.isDefault)
      .sort((a, b) => parseTermDateValue(a) - parseTermDateValue(b));
    return [...nonDefaults, ...defaults];
  })();
  const explicitTermAmount = visiblePaymentTerms
    .filter((term) => !term?.isDefault)
    .reduce(
      (sum, term) => sum + (grandTotalValue * toNumber(term?.percentage)) / 100,
      0,
    );
  const contractBlocks = contractJsonToBlocks(contractContent);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.headerRow}>
          {company.docLogoUrl ? <Image src={company.docLogoUrl} style={styles.docLogo} /> : <View />}
          <View style={styles.companyInfo}>
            <Text style={styles.companyName}>{company.name || "-"}</Text>
            <Text style={styles.ssm}>{company.ssm || ""}</Text>
            <Text style={styles.address}>{company.address || "-"}</Text>
          </View>
        </View>
        <Text style={styles.title}>Full Contract</Text>

        <View style={styles.topInfoRow}>
          <View style={styles.topInfoBox}>
            <Text style={styles.topInfoLabel}>To :</Text>
            {renderDynamicText(customerName || "-", undefined, "to")}
            <Text>(hereinafter referred to as "the Client")</Text>
          </View>
          <View style={styles.topInfoBox}>
            <Text style={styles.topInfoLabel}>Address :</Text>
            {renderDynamicText(addressText || "-", undefined, "address")}
            <Text>(hereinafter referred to as "said Project Site")</Text>
          </View>
        </View>

        <View style={styles.sectionWrap}>
          <Text style={styles.sectionTitle}>Terms and Conditions</Text>
          {orderedPaymentTerms.map((term, index) => {
            const isDefault = Boolean(term?.isDefault);
            const computedAmount = isDefault
              ? Math.max(grandTotalValue - explicitTermAmount, 0)
              : (grandTotalValue * toNumber(term?.percentage)) / 100;
            return (
              <View key={`term-${index}`}>
                <View style={styles.numberedRow}>
                  <Text style={styles.numberedIndex}>{`${index + 1})`}</Text>
                  {renderDynamicText(
                    term.term || "",
                    styles.numberedText,
                    `term-title-${index}`,
                    isDefault ? "" : " :-",
                  )}
                </View>
                {!isDefault ? (
                  <View style={styles.termDetailBox}>
                    <Text style={styles.termDetailText}>
                      <Text style={{ fontWeight: 700 }}>{formatRm(computedAmount)}</Text>
                      {" to be paid to "}
                      <Text style={{ fontWeight: 700 }}>{company?.name || "-"}</Text>
                      {" on or before "}
                      <Text style={{ fontWeight: 700 }}>
                        {formatDueDate(term?.dueDate || term?.date || "")}
                      </Text>
                    </Text>
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>

        <View style={styles.sectionWrap}>
          {contractBlocks.length ? (
            contractBlocks.map((block, index) => {
              if (block.kind === "h1") {
                return (
                  <Text key={`contract-block-${index}`} style={styles.contractH1}>
                    {renderDynamicRuns(block?.runs, block.text, `contract-h1-${index}`)}
                  </Text>
                );
              }
              if (block.kind === "h2") {
                return (
                  <Text key={`contract-block-${index}`} style={styles.contractH2}>
                    {renderDynamicRuns(block?.runs, block.text, `contract-h2-${index}`)}
                  </Text>
                );
              }
              if (block.kind === "h3") {
                return (
                  <Text key={`contract-block-${index}`} style={styles.contractH3}>
                    {renderDynamicRuns(block?.runs, block.text, `contract-h3-${index}`)}
                  </Text>
                );
              }
              if (block.kind === "ul" || block.kind === "ol") {
                return (
                  <View key={`contract-block-${index}`}>
                    {block.items.map((item, itemIndex) => (
                      <View key={`contract-li-${index}-${itemIndex}`} style={styles.contractListRow}>
                        <Text style={styles.contractListMarker}>
                          {block.kind === "ol" ? `${itemIndex + 1}.` : "•"}
                        </Text>
                        <Text style={styles.contractListText}>
                          {renderDynamicRuns(
                            item?.runs,
                            item?.text || item || "",
                            `contract-li-${index}-${itemIndex}`,
                          )}
                        </Text>
                      </View>
                    ))}
                  </View>
                );
              }
              if (block.kind === "line") {
                return <View key={`contract-block-${index}`} style={styles.contractDivider} />;
              }
              return (
                <Text
                  key={`contract-block-${index}`}
                  style={
                    block?.asSectionTitle
                      ? styles.sectionTitle
                      : block?.inlineStyle
                      ? [styles.contractStyledParagraph, block.inlineStyle]
                      : styles.contractParagraph
                  }
                >
                  {renderDynamicRuns(block?.runs, block.text, `contract-p-${index}`)}
                </Text>
              );
            })
          ) : (
            <Text style={styles.contractBlock}>No active contract content.</Text>
          )}
        </View>

        <View style={styles.sectionWrap}>
          <View style={styles.paneContainerOuter}>
            <View style={styles.paneContainerInner}>
              <View>
                <Text style={styles.subPane}>Quotation No.</Text>
                <Text style={styles.mainPane}>{reference}-QT</Text>
              </View>
              <View>
                <Text style={styles.subPane}>Quotation for</Text>
                {renderDynamicText(customerName || "-", styles.mainPane, "quote-customer")}
              </View>
              <View>
                <Text style={styles.subPane}>Organization</Text>
                {renderDynamicText(
                  organizationName || "~no info",
                  styles.mainPane,
                  "quote-org",
                )}
              </View>
            </View>
            <View>
              <Text style={styles.subPane}>Address</Text>
              {renderDynamicText(addressText || "-", styles.mainPane, "quote-address")}
            </View>
          </View>
          {sections.map((section, sectionIndex) => (
            <View key={`section-${sectionIndex}`}>
              <Text style={styles.quotationSectionTitle}>
                {section?.label || `Section ${sectionIndex + 1}`}
              </Text>
              <View style={styles.tableHeader}>
                <Text style={styles.colJob}>Job Order</Text>
                <Text style={styles.colQty}>Qty</Text>
                <Text style={styles.colUnit}>Unit</Text>
                <Text style={styles.colPrice}>Unit Price</Text>
                <Text style={styles.colAmount}>Amount</Text>
              </View>
              {(() => {
                const rows = (section?.rows || []).filter((row) => !isHiddenRow(row));
                const hasArea = rows.some(
                  (row) => String(row?.area || "").trim() !== "",
                );
                if (!hasArea) {
                  return rows.map((row, rowIndex) => {
                    const amount = resolveAmount(row);
                    const price = resolveUnitPrice(row);
                    const rowIsTbc = isTbcRow(row);
                    const rowIsCancelled = isCancelledRow(row);
                    const rowHighlightColor = resolveRowHighlightColor(row);
                    return (
                      <View
                        key={`row-${sectionIndex}-${rowIndex}`}
                        style={[
                          styles.tableRow,
                          rowHighlightColor
                            ? { backgroundColor: rowHighlightColor }
                            : null,
                          rowIsTbc && styles.tbcTableRow,
                          rowIsCancelled && styles.cancelledTableRow,
                        ]}
                      >
                        <View style={styles.colJob}>
                          {renderDynamicText(
                            row?.jobOrder || "-",
                            undefined,
                            `job-${sectionIndex}-${rowIndex}`,
                            rowIsCancelled ? " (CANCEL)" : rowIsTbc ? " (TBC)" : "",
                          )}
                          {row?.itemDescription ? (
                            <Text style={styles.itemDescription}>
                              {row.itemDescription}
                            </Text>
                          ) : null}
                        </View>
                        <Text style={styles.colQty}>
                          {row?.quantity ?? row?.qty ?? "-"}
                        </Text>
                        <Text style={styles.colUnit}>{row?.unit || "-"}</Text>
                        <Text style={styles.colPrice}>
                          {formatRm(price)}
                        </Text>
                        <Text style={styles.colAmount}>
                          {formatRm(amount)}
                        </Text>
                      </View>
                    );
                  });
                }
                const groups = rows.reduce(
                  (acc, row) => {
                    const key = String(row?.area || "General");
                    if (!acc.map.has(key)) {
                      acc.map.set(key, acc.list.length);
                      acc.list.push({ label: key, rows: [] });
                    }
                    acc.list[acc.map.get(key)].rows.push(row);
                    return acc;
                  },
                  { list: [], map: new Map() },
                );
                return groups.list.map((group, groupIndex) => (
                  <View key={`group-${sectionIndex}-${groupIndex}`}>
                    <View style={styles.areaRow}>
                      <View style={styles.colJob}>
                        <View style={styles.areaBadge}>
                          <Text style={styles.areaBadgeText}>{group.label}</Text>
                        </View>
                      </View>
                      <Text style={styles.colQty} />
                      <Text style={styles.colUnit} />
                      <Text style={styles.colPrice} />
                      <Text style={styles.colAmount} />
                    </View>
                    {group.rows.map((row, rowIndex) => {
                      const amount = resolveAmount(row);
                      const price = resolveUnitPrice(row);
                      const rowIsTbc = isTbcRow(row);
                      const rowIsCancelled = isCancelledRow(row);
                      const rowHighlightColor = resolveRowHighlightColor(row);
                      return (
                        <View
                          key={`row-${sectionIndex}-${groupIndex}-${rowIndex}`}
                          style={[
                            styles.tableRow,
                            rowHighlightColor
                              ? { backgroundColor: rowHighlightColor }
                              : null,
                            rowIsTbc && styles.tbcTableRow,
                            rowIsCancelled && styles.cancelledTableRow,
                          ]}
                        >
                          <View style={styles.colJob}>
                            {renderDynamicText(
                              row?.jobOrder || "-",
                              undefined,
                              `job-${sectionIndex}-${groupIndex}-${rowIndex}`,
                              rowIsCancelled ? " (CANCEL)" : rowIsTbc ? " (TBC)" : "",
                            )}
                            {row?.itemDescription ? (
                              <Text style={styles.itemDescription}>
                                {row.itemDescription}
                              </Text>
                            ) : null}
                          </View>
                          <Text style={styles.colQty}>
                            {row?.quantity ?? row?.qty ?? "-"}
                          </Text>
                          <Text style={styles.colUnit}>{row?.unit || "-"}</Text>
                          <Text style={styles.colPrice}>
                            {formatRm(price)}
                          </Text>
                          <Text style={styles.colAmount}>
                            {formatRm(amount)}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                ));
              })()}
              <View style={styles.subtotalRow}>
                <Text style={styles.colJob}>Total</Text>
                <Text style={styles.colQty} />
                <Text style={styles.colUnit} />
                <Text style={styles.colPrice} />
                <Text style={styles.colAmount}>
                  {formatRm(
                    (section?.rows || []).reduce(
                      (sum, row) =>
                        sum +
                        (isTbcRow(row) || isCancelledRow(row)
                          ? 0
                          : resolveAmount(row)),
                      0,
                    ),
                  )}
                </Text>
              </View>
            </View>
          ))}
          <View style={styles.totals}>
            <View style={styles.totalRow}>
              <Text>Subtotal</Text>
              <Text>{quoteSubtotal}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text>Discount</Text>
              <Text>{discountText}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text>Grand Total</Text>
              <Text>{totalCost}</Text>
            </View>
          </View>
        </View>

        <View style={styles.sectionWrap}>
          <Text style={styles.sectionTitle}>Remarks</Text>
          {safeContractItems.length ? (
            safeContractItems.map((item, index) => (
              <View key={`remark-${index}`}>
                <View style={styles.numberedRow}>
                  <Text style={styles.numberedIndex}>{`${index + 1})`}</Text>
                  {renderDynamicText(
                    item?.text || "-",
                    styles.numberedText,
                    `remark-${index}`,
                  )}
                </View>
                {(item?.subItems || []).map((sub, subIndex) => (
                  <View key={`remark-${index}-${subIndex}`}>
                    {renderDynamicText(
                      `${String.fromCharCode(97 + subIndex)}. ${sub?.text || "-"}`,
                      styles.subItem,
                      `remark-sub-${index}-${subIndex}`,
                    )}
                    {(sub?.notes || []).map((note, noteIndex) => (
                      <View key={`remark-${index}-${subIndex}-${noteIndex}`}>
                        {renderDynamicText(
                          `• ${note?.text || "-"}`,
                          styles.noteItem,
                          `remark-note-${index}-${subIndex}-${noteIndex}`,
                        )}
                      </View>
                    ))}
                  </View>
                ))}
              </View>
            ))
          ) : (
            <Text style={styles.contractBlock}>No remarks.</Text>
          )}
        </View>
      </Page>
    </Document>
  );
}

export default FullContractPdf;

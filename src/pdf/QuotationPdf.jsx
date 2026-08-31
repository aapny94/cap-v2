// Imports
import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";

// Style definitions
const styles = StyleSheet.create({
  page: {
    padding: 32,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#1a1a1a",
  },
  header: {
    marginBottom: 0,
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
  headerTitle: {
    fontSize: 16,
    fontWeight: 700,
  },
  title: {
    fontSize: 18,
    fontWeight: 700,
    marginBottom: 4,
  },
  subTitle: {
    fontSize: 11,
    marginBottom: 2,
  },
  sectionTitle: {
    marginTop: 12,
    marginBottom: 6,
    fontSize: 10,
    backgroundColor: "#e5e5e5",
    padding: 3,

    fontWeight: 600,
  },
  sectionTitleTitle: {
    paddingRight: 6,
    paddingLeft: 6,
    backgroundColor: "#1a1a1a",
    color: "#ffffff",
    borderRadius: 40,
  },
  tableHeader: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#d0d0d0",
    paddingBottom: 4,
    marginBottom: 4,
    fontWeight: 600,
  },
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
  infoGrid: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  infoBlock: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#cfcfcf",
    padding: 8,
  },
  infoTitle: {
    fontWeight: 700,
    marginBottom: 6,
  },
  infoRow: {
    flexDirection: "row",
    marginBottom: 2,
  },
  infoLabel: {
    width: "38%",
    fontWeight: 600,
  },
  infoValue: {
    width: "62%",
  },
  notesSection: {
    marginTop: 12,
  },
  notesTitle: {
    fontWeight: 700,
    marginBottom: 4,
  },
  listItem: {
    marginBottom: 2,
    lineHeight: 1.35,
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
    lineHeight: 1.35,
  },
  subItem: {
    marginLeft: 12,
  },
  noteItem: {
    marginLeft: 24,
  },
  termDetail: {
    lineHeight: 1.35,
  },
  termDetailBox: {
    marginLeft: 20,
    marginBottom: 10,
    borderRadius: 4,
    paddingTop: 15,
    backgroundColor: "#f3f4f6",
    borderLeftWidth: 2,
    borderLeftColor: "#1f2937",
  },
  termsBlock: {
    marginTop: 16,
  },
  termsTitle: {
    fontWeight: 700,
    marginBottom: 20,
    fontSize: 12,
  },
  receiptConfirmation: {
    marginTop: 16,
    padding: 12,
    borderWidth: 0.75,
    borderColor: "#d8d8d8",
    borderLeftWidth: 3,
    borderLeftColor: "#1a1a1a",
    borderRadius: 5,
    backgroundColor: "#f7f7f7",
  },
  receiptConfirmationHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 7,
  },
  receiptConfirmationLabel: {
    fontSize: 8,
    fontWeight: 700,
    color: "#4b5563",
  },
  receiptConfirmationAmount: {
    fontSize: 13,
    fontWeight: 700,
  },
  receiptConfirmationText: {
    fontSize: 9,
    lineHeight: 1.45,
    color: "#333333",
  },
  termItem: {
    marginBottom: 2,
    fontSize: 9,
  },
  termNumberedText: {
    flex: 1,
    lineHeight: 1,
  },
  termDetailText: {
    lineHeight: 1.35,
    padding: 6,
  },
  acceptance: {
    marginTop: 12,
    fontSize: 9,
    lineHeight: 1.4,
  },
  divider: {
    marginTop: 12,
    marginBottom: 12,
    borderTopWidth: 1,
    borderTopColor: "#111111",
  },
  signRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
  },
  signBlock: {
    width: "45%",
    fontSize: 9,
  },
  signNameRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 16,
    marginBottom: 8,
  },
  signLineFlex: {
    flex: 1,
    borderTopWidth: 1,
    borderTopColor: "#111111",
    marginLeft: 8,
  },
  signTitle: {
    fontWeight: 700,
    marginBottom: 46,
  },
  signLine: {
    marginTop: 24,
    borderTopWidth: 1,
    borderTopColor: "#111111",
    marginBottom: 4,
  },
  mainPane: {
    fontSize: 10,
    fontWeight: 600,
    lineHeight: 1.35,
  },
  subPane: {
    fontSize: 7,
    fontWeight: 400,
    color: "#6b7280",
    marginBottom: 3,
  },
  quotationMetaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: "#1a1a1a",
  },
  quotationMetaItem: {
    width: "50%",
  },
  quotationMetaItemRight: {
    width: "50%",
    alignItems: "flex-end",
    textAlign: "right",
  },
  quotationMetaLabel: {
    fontSize: 7,
    color: "#b8b8b8",
    marginBottom: 3,
  },
  quotationMetaValue: {
    fontSize: 11,
    fontWeight: 700,
    color: "#ffffff",
  },
  customerDetails: {
    padding: 12,
  },
  customerDetailsRow: {
    flexDirection: "row",
    gap: 18,
    marginBottom: 9,
  },
  customerDetailsColumn: {
    width: "50%",
  },
  addressPane: {
    borderTopWidth: 0.75,
    borderTopColor: "#dedede",
    paddingTop: 9,
  },
  paneContainerOuter: {
    borderWidth: 0.75,
    borderColor: "#d8d8d8",
    borderRadius: 6,
    overflow: "hidden",
    backgroundColor: "#fafafa",
  },
  companyInfo: {
    alignItems: "flex-end",
    width: "35%",
    textAlign: "right",
  },
  address: {
    fontSize: 9,
  },
  docTitle: {
    fontSize: 16,
    fontWeight: 700,
    textAlign: "right",
    marginBottom: 8,
  },
  ssm: {
    fontSize: 9,
    fontWeight: 800,
  }
});

// Helpers
function toNumber(value) {
  if (value === undefined || value === null || value === "") return 0;
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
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

// Main PDF component
function QuotationPdf({
  project,
  sections = [],
  headingId,
  customerName,
  organizationName,
  addressText,
  quoteSubtotal,
  discountText,
  totalCost,
  company = {},
  contractItems = [],
  paymentTerms = [],
  agentName = "",
  quotationDate,
  documentTitle = "Quotation",
  documentSuffix = "-QT",
  documentDate,
  showSignature = true,
  showPaymentTerms = true,
  showPaymentConfirmation = false,
}) {
  // Derived data
  const attrs = project?.attributes || project || {};
  const reference =
    headingId || attrs?.projectID || attrs?.projectId || "Quotation";
  const displayedDocumentDate =
    documentDate ||
    quotationDate ||
    attrs?.quotationDate ||
    attrs?.dateCreated ||
    attrs?.createdAt ||
    new Date().toISOString();
  const companyRows = [
    { label: "Company", value: company.name || "-" },
    { label: "Official Name", value: company.officialName || "-" },
    { label: "SSM", value: company.ssm || "-" },
    { label: "Address", value: company.address || "-" },
  ];
  const projectRows = [
    { label: "Reference", value: reference },
    { label: "Customer", value: customerName || "-" },
    { label: "Organization", value: organizationName || "-" },
    { label: "Address", value: addressText || "-" },
  ];
  const safeContractItems = Array.isArray(contractItems) ? contractItems : [];
  const hasTbcItems = sections.some((section) =>
    (section?.rows || []).some((row) => !isHiddenRow(row) && isTbcRow(row)),
  );
  const safePaymentTerms = Array.isArray(paymentTerms) ? paymentTerms : [];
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

  // Render
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerRow}>
            {company.docLogoUrl ? (
              <Image src={company.docLogoUrl} style={styles.docLogo} />
            ) : null}

            <View style={styles.companyInfo}>
              <Text style={styles.companyName}>{company.name}</Text>
              <Text style={styles.ssm}>{company.ssm}</Text>
              <Text style={styles.address}>{company.address}</Text>
            </View>
          </View>
          <Text style={styles.docTitle}>{documentTitle}</Text>

          <View style={styles.paneContainerOuter}>
            <View style={styles.quotationMetaRow}>
              <View style={styles.quotationMetaItem}>
                <Text style={styles.quotationMetaLabel}>
                  {`${documentTitle.toUpperCase()} NO.`}
                </Text>
                <Text style={styles.quotationMetaValue}>
                  {reference}{documentSuffix}
                </Text>
              </View>
              <View style={styles.quotationMetaItemRight}>
                <Text style={styles.quotationMetaLabel}>
                  {`${documentTitle.toUpperCase()} DATE`}
                </Text>
                <Text style={styles.quotationMetaValue}>
                  {formatDueDate(displayedDocumentDate)}
                </Text>
              </View>
            </View>

            <View style={styles.customerDetails}>
              <View style={styles.customerDetailsRow}>
                <View style={styles.customerDetailsColumn}>
                  <Text style={styles.subPane}>
                    {`${documentTitle.toUpperCase()} FOR`}
                  </Text>
                  <Text style={styles.mainPane}>{customerName || "-"}</Text>
                </View>
                <View style={styles.customerDetailsColumn}>
                  <Text style={styles.subPane}>ORGANIZATION</Text>
                  <Text style={styles.mainPane}>{organizationName || "-"}</Text>
                </View>
              </View>

              <View style={styles.addressPane}>
                <Text style={styles.subPane}>ADDRESS</Text>
                <Text style={styles.mainPane}>{addressText || "-"}</Text>
              </View>
            </View>
          </View>
        </View>
        {sections.map((section, sectionIndex) => (
          <View key={`section-${sectionIndex}`}>
            <Text style={styles.sectionTitle}>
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
                        <Text>
                          {(row?.jobOrder || "-") +
                            (rowIsCancelled ? " (CANCEL)" : rowIsTbc ? " (TBC)" : "")}
                        </Text>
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
                          <Text>
                            {(row?.jobOrder || "-") +
                              (rowIsCancelled ? " (CANCEL)" : rowIsTbc ? " (TBC)" : "")}
                          </Text>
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
        {safeContractItems.length || hasTbcItems ? (
          <View style={styles.notesSection}>
            <Text style={styles.notesTitle}>Remarks:</Text>
            {hasTbcItems ? (
              <Text style={styles.listItem}>
                {`TBC: Marked items are subject to confirmation and are excluded from the ${documentTitle.toLowerCase()} totals.`}
              </Text>
            ) : null}
            {safeContractItems.map((item, index) => (
              <View key={`remark-${index}`}>
                <View style={styles.numberedRow}>
                  <Text style={styles.numberedIndex}>{`${index + 1})`}</Text>
                  <Text style={styles.numberedText}>{item?.text || "-"}</Text>
                </View>
                {(item?.subItems || []).map((sub, subIndex) => (
                  <View key={`remark-${index}-${subIndex}`}>
                    <Text style={[styles.listItem, styles.subItem]}>
                      {String.fromCharCode(97 + subIndex)}. {sub?.text || "-"}
                    </Text>
                    {(sub?.notes || []).map((note, noteIndex) => (
                      <Text
                        key={`remark-${index}-${subIndex}-${noteIndex}`}
                        style={[styles.listItem, styles.noteItem]}
                      >
                        • {note?.text || "-"}
                      </Text>
                    ))}
                  </View>
                ))}
              </View>
            ))}
          </View>
        ) : null}
        {showPaymentTerms && safePaymentTerms.length ? (
          <View style={styles.termsBlock}>
            <Text style={styles.termsTitle}>Terms of payment & conditions:</Text>
            {orderedPaymentTerms.map((term, index) => {
              const isDefault = Boolean(term?.isDefault);
              const computedAmount = isDefault
                ? Math.max(grandTotalValue - explicitTermAmount, 0)
                : (grandTotalValue * toNumber(term?.percentage)) / 100;
              return (
                <View key={`term-${index}`}>
                  <View style={styles.numberedRow}>
                    <Text style={styles.numberedIndex}>{`${index + 1})`}</Text>
                    <Text style={[styles.termItem, styles.termNumberedText]}>
                      {`${term.term}${isDefault ? "" : " :-"}`}
                    </Text>
                  </View>
                  {!isDefault ? (
                    <View style={styles.termDetailBox}>
                      <Text style={[styles.termDetail, styles.termDetailText]}>
                        {" "}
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
        ) : null}
        {showPaymentConfirmation ? (
          <View style={styles.receiptConfirmation} wrap={false}>
            <View style={styles.receiptConfirmationHeader}>
              <Text style={styles.receiptConfirmationLabel}>PAYMENT RECEIVED</Text>
              <Text style={styles.receiptConfirmationAmount}>{totalCost}</Text>
            </View>
            <Text style={styles.receiptConfirmationText}>
              {`This receipt confirms that payment of ${totalCost} has been received in full for the services listed above. No outstanding balance remains for this receipt. Thank you for your payment.`}
            </Text>
          </View>
        ) : null}
        {showSignature ? (
          <>
            <Text style={styles.acceptance}>
              If you agree to the above terms and conditions, kindly signify your
              acceptance and confirmation by signing one the duplicate copy of this
              quotation and return the same to us. Thank you.
            </Text>
            <View style={styles.divider} />
            <View style={styles.signRow}>
              <View style={styles.signBlock}>
                <Text style={styles.signTitle}>Yours Faithfully,</Text>
                <View style={styles.signNameRow}>
                  <Text>
                    {company.name || "-"}
                    {company.ssm ? ` (${company.ssm})` : ""}
                  </Text>
                  <View />
                </View>
                <Text>{agentName || "-"}</Text>
                <Text>Project Manager</Text>
              </View>
              <View style={styles.signBlock}>
                <Text style={styles.signTitle}>Confirmed and Accepted By:</Text>
                <View style={styles.signLine} />
                <Text>Client Signature & Company Stamp</Text>
                <Text>Name:</Text>
              </View>
            </View>
          </>
        ) : null}
      </Page>
    </Document>
  );
}

export default QuotationPdf;

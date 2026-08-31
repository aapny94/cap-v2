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
  invoiceBlock: {
    marginTop: 16,
    color: "#ffffff",
    backgroundColor: "#373737",
    padding: 12,
    borderRadius: 5,
  },
  invoiceTodayRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    fontWeight: 700,
    fontSize: 18,
  },
  header: {
    marginBottom: 12,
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
    width: "35%",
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
  docTitle: {
    fontSize: 16,
    fontWeight: 700,
    textAlign: "right",
    marginBottom: 8,
  },
  paneContainerOuter: {
    borderWidth: 0.75,
    borderColor: "#d8d8d8",
    borderRadius: 6,
    overflow: "hidden",
    backgroundColor: "#fafafa",
  },
  invoiceMetaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: "#1a1a1a",
  },
  invoiceMetaItem: {
    width: "50%",
  },
  invoiceMetaItemRight: {
    width: "50%",
    alignItems: "flex-end",
    textAlign: "right",
  },
  invoiceMetaLabel: {
    fontSize: 7,
    color: "#b8b8b8",
    marginBottom: 3,
  },
  invoiceMetaValue: {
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
  invoiceBox: {
    marginTop: 12,
    padding: 14,
    borderWidth: 0.75,
    borderColor: "#d8d8d8",
    borderRadius: 6,
  },
  invoiceTitle: {
    fontWeight: 700,
    fontSize: 12,
    marginBottom: 10,
  },
  invoiceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#f1f1f1",
    borderRadius: 3,
    paddingVertical: 6,
    marginBottom: 2,
    fontWeight: 600,
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: "#e6e6e6",
  },
  sectionRow: {
    flexDirection: "row",
    paddingVertical: 5,
    backgroundColor: "#f7f7f7",
    borderBottomWidth: 0.5,
    borderBottomColor: "#dedede",
    fontWeight: 700,
  },
  itemName: {
    fontSize: 9,
    lineHeight: 1.3,
  },
  itemDescription: {
    marginTop: 2,
    fontSize: 7,
    lineHeight: 1.3,
    color: "#666666",
  },
  invoiceSection: {
    marginBottom: 8,
  },
  invoiceSectionTitle: {
    marginTop: 7,
    marginBottom: 5,
    padding: 4,
    backgroundColor: "#e5e5e5",
    fontSize: 9,
    fontWeight: 700,
  },
  colJob: { width: "46%", paddingLeft: 6 },
  colQty: { width: "8%", textAlign: "right" },
  colUnit: { width: "8%", textAlign: "center" },
  colPrice: { width: "19%", textAlign: "right" },
  colAmount: { width: "19%", textAlign: "right", paddingRight: 6 },
  subsectionRow: {
    flexDirection: "row",
    paddingVertical: 4,
  },
  subsectionBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
    backgroundColor: "#e5e5e5",
    fontSize: 7,
  },
  sectionTotalRow: {
    flexDirection: "row",
    paddingVertical: 4,
    backgroundColor: "#1a1a1a",
    color: "#ffffff",
    fontWeight: 700,
  },
  colSection: { width: "70%", paddingLeft: 6 },
  colTotal: { width: "30%", textAlign: "right", paddingRight: 6 },
  totalsBlock: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#1a1a1a",
  },
  termsBlock: {
    marginTop: 18,
  },
  termsHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  termsTitle: {
    fontWeight: 700,
    fontSize: 12,
  },
  termsCount: {
    fontSize: 7,
    color: "#6b7280",
    backgroundColor: "#f1f1f1",
    borderRadius: 8,
    paddingVertical: 3,
    paddingHorizontal: 7,
  },
  termCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    padding: 10,
    marginBottom: 8,
    borderWidth: 0.75,
    borderColor: "#dedede",
    borderRadius: 5,
    backgroundColor: "#fafafa",
  },
  completedTermCard: {
    opacity: 0.5,
  },
  termNumber: {
    width: 22,
    height: 22,
    paddingTop: 5,
    marginRight: 9,
    borderRadius: 11,
    backgroundColor: "#1a1a1a",
    color: "#ffffff",
    textAlign: "center",
    fontSize: 8,
    fontWeight: 700,
  },
  termContent: {
    flex: 1,
  },
  termName: {
    fontSize: 9.5,
    fontWeight: 600,
    lineHeight: 1.35,
  },
  termDetail: {
    lineHeight: 1.35,
    fontSize: 9,
  },
  termDetailBox: {
    marginTop: 8,
    borderRadius: 4,
    padding: 9,
    backgroundColor: "#ffffff",
    borderLeftWidth: 2,
    borderLeftColor: "#1f2937",
  },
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

// Main PDF component
function InvoicePdf({
  project,
  headingId,
  customerName,
  organizationName,
  addressText,
  company = {},
  percentage = 0,
  totalCost = "RM 0.00",
  quoteSubtotal = "RM 0.00",
  discountText = "0%",
  sections = [],
  paymentTerms = [],
  invoiceIndex = 1,
  invoiceDate,
}) {
  // Derived data
  const attrs = project?.attributes || project || {};
  const reference =
    headingId || attrs?.projectID || attrs?.projectId || "Invoice";
  const invoiceSuffix = String(invoiceIndex || 1).padStart(2, "0");
  const displayedInvoiceDate = invoiceDate || new Date().toISOString();
  const percentValue = toNumber(percentage);
  const grandTotalValue = toNumber(String(totalCost).replace(/[^\d.-]/g, ""));
  const invoiceAmount = (grandTotalValue * percentValue) / 100;
  const invoiceSections = sections.map((section) => {
    const rows = Array.isArray(section?.rows) ? section.rows : [];
    const items = rows.map((row) => {
      const amount = (row?.amount ?? row?.amount === 0) ? row.amount : null;
      const quantity = toNumber(row?.quantity ?? row?.qty);
      const storedPrice = toNumber(
        row?.newCost ?? row?.new_cost ?? row?.unitPrice ?? row?.unit_price,
      );
      if (amount !== null && amount !== undefined && amount !== "") {
        const total = toNumber(amount);
        return {
          row,
          quantity,
          price: quantity ? total / quantity : storedPrice,
          total,
        };
      }
      return {
        row,
        quantity,
        price: storedPrice,
        total: quantity * storedPrice,
      };
    });
    return {
      label: section?.label || "Section",
      items,
      total: items.reduce((sum, item) => sum + item.total, 0),
    };
  });
  const termList = Array.isArray(paymentTerms) ? paymentTerms : [];
  const visibleTerms = termList.filter((term) => term?.term);
  const orderedTerms = (() => {
    const nonDefaults = visibleTerms.filter((term) => !term?.isDefault);
    const defaults = visibleTerms
      .filter((term) => term?.isDefault)
      .sort((a, b) => parseTermDateValue(a) - parseTermDateValue(b));
    return [...nonDefaults, ...defaults];
  })();
  const explicitTermAmount = visibleTerms
    .filter((term) => !term?.isDefault)
    .reduce(
      (sum, term) => sum + (grandTotalValue * toNumber(term?.percentage)) / 100,
      0,
    );

  const renderInvoiceItem = (item, key) => {
    const { row, quantity, price, total } = item;
    return (
      <View key={key} style={styles.tableRow} wrap={false}>
        <View style={styles.colJob}>
          <Text style={styles.itemName}>
            {row?.jobOrder || row?.job_order || "-"}
          </Text>
          {row?.itemDescription ? (
            <Text style={styles.itemDescription}>{row.itemDescription}</Text>
          ) : null}
        </View>
        <Text style={styles.colQty}>
          {row?.quantity ?? row?.qty ?? (quantity || "-")}
        </Text>
        <Text style={styles.colUnit}>{row?.unit || "-"}</Text>
        <Text style={styles.colPrice}>{formatRm(price)}</Text>
        <Text style={styles.colAmount}>{formatRm(total)}</Text>
      </View>
    );
  };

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
              <Text style={styles.companyName}>{company.name || "-"}</Text>
              <Text style={styles.ssm}>{company.ssm || ""}</Text>
              <Text style={styles.address}>{company.address || "-"}</Text>
            </View>
          </View>
          <Text style={styles.docTitle}>Invoice</Text>
          <View style={styles.paneContainerOuter}>
            <View style={styles.invoiceMetaRow}>
              <View style={styles.invoiceMetaItem}>
                <Text style={styles.invoiceMetaLabel}>INVOICE NO.</Text>
                <Text style={styles.invoiceMetaValue}>
                  {reference}-INV-{invoiceSuffix}
                </Text>
              </View>
              <View style={styles.invoiceMetaItemRight}>
                <Text style={styles.invoiceMetaLabel}>INVOICE DATE</Text>
                <Text style={styles.invoiceMetaValue}>
                  {formatDueDate(displayedInvoiceDate)}
                </Text>
              </View>
            </View>

            <View style={styles.customerDetails}>
              <View style={styles.customerDetailsRow}>
                <View style={styles.customerDetailsColumn}>
                  <Text style={styles.subPane}>INVOICE FOR</Text>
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

        <View style={styles.invoiceBox}>
          <Text style={styles.invoiceTitle}>Invoice Summary</Text>

          {invoiceSections.map((section, sectionIndex) => (
            <View
              key={`invoice-section-${sectionIndex}`}
              style={styles.invoiceSection}
            >
              <Text style={styles.invoiceSectionTitle}>{section.label}</Text>
              <View style={styles.tableHeader}>
                <Text style={styles.colJob}>Job Order</Text>
                <Text style={styles.colQty}>Qty</Text>
                <Text style={styles.colUnit}>Unit</Text>
                <Text style={styles.colPrice}>Unit Price</Text>
                <Text style={styles.colAmount}>Amount</Text>
              </View>
              {(() => {
                const hasSubsections = section.items.some((item) =>
                  String(item?.row?.area || "").trim(),
                );
                if (!hasSubsections) {
                  return section.items.map((item, rowIndex) =>
                    renderInvoiceItem(
                      item,
                      `invoice-item-${sectionIndex}-${rowIndex}`,
                    ),
                  );
                }
                const groups = section.items.reduce((list, item) => {
                  const label = String(item?.row?.area || "General");
                  const existing = list.find((group) => group.label === label);
                  if (existing) existing.items.push(item);
                  else list.push({ label, items: [item] });
                  return list;
                }, []);
                return groups.map((group, groupIndex) => (
                  <View key={`invoice-group-${sectionIndex}-${groupIndex}`}>
                    <View style={styles.subsectionRow}>
                      <View style={styles.colJob}>
                        <Text style={styles.subsectionBadge}>{group.label}</Text>
                      </View>
                      <Text style={styles.colQty} />
                      <Text style={styles.colUnit} />
                      <Text style={styles.colPrice} />
                      <Text style={styles.colAmount} />
                    </View>
                    {group.items.map((item, rowIndex) =>
                      renderInvoiceItem(
                        item,
                        `invoice-item-${sectionIndex}-${groupIndex}-${rowIndex}`,
                      ),
                    )}
                  </View>
                ));
              })()}
              <View style={styles.sectionTotalRow}>
                <Text style={styles.colJob}>Total</Text>
                <Text style={styles.colQty} />
                <Text style={styles.colUnit} />
                <Text style={styles.colPrice} />
                <Text style={styles.colAmount}>{formatRm(section.total)}</Text>
              </View>
            </View>
          ))}
          <View style={styles.totalsBlock}>
            <View style={styles.invoiceRow}>
              <Text>Subtotal</Text>
              <Text>{quoteSubtotal}</Text>
            </View>
            <View style={styles.invoiceRow}>
              <Text>Discount</Text>
              <Text>{discountText}</Text>
            </View>
            <View style={styles.invoiceRow}>
              <Text>Grand Total</Text>
              <Text>{totalCost}</Text>
            </View>
          </View>
          <View style={styles.invoiceBlock}>
            <View style={styles.invoiceRow}>
              <Text>Payment for</Text>
              <Text>{percentValue.toFixed(2)}% from {totalCost}</Text>
            </View>
            <View style={styles.invoiceTodayRow}>
              <Text>Amount Due</Text>
              <Text>{formatRm(invoiceAmount)}</Text>
            </View>
          </View>

          <View style={styles.termsBlock}>
            <View style={styles.termsHeader}>
              <Text style={styles.termsTitle}>Payment Terms</Text>
              <Text style={styles.termsCount}>
                {`${orderedTerms.length} ${orderedTerms.length === 1 ? "TERM" : "TERMS"}`}
              </Text>
            </View>
            {orderedTerms.map((term, index) => {
              const isDefault = Boolean(term?.isDefault);
              const isComplete =
                !isDefault && index < Math.max(toNumber(invoiceIndex) - 1, 0);
              const computedAmount = isDefault
                ? Math.max(grandTotalValue - explicitTermAmount, 0)
                : (grandTotalValue * toNumber(term?.percentage)) / 100;
              return (
                <View
                  key={`term-${index}`}
                  style={[
                    styles.termCard,
                    isComplete ? styles.completedTermCard : null,
                  ]}
                  wrap={false}
                >
                  <Text style={styles.termNumber}>{index + 1}</Text>
                  <View style={styles.termContent}>
                    <Text style={styles.termName}>
                      {`${term.term}${isComplete ? " (COMPLETE)" : ""}`}
                    </Text>
                    {!isDefault ? (
                      <View style={styles.termDetailBox}>
                        <Text style={styles.termDetail}>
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
                </View>
              );
            })}
          </View>
        </View>
      </Page>
    </Document>
  );
}

export default InvoicePdf;

// Imports
import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

// Style definitions
const styles = StyleSheet.create({
  page: {
    padding: 32,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#1a1a1a",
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
    padding: 12,
    borderRadius: 5,
    backgroundColor: "#f5f5f5",
  },
  paneContainerInner: {
    flexDirection: "row",
    marginBottom: 8,
    gap: 12,
  },
  mainPane: {
    fontSize: 10,
    fontWeight: 600,
  },
  subPane: {
    fontSize: 8,
    fontWeight: 400,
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
  subtotalRow: {
    flexDirection: "row",
    paddingVertical: 4,
    backgroundColor: "#111111",
    color: "#ffffff",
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
  watermark: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
  },
  watermarkText: {
    fontSize: 38,
    color: "#000000",
    opacity: 0.2,
    fontWeight: 700,
    transform: "rotate(-45deg)",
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

function resolveAmount(row) {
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
  const amount = resolveAmount(row);
  const quantity = toNumber(row?.quantity ?? row?.qty);
  if (!quantity) return 0;
  return amount / quantity;
}

// Main PDF component
function DraftPdf({
  project,
  sections = [],
  headingId,
  customerName,
  organizationName,
  addressText,
  company = {},
  quoteSubtotal,
  discountText,
  totalCost,
}) {
  // Derived data
  const attrs = project?.attributes || project || {};
  const reference =
    headingId || attrs?.projectID || attrs?.projectId || "Quotation";

  // Render
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.watermark} fixed>
          <Text style={styles.watermarkText}>
            Concepture Design Studio Draft
          </Text>
        </View>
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
          <Text style={styles.docTitle}>Draft Quotation</Text>
          <View style={styles.paneContainerOuter}>
            <View style={styles.paneContainerInner}>
              <View>
                <Text style={styles.subPane}>Quotation No.</Text>
                <Text style={styles.mainPane}>{reference}-QT</Text>
              </View>
              <View>
                <Text style={styles.subPane}>Quotation for</Text>
                <Text style={styles.mainPane}>{customerName || "-"}</Text>
              </View>
              <View>
                <Text style={styles.subPane}>Organization</Text>
                <Text style={styles.mainPane}>{organizationName || "-"}</Text>
              </View>
            </View>
            <View>
              <Text style={styles.subPane}>Address</Text>
              <Text style={styles.mainPane}>{addressText || "-"}</Text>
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
              const rows = section?.rows || [];
              const hasArea = rows.some(
                (row) => String(row?.area || "").trim() !== "",
              );
              if (!hasArea) {
                return rows.map((row, rowIndex) => {
                  const amount = resolveAmount(row);
                  const price = resolveUnitPrice(row);
                  return (
                    <View
                      key={`row-${sectionIndex}-${rowIndex}`}
                      style={styles.tableRow}
                    >
                      <View style={styles.colJob}>
                        <Text>{row?.jobOrder || "-"}</Text>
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
                      <Text style={styles.colPrice}>{formatRm(price)}</Text>
                      <Text style={styles.colAmount}>{formatRm(amount)}</Text>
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
                    return (
                      <View
                        key={`row-${sectionIndex}-${groupIndex}-${rowIndex}`}
                        style={styles.tableRow}
                      >
                        <View style={styles.colJob}>
                          <Text>{row?.jobOrder || "-"}</Text>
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
                        <Text style={styles.colPrice}>{formatRm(price)}</Text>
                        <Text style={styles.colAmount}>{formatRm(amount)}</Text>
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
                    (sum, row) => sum + resolveAmount(row),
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
      </Page>
    </Document>
  );
}

export default DraftPdf;

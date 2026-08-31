import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: {
    padding: 34,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: "#1a1a1a",
    backgroundColor: "#ffffff",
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
  logo: { width: 200, height: 42, objectFit: "contain", objectPosition: "left" },
  companyBlock: { width: "35%", alignItems: "flex-end", textAlign: "right" },
  companyName: { fontSize: 12, fontWeight: 700 },
  ssm: { fontSize: 9, fontWeight: 700 },
  address: { fontSize: 9 },
  title: { fontSize: 16, fontWeight: 700, textAlign: "left", marginBottom: 8 },
  intro: {
    padding: 12,
    borderRadius: 5,
    backgroundColor: "#f5f5f5",
    marginBottom: 12,
    lineHeight: 1.45,
  },
  section: { marginBottom: 6 },
  sectionTitle: {
    marginTop: 12,
    marginBottom: 6,
    fontSize: 10,
    backgroundColor: "#e5e7eb",
    padding: 3,
    fontWeight: 700,
  },
  row: {
    flexDirection: "row",
    minHeight: 24,
    paddingVertical: 3,
    borderBottomWidth: 0.5,
    borderBottomColor: "#e6e6e6",
  },
  tableHeader: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#d0d0d0",
    paddingBottom: 4,
    marginBottom: 4,
    fontWeight: 600,
  },
  cell: { paddingHorizontal: 5 },
  description: { width: "46%" },
  itemDescription: {
    marginTop: 2,
    fontSize: 7,
    lineHeight: 1.3,
    color: "#6b7280",
  },
  quantity: { width: "10%", textAlign: "center" },
  unit: { width: "10%", textAlign: "center" },
  price: { width: "17%", borderLeftWidth: 0.5, borderLeftColor: "#d1d5db" },
  amount: { width: "17%", borderLeftWidth: 0.5, borderLeftColor: "#d1d5db" },
  pageNumber: { position: "absolute", bottom: 18, right: 34, fontSize: 8, color: "#6b7280" },
});

export default function BqPdf({ company = {}, sections = [] }) {
  return (
    <Document title="BQ">
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerRow}>
            {company.docLogoUrl ? (
              <Image src={company.docLogoUrl} style={styles.logo} />
            ) : (
              <View />
            )}
            <View style={styles.companyBlock}>
              <Text style={styles.companyName}>
                {company.name || company.companyName || company.officialName || "-"}
              </Text>
              <Text style={styles.ssm}>{company.ssm || ""}</Text>
              <Text style={styles.address}>{company.address || "-"}</Text>
            </View>
          </View>
          <Text style={styles.title}>BQ</Text>
        </View>
        <Text style={styles.intro}>
          We request your assistance in providing your best pricing for the items listed below.
        </Text>

        {sections.map((section, sectionIndex) => (
          <View key={`section-${sectionIndex}`} style={styles.section}>
            <Text style={styles.sectionTitle}>{section?.label || `Section ${sectionIndex + 1}`}</Text>
            <View style={styles.tableHeader}>
              <Text style={[styles.cell, styles.description]}>Description</Text>
              <Text style={[styles.cell, styles.quantity]}>Qty</Text>
              <Text style={[styles.cell, styles.unit]}>Unit</Text>
              <Text style={[styles.cell, styles.price]}>Unit Price</Text>
              <Text style={[styles.cell, styles.amount]}>Amount</Text>
            </View>
            {(section?.rows || []).map((row, rowIndex) => (
              <View key={`row-${sectionIndex}-${rowIndex}`} style={styles.row}>
                <View style={[styles.cell, styles.description]}>
                  <Text>{row?.jobOrder || row?.job_order || "-"}</Text>
                  {row?.itemDescription ? (
                    <Text style={styles.itemDescription}>
                      {row.itemDescription}
                    </Text>
                  ) : null}
                </View>
                <Text style={[styles.cell, styles.quantity]}>{row?.quantity ?? row?.qty ?? "-"}</Text>
                <Text style={[styles.cell, styles.unit]}>{row?.unit || "-"}</Text>
                <Text style={[styles.cell, styles.price]}> </Text>
                <Text style={[styles.cell, styles.amount]}> </Text>
              </View>
            ))}
          </View>
        ))}

        <Text
          style={styles.pageNumber}
          fixed
          render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
        />
      </Page>
    </Document>
  );
}

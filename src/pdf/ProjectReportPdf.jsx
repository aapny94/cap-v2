import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: {
    padding: 28,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#1a1a1a",
  },
  title: {
    fontSize: 16,
    fontWeight: 700,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 11,
    marginBottom: 2,
  },
  section: {
    marginTop: 12,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: 700,
    marginBottom: 6,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#efefef",
    borderBottomWidth: 1,
    borderBottomColor: "#d0d0d0",
    paddingVertical: 4,
    fontWeight: 700,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#e1e1e1",
    paddingVertical: 4,
  },
  colS: { width: "16%", paddingHorizontal: 4 },
  colM: { width: "22%", paddingHorizontal: 4 },
  colL: { width: "40%", paddingHorizontal: 4 },
  imageCard: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#d0d0d0",
    borderRadius: 4,
    padding: 6,
  },
  imageTitle: {
    marginBottom: 6,
    fontWeight: 700,
  },
  image: {
    width: "100%",
    maxHeight: 500,
    objectFit: "contain",
  },
  emptyText: {
    opacity: 0.65,
  },
});

function formatDateTime(value) {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return String(value);
  return parsed.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatRm(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "RM 0.00";
  return `RM ${numeric.toLocaleString("en-MY", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function ProjectReportPdf({
  project,
  headingId,
  customerName,
  organizationName,
  addressText,
  documentRows = [],
  logRows = [],
  paymentRows = [],
  receiptImages = [],
  generatedDocumentRows = [],
}) {
  const attrs = project?.attributes || project || {};
  const projectId = headingId || attrs?.projectID || attrs?.projectId || "-";
  const chronologicalLogRows = [...logRows].sort((a, b) => {
    const aTime = new Date(a?.timestamp || 0).getTime();
    const bTime = new Date(b?.timestamp || 0).getTime();
    const aSafe = Number.isFinite(aTime) ? aTime : 0;
    const bSafe = Number.isFinite(bTime) ? bTime : 0;
    return aSafe - bSafe;
  });

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Project Report</Text>
        <Text style={styles.subtitle}>Project ID: {projectId}</Text>
        <Text style={styles.subtitle}>Customer: {customerName || "-"}</Text>
        <Text style={styles.subtitle}>Organization: {organizationName || "-"}</Text>
        <Text style={styles.subtitle}>Address: {addressText || "-"}</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Generated Documents</Text>
          <View style={styles.tableHeader}>
            <Text style={styles.colM}>Document</Text>
            <Text style={styles.colL}>File</Text>
            <Text style={styles.colM}>Generated</Text>
          </View>
          {generatedDocumentRows.length ? (
            generatedDocumentRows.map((row, index) => (
              <View key={`generated-doc-${index}`} style={styles.tableRow}>
                <Text style={styles.colM}>{row?.name || "-"}</Text>
                <Text style={styles.colL}>{row?.fileName || "-"}</Text>
                <Text style={styles.colM}>
                  {formatDateTime(row?.generatedAt)}
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No generated documents included.</Text>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Documents</Text>
          <View style={styles.tableHeader}>
            <Text style={styles.colM}>Document</Text>
            <Text style={styles.colM}>Date Upload</Text>
            <Text style={styles.colS}>User</Text>
            <Text style={styles.colL}>Comments</Text>
          </View>
          {documentRows.length ? (
            documentRows.map((row, index) => (
              <View key={`doc-${index}`} style={styles.tableRow}>
                <Text style={styles.colM}>{row?.name || "-"}</Text>
                <Text style={styles.colM}>{formatDateTime(row?.uploadedAt)}</Text>
                <Text style={styles.colS}>{row?.user || "-"}</Text>
                <Text style={styles.colL}>{row?.comments || "-"}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No document uploads.</Text>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Project Logs</Text>
          <View style={styles.tableHeader}>
            <Text style={styles.colS}>Owner</Text>
            <Text style={styles.colM}>Timestamp</Text>
            <Text style={styles.colL}>Message</Text>
          </View>
          {chronologicalLogRows.length ? (
            chronologicalLogRows.map((row, index) => (
              <View key={`log-${index}`} style={styles.tableRow}>
                <Text style={styles.colS}>{row?.owner || "-"}</Text>
                <Text style={styles.colM}>{formatDateTime(row?.timestamp)}</Text>
                <Text style={styles.colL}>{row?.message || "-"}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No project logs.</Text>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Payment Trail</Text>
          <View style={styles.tableHeader}>
            <Text style={styles.colM}>Payment Term</Text>
            <Text style={styles.colS}>Amount</Text>
            <Text style={styles.colM}>Timestamp</Text>
            <Text style={styles.colL}>Comment</Text>
          </View>
          {paymentRows.length ? (
            paymentRows.map((row, index) => (
              <View key={`payment-${index}`} style={styles.tableRow}>
                <Text style={styles.colM}>{row?.term || "-"}</Text>
                <Text style={styles.colS}>{formatRm(row?.amount)}</Text>
                <Text style={styles.colM}>{formatDateTime(row?.timestamp)}</Text>
                <Text style={styles.colL}>{row?.comment || "-"}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No payment trail records.</Text>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Appendix (Payment Receipts)</Text>
          {receiptImages.length ? (
            receiptImages.map((item, index) => (
              <View key={`receipt-${index}`} style={styles.imageCard} wrap={false}>
                <Text style={styles.imageTitle}>{item?.title || `Receipt ${index + 1}`}</Text>
                <Image src={item?.dataUrl} style={styles.image} />
              </View>
            ))
          ) : (
            <Text style={styles.emptyText}>No receipt images uploaded.</Text>
          )}
        </View>
      </Page>
    </Document>
  );
}

export default ProjectReportPdf;

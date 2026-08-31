import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Alert, Button, CircularProgress } from "@mui/material";
import Header from "../component/header";
import Menu from "../component/menu";
import ContractComponent from "../component/contractComponent";
import { createContract, fetchContracts, updateContract } from "../api/contractApi";
import { fetchContractListById, fetchContractLists, updateContractList } from "../api/contractListsApi";

function ContractDetails() {
  const { listId } = useParams();
  const navigate = useNavigate();
  const contractRef = useRef(null);
  const [hasItems, setHasItems] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [contractList, setContractList] = useState(null);
  const [resolvedContractDocumentId, setResolvedContractDocumentId] =
    useState("");
  const [contractLookupDone, setContractLookupDone] = useState(false);
  const [linkingContract, setLinkingContract] = useState(false);
  const [linkedContractId, setLinkedContractId] = useState("");
  const [linkedContractDocumentId, setLinkedContractDocumentId] = useState("");

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError("");

    const loadList = async () => {
      let record = null;
      if (/^\d+$/.test(String(listId))) {
        const data = await fetchContractListById(listId, { populate: "*" });
        record = data?.data || data || null;
      } else {
        const data = await fetchContractLists({
          populate: "*",
          searchParams: { "filters[documentId][$eq]": listId },
        });
        record = data?.data?.[0] || data?.[0] || null;
      }
      if (!isMounted) return;
      setContractList(record);
    };

    loadList()
      .catch((err) => {
        if (!isMounted) return;
        setError(err?.message || "Failed to load contract list");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [listId]);

  const listAttrs = contractList?.attributes || contractList || {};
  const listTitle =
    listAttrs?.name ||
    listAttrs?.title ||
    listAttrs?.label ||
    "Remark";
  const contractRelation =
    listAttrs?.contractItem?.data ||
    listAttrs?.contractItem ||
    contractList?.contractItem?.data ||
    contractList?.contractItem ||
    null;
  const contractAttrs = contractRelation?.attributes || contractRelation || {};
  const rawRelation =
    contractRelation?.id ||
    contractAttrs?.id ||
    (typeof contractRelation === "number" ? contractRelation : "") ||
    (typeof contractRelation === "string" && /^\d+$/.test(contractRelation)
      ? Number(contractRelation)
      : "");
  const contractDocumentId =
    contractRelation?.documentId || contractAttrs?.documentId || "";
  const contractId = rawRelation || "";
  const isResolvingContract =
    Boolean(contractId) &&
    !contractDocumentId &&
    !resolvedContractDocumentId &&
    !contractLookupDone;

  useEffect(() => {
    let isMounted = true;
    setContractLookupDone(false);
    if (!contractId || contractDocumentId) {
      setResolvedContractDocumentId("");
      setContractLookupDone(true);
      return () => {
        isMounted = false;
      };
    }

    fetchContracts({
      populate: "*",
      searchParams: { "filters[id][$eq]": String(contractId) },
    })
      .then((res) => {
        if (!isMounted) return;
        const record = res?.data?.[0] || res?.[0] || null;
        const attrs = record?.attributes || record || {};
        const docId = record?.documentId || attrs?.documentId || "";
        setResolvedContractDocumentId(docId);
      })
      .catch(() => {
        if (!isMounted) return;
        setResolvedContractDocumentId("");
      })
      .finally(() => {
        if (!isMounted) return;
        setContractLookupDone(true);
      });

    return () => {
      isMounted = false;
    };
  }, [contractId, contractDocumentId]);

  useEffect(() => {
    let isMounted = true;
    const listNumericId = contractList?.id || contractList?.attributes?.id || null;
    if (linkingContract || contractId || contractDocumentId || !listNumericId) return;

    const linkContract = async () => {
      setLinkingContract(true);
      const contractRes = await createContract({ content: [] });
      const contractData = contractRes?.data || contractRes || {};
      const newContractId = contractData?.id || "";
      const newContractDocId = contractData?.documentId || "";
      if (!newContractId) {
        throw new Error("Failed to create contract");
      }

      await updateContractList(listNumericId, {
        contractItem: newContractId,
      });
      await updateContract(newContractId, {
        contract_list: listNumericId,
      });

      if (!isMounted) return;
      setLinkedContractId(newContractId);
      setLinkedContractDocumentId(newContractDocId);
    };

    linkContract().catch((err) => {
      if (!isMounted) return;
      setError(err?.message || "Failed to link contract");
    }).finally(() => {
      if (!isMounted) return;
      setLinkingContract(false);
    });

    return () => {
      isMounted = false;
    };
  }, [contractList, contractId, contractDocumentId, linkingContract]);

  const handleEdit = () => {
    contractRef.current?.openEditor?.();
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
          <div className="mainPage" style={{ position: "relative" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                flex: 1,
                width: "100%",
                justifyContent: "space-between",
                flexDirection: "row",
                position: "sticky",
                top: 0,
                background:
                  "linear-gradient(0deg, #0a0a0a00 0%, #0a0a0a 50%,  #0a0a0a 100%)",
                zIndex: 2,
                borderRadius: "2rem",
              }}
            >
              <h1 style={{ padding: "1rem" }}>{listTitle}</h1>
              <div style={{ display: "flex", gap: 8, paddingRight: "1rem" }}>
                <Button
                  variant="text"
                  size="small"
                  onClick={() => navigate("/contract")}
                >
                  Back
                </Button>
                {hasItems && (
                  <Button variant="contained" size="small" onClick={handleEdit}>
                    Edit
                  </Button>
                )}
              </div>
            </div>
            <div style={{ display: "flex", flex: 18 }}>
              {loading ? (
                <div
                  style={{
                    width: "100%",
                    display: "flex",
                    justifyContent: "center",
                    padding: "1rem",
                  }}
                >
                  <CircularProgress size={24} />
                </div>
              ) : error ? (
                <Alert severity="error" sx={{ width: "100%" }}>
                  {error}
                </Alert>
              ) : isResolvingContract || linkingContract ? (
                <div
                  style={{
                    width: "100%",
                    display: "flex",
                    justifyContent: "center",
                    padding: "1rem",
                  }}
                >
                  <CircularProgress size={24} />
                </div>
              ) : (
                <ContractComponent
                  ref={contractRef}
                  contractDocumentId={
                    linkedContractDocumentId ||
                    resolvedContractDocumentId ||
                    contractDocumentId
                  }
                  contractId={linkedContractId || contractId}
                  onItemsChange={(nextItems) =>
                    setHasItems(nextItems.length > 0)
                  }
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ContractDetails;

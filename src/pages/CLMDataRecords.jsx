import { useState, useEffect, useRef } from "react";
import "../css/CLMDataRecords.css";
import congaLogo from "../Images/conga_logo.png";

import { fetchCLMData } from "../api/clmDataApi";
import {
  fetchAccountData,
  fetchOpportunityData,
} from "../api/fetchAccountOpportunityData";
import { createAgreement } from "../api/createAgreement";
import {
  fetchTemplateId,
  generateDocument,
} from "../api/FetchdocumentAndGenerateDocument";
import { updateAgreementStatus } from "../api/updateStatus";
import { getDocumentDetails } from "../api/getDocumentDetails";
import { uploadExecutedAgreement } from "../api/executedAgreementApi";
import { activateAgreement } from "../api/activateAgreement";
import { amendAgreement } from "../api/amendAgreement";
import { createAccount } from "../api/createAccount";
import { createOpportunity } from "../api/createOpportunity";

const CLMDataRecords = () => {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingApi, setLoadingApi] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [progress, setProgress] = useState({});
  const [prepStatus, setPrepStatus] = useState("");
  const [successMsg, setSuccessMsg] = useState(""); // ✅ success message state

  const hasFetched = useRef(false);

  const recordsPerPage = 15;
  const errorRowsRef = useRef([]);
  const [processedRows, setProcessedRows] = useState([]);

  useEffect(() => {
    if (hasFetched.current) return;
    hasFetched.current = true;

    const loadData = async () => {
      try {
        const data = await fetchCLMData();
        setRows(data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, []);

  // const currentRecords = rows.slice(
  //   (currentPage - 1) * recordsPerPage,
  //   currentPage * recordsPerPage
  // );

  const visibleRows = processedRows.length > 0 ? processedRows : rows;

  // ✅ Apply pagination on visible data
  const currentRecords = visibleRows.slice(
    (currentPage - 1) * recordsPerPage,
    currentPage * recordsPerPage
  );
  // const totalPages = Math.ceil(rows.length / recordsPerPage);
  const totalPages = Math.ceil(visibleRows.length / recordsPerPage);
  // ─────────────────────────────────────────────────────────────────
  // STEP 1: PRE-VALIDATE & PRE-CREATE all Accounts + Opportunities
  // ─────────────────────────────────────────────────────────────────
  const prepareAccountsAndOpportunities = async (targetRows) => {
    const uniqueAccountNames = [
      ...new Set(targetRows.map((r) => r["Account"]?.trim()).filter(Boolean)),
    ];
    const uniqueOppNames = [
      ...new Set(
        targetRows.map((r) => r["Opportunity"]?.trim()).filter(Boolean)
      ),
    ];

    const accountMap = {};
    const opportunityMap = {};
    const accountCache = {};
    const oppCache = {};
    const normalize = (val) => val?.trim().toLowerCase();

    // ── ACCOUNTS ──────────────────────────────────────────────────
    setPrepStatus(`Checking ${uniqueAccountNames.length} Accounts...`);

    for (const name of uniqueAccountNames) {
      const normName = normalize(name);

      if (accountCache[normName]) {
        accountMap[name] = accountCache[normName];
        continue;
      }

      try {
        const accList = await fetchAccountData(name);
        let exact = accList.find((a) => normalize(a.Name) === normName);

        if (exact) {
          accountMap[name] = exact.Id;
          accountCache[normName] = exact.Id;
        } else {
          console.log("inside else part");

          const newId = await createAccount(name);
          accountMap[name] = newId;
          accountCache[normName] = newId;
        }
      } catch (err) {
        console.error(`❌ Account error: ${name}`, err);
        accountMap[name] = null;
      }
    }

    // ── OPPORTUNITIES ─────────────────────────────────────────────
    setPrepStatus(`Checking ${uniqueOppNames.length} Opportunities...`);

    for (const name of uniqueOppNames) {
      const normName = normalize(name);

      if (oppCache[normName]) {
        opportunityMap[name] = oppCache[normName];
        continue;
      }

      try {
        const oppList = await fetchOpportunityData(name);
        let exact = oppList.find((o) => normalize(o.Name) === normName);

        if (exact) {
          opportunityMap[name] = exact.Id;
          oppCache[normName] = exact.Id;
        } else {
          const response = await createOpportunity(name);
          const newId = response?.Data || response?.Id || response;
          if (!newId)
            throw new Error(`createOpportunity returned no ID for "${name}"`);
          opportunityMap[name] = newId;
          oppCache[normName] = newId;
        }
      } catch (err) {
        console.error(`❌ Opportunity error: ${name}`, err);
        opportunityMap[name] = null;
      }
    }

    setPrepStatus("");
    return { accountMap, opportunityMap };
  };

  // ─────────────────────────────────────────────────────────────────
  // STEP 2: PROCESS A SINGLE ROW
  // ─────────────────────────────────────────────────────────────────
  const processRow = async (row, index, accountMap, opportunityMap) => {
    setProgress((prev) => ({ ...prev, [index]: "processing" }));

    try {
      const recordType = row["Record Type"];
      const statusCategory = row["Status Category"];
      const status = row["Status"];
      const accountName = row["Account"]?.trim();
      const oppName = row["Opportunity"]?.trim();
      // const isPerpetual    = row["Perpetual"]?.toString().trim().toLowerCase() === "true";
      const isAmend =
        row["Amended"]?.toString().trim().toLowerCase() === "true";
      const accountId = accountMap[accountName];
      const opportunityId = opportunityMap[oppName];

      if (!accountId || !opportunityId) {
        throw new Error(
          `Missing IDs — Account: "${accountName}" (${accountId}), Opportunity: "${oppName}" (${opportunityId})`
        );
      }

      // ── CREATE AGREEMENT ───────────────────────────────────────
      const agreementRes = await createAgreement(row, accountId, opportunityId);
      const agreementId = agreementRes?.Id || agreementRes?.Data?.Id;
      if (!agreementId)
        throw new Error("Agreement creation failed — no ID returned");

      // ── OUTPUT FORMAT ──────────────────────────────────────────
      const getOutputFormat = () => {
        if (status === "Activated" && statusCategory === "In Effect")
          return "PDF";
        return "DOCX";
      };

      // ── STATUS FIELDS ──────────────────────────────────────────
      const getStatusFields = () => {
        if (status === "Author Contract" && statusCategory === "In Authoring") {
          return {
            updatedStatus: "Author Contract",
            updatedStatusCategory: "In Authoring",
          };
        }
        if (status === "Activated" && statusCategory === "In Effect") {
          return {
            updatedStatus: "Fully Signed",
            updatedStatusCategory: "In Signatures",
          };
        }
        if (
          status === "Ready For Signatures" &&
          statusCategory === "In Signatures"
        ) {
          return {
            updatedStatus: "Ready For Signatures",
            updatedStatusCategory: "In Signatures",
          };
        }
        return { updatedStatus: status, updatedStatusCategory: statusCategory };
      };

      // ── HELPERS ────────────────────────────────────────────────
      const generateDoc = async () => {
        const outputFormat = getOutputFormat();
        const templateId = await fetchTemplateId(agreementId, recordType);
        return await generateDocument(agreementId, templateId, outputFormat);
      };

      const updateStatus = async () => {
        const { updatedStatus, updatedStatusCategory } = getStatusFields();
        return await updateAgreementStatus(
          agreementId,
          row,
          accountId,
          accountName,
          opportunityId,
          updatedStatus,
          updatedStatusCategory
        );
      };

      const executeFlow = async (generatedDoc) => {
        const doc = await getDocumentDetails(
          agreementId,
          generatedDoc?.documentParentId,
          generatedDoc?.documentId
        );
        const executedDocId = await uploadExecutedAgreement(
          agreementId,
          doc.blobData,
          doc.fileName
        );
        await activateAgreement(agreementId, executedDocId);
      };

      let generatedDoc;

      // ── NDA / SOW ──────────────────────────────────────────────
      if (recordType === "NDA" || recordType === "SOW") {
        generatedDoc = await generateDoc();
        await updateStatus();
        await executeFlow(generatedDoc);
      }

      // ── MSA ────────────────────────────────────────────────────
      else if (recordType === "MSA") {
        if (statusCategory === "In Effect") {
          if (isAmend) {
            generatedDoc = await generateDoc();
            await updateStatus();
            await executeFlow(generatedDoc);
            await amendAgreement(agreementId);
          } else {
            generatedDoc = await generateDoc();
            await updateStatus();
            await executeFlow(generatedDoc);
          }
        } else if (statusCategory === "In Authoring") {
          generatedDoc = await generateDoc();
          await updateStatus();
        } else if (statusCategory === "In Signatures") {
          await generateDoc();
          await updateStatus();
        } else if (status === "Request") {
          console.log("ℹ️ Only Agreement Created");
        }
      }

      setProgress((prev) => ({ ...prev, [index]: "success" }));
      return { success: true };
    } catch (error) {
      const errMsg = error?.message || "Unknown error";

      setProgress((prev) => ({ ...prev, [index]: "failed" }));

      errorRowsRef.current.push({
        "Agreement Name": row["Agreement Name"] || "",
        "Record Type": row["Record Type"] || "",
        Account: row["Account"] || "",
        Opportunity: row["Opportunity"] || "",
        "Status Category": row["Status Category"] || "",
        Status: row["Status"] || "",
        "Error Message": errMsg,
      });

      return { success: false };
    }
    // catch (error) {
    //   console.error(`❌ Row ${index} failed:`, error);
    //   setProgress((prev) => ({ ...prev, [index]: "failed" }));
    //   return { success: false };
    // }
  };

  const downloadErrorFile = (errors) => {
    if (errors.length === 0) return;

    const headers = [
      "Agreement Name",
      "Record Type",
      "Account",
      "Opportunity",
      "Status Category",
      "Status",
      "Error Message",
    ];

    const csvRows = [
      headers.join(","),
      ...errors.map((row) =>
        headers.map((h) => `"${(row[h] || "").replace(/"/g, '""')}"`).join(",")
      ),
    ];

    const csvContent = csvRows.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `failed_agreements_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // ─────────────────────────────────────────────────────────────────
  // STEP 3: BULK PROCESS
  // ─────────────────────────────────────────────────────────────────
  const processRows = async (inputRows) => {
    const BATCH_SIZE = 5;
    let successCount = 0;
    let failCount = 0;

    const { accountMap, opportunityMap } =
      await prepareAccountsAndOpportunities(inputRows);

    for (let i = 0; i < inputRows.length; i += BATCH_SIZE) {
      const batch = inputRows.slice(i, i + BATCH_SIZE);

      const results = await Promise.allSettled(
        batch.map((r, batchIdx) => {
          const globalIndex = r.index ?? i + batchIdx;
          const actualRow = r.row ?? r;
          return processRow(actualRow, globalIndex, accountMap, opportunityMap);
        })
      );

      results.forEach((res) => {
        if (res.status === "fulfilled" && res.value?.success) successCount++;
        else failCount++;
      });
    }

    return { successCount, failCount };
  };

  // ── MAIN RUN ──────────────────────────────────────────────────────
  // const handleLoadCLMData = async () => {
  //   setLoadingApi(true);
  //   setProgress({});
  //   setSuccessMsg("");
  //   errorRowsRef.current = [];

  //   const { successCount, failCount } = await processRows(rows);

  //   setLoadingApi(false);

  //   // ✅ Show success message after processing
  //   if (failCount === 0) {
  //     setSuccessMsg(
  //       `✅ All ${successCount} agreements processed successfully!`
  //     );
  //   } else {
  //     setSuccessMsg(
  //       `⚠️ Completed: ${successCount} succeeded, ${failCount} failed.`
  //     );
  //     downloadErrorFile(errorRowsRef.current);
  //   }

  //   // ✅ Auto-hide message after 5 seconds
  //   setTimeout(() => setSuccessMsg(""), 5000);
  // };

  const handleLoadCLMData = async () => {
    setLoadingApi(true);
    setProgress({});
    setSuccessMsg("");
    errorRowsRef.current = [];
    // const testRows = rows.slice(0, 3);
    // setProcessedRows(testRows);
    setProcessedRows(rows);

    const { successCount, failCount } = await processRows(rows);

    setLoadingApi(false);

    // ✅ Show success message after processing
    if (failCount === 0) {
      setSuccessMsg(
        `✅ All ${successCount} agreements processed successfully!`
      );
    } else {
      setSuccessMsg(
        `⚠️ Completed: ${successCount} succeeded, ${failCount} failed.`
      );

      // ✅ Auto-download after process completes
      downloadErrorFile(errorRowsRef.current);
    }

    // ✅ Auto-hide message after 5 seconds
    setTimeout(() => setSuccessMsg(""), 5000);
  };

  // ─────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────
  return (
    <div className="clm-page">
      {/* ── HEADER ── */}
      <div className="clm-header">
        <div className="clm-brand">
          <img src={congaLogo} alt="Conga Logo" className="clm-logo" />
          <div className="clm-title">Sample Agreements Data</div>
        </div>
        <div className="button-group">
          <button
            className="refresh-btn"
            onClick={handleLoadCLMData}
            disabled={loadingApi || loading}>
            {loadingApi ? "Processing..." : "Load CLM Data"}
          </button>
        </div>
      </div>

      {/* ── PREP STATUS ── */}
      {prepStatus && <div className="prep-status">🔄 {prepStatus}</div>}

      {/* ── PROGRESS SUMMARY ── */}
      <div className="progress-summary">
        ✅ Success:{" "}
        {Object.values(progress).filter((v) => v === "success").length}
        &nbsp;|&nbsp; ❌ Failed:{" "}
        {Object.values(progress).filter((v) => v === "failed").length}
        &nbsp;|&nbsp; ⏳ Processing:{" "}
        {Object.values(progress).filter((v) => v === "processing").length}
      </div>

      {/* ✅ SUCCESS MESSAGE */}
      {successMsg && (
        <div
          className={`success-msg ${successMsg.includes("⚠️") ? "warn" : ""}`}>
          {successMsg}
        </div>
      )}

      {/* ── TABLE ── */}
      <div className="table-wrapper">
        <table className="clm-table">
          <thead>
            <tr>
              <th>Agreement Name</th>
              <th>Record Type</th>
              <th>Account</th>
              <th>Opportunity</th>
              <th>Status Category</th>
              <th>Status</th>
              <th>Progress</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              // ✅ Spinner inside tbody — header/footer stay visible
              <tr>
                <td colSpan={7} className="loading-cell">
                  <div className="loading-spinner" />
                </td>
              </tr>
            ) : (
              currentRecords.map((row, index) => {
                const globalIndex = (currentPage - 1) * recordsPerPage + index;
                return (
                  <tr key={index}>
                    <td>{row["Agreement Name"]}</td>
                    <td>{row["Record Type"]}</td>
                    <td>{row["Account"]}</td>
                    <td>{row["Opportunity"]}</td>
                    <td>{row["Status Category"]}</td>
                    <td>{row["Status"]}</td>
                    <td>
                      {/* {progress[globalIndex] === "success" && "✅"}
                      {progress[globalIndex] === "failed" && "❌"}
                      {progress[globalIndex] === "processing" && "⏳"}
                      {!progress[globalIndex] && "—"} */}
                      {progress[globalIndex] && (
                        <>
                          {progress[globalIndex] === "success" && "✅"}
                          {progress[globalIndex] === "failed" && "❌"}
                          {progress[globalIndex] === "processing" && "⏳"}
                        </>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* ── PAGINATION ── */}
      <div className="pagination">
        <button
          className="refresh-btn"
          disabled={currentPage === 1 || loading}
          onClick={() => setCurrentPage((p) => p - 1)}>
          Previous
        </button>
        <span>
          Page {currentPage} of {totalPages || 1}
        </span>
        <button
          className="refresh-btn"
          disabled={currentPage === totalPages || loading}
          onClick={() => setCurrentPage((p) => p + 1)}>
          Next
        </button>
      </div>
    </div>
  );
};

export default CLMDataRecords;

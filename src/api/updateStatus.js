import axios from "axios";
import { getAuthData } from "./loginPlatformAuth";
import { checkApiSuccess, handleApiError } from "./apiErrorHandler";

export const updateAgreementStatus = async (
  agreementId,
  row,
  accountId,
  accountName,
  opportunityId,
  updatedStatus,
  updatedStatusCategory
) => {
  const auth = getAuthData();
  const token = auth.token;
  const BASE_URL = auth.tokenData?.c_org_iurl;
  const USER_ID = auth.tokenData?.c_user_id;

  //const isPerpetual = row["Perpetual"]?.toString().trim().toLowerCase() === "true";

  // ✅ Only include EndDate if it exists in CSV
  const contractEndDate = row["End Date"]?.trim() || null;

  const payload = {
    Name: row["Agreement Name"],

    AgreementNumber: row["Agreement Number"],

    Account: {
      Id: accountId,
      Name: accountName,
    },

    RecordType: row["Record Type"],

    // ✅ Dynamic — passed from processRow via getStatusFields()
    StatusCategory: updatedStatusCategory,
    Status: updatedStatus,

    Opportunity: {
      Id: opportunityId,
      Name: row["Opportunity"],
    },

    RecordOwner: {
      Id: USER_ID, // ✅ use auth USER_ID not env
      Name: "Current User", //import.meta.env.VITE_REACT_APP_USER_NAME,
      OwnerType: "User",
    },

    ContractStartDate: row["Start Date"] || null,

    // ✅ Only send EndDate if value exists
    ...(contractEndDate && { ContractEndDate: contractEndDate }),

    //Perpetual: isPerpetual,

    NonStandardLegalLanguage: false,
  };

  console.log("📦 Update Status Payload:", payload);

  try {
    const response = await axios.put(
      `${BASE_URL}/api/clm/v1/contracts/${agreementId}`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "User-Id": USER_ID,
        },
      }
    );

    console.log("✅ Status Updated:", response.data);
    checkApiSuccess(response.data, "UpdateStatus Response");
    return response.data;
  } catch (error) {
    // console.error("❌ Update Status Error:", error.response?.data || error.message);
    // throw error;  // ✅ throw so processRow catches and marks row as failed
    handleApiError(error, "Get DocumentDetailsEroor");
  }
};

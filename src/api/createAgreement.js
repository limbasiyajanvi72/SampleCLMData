import axios from "axios";
import { getAuthData } from "./loginPlatformAuth";
import { checkApiSuccess, handleApiError } from "./apiErrorHandler";

export const createAgreement = async (row, accountId, opportunityId) => {
  console.log("opportunityId--Agreement", opportunityId);
  console.log("OppName--Agreement", row["Opportunity"]);

  const auth = getAuthData();

  const token = auth.token;
  const BASE_URL = auth.tokenData?.c_org_iurl;
  const USER_ID = auth.tokenData?.c_user_id;

  const payload = {
    Name: row["Agreement Name"],

    AgreementNumber: "AUTO-" + Date.now(),

    Account: {
      Id: accountId,
      Name: row["Account"],
    },

    RecordType: row["Record Type"],

    TermType: row["Term Type"],

    // Perpetual:
    // row["Perpetual"],

    StatusCategory: row["Status Category"],

    Status: row["Status"],

    RecordOwner: {
      Id: USER_ID,
      Name: "Current User",
      OwnerType: "User",
    },

    ContractStartDate: row["Start Date"],

    ContractEndDate: row["End Date"],

    NonStandardLegalLanguage: false,

    Opportunity: {
      Id: opportunityId,
      Name: row["Opportunity"],
    },
  };

  try {
    const response = await axios.post(
      `${BASE_URL}/api/clm/v1/contracts`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "User-Id": USER_ID,
        },
      }
    );

    console.log("Agreement Created", response.data);
    checkApiSuccess(response.data, "Create agreement failed");
    return response.data;
  } catch (error) {
    // console.error(
    //   "Create Agreement Error",
    //   error.response?.data || error.message
    // );

    // throw error;
    handleApiError(error, "Create Agreement");
  }
};

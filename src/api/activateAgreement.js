import axios from "axios";
import { getAuthData } from "./loginPlatformAuth";
import { checkApiSuccess, handleApiError } from "./apiErrorHandler";

export const activateAgreement = async (agreementId, executedDocumentId) => {
  const auth = getAuthData();
  const token = auth.token;
  const BASE_URL = auth.tokenData?.c_org_iurl;
  const USER_ID = auth.tokenData?.c_user_id;

  try {
    const payload = [executedDocumentId];

    const response = await axios.post(
      `${BASE_URL}/api/clm/v1/contracts/${agreementId}/activate`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "User-Id": USER_ID,
        },
      }
    );

    const data = response.data;

    // ✅ API returns HTTP 200 but Success: false — must check manually
    if (data?.Success === false) {
      const errMsg =
        data?.Errors?.[0]?.Message ||
        data?.Error?.[0]?.Message ||
        data?.Message ||
        "Activate agreement failed";

      console.error("❌ Activate Agreement Failed:", errMsg);
      throw new Error(errMsg);
    }

    console.log("✅ Agreement Activated:", data);
    checkApiSuccess(response.data, "Activate Agreement");
    return data;
  } catch (error) {
    // ✅ Extract real message from API response before re-throwing
    const errMsg =
      error?.response?.data?.Errors?.[0]?.Message ||
      error?.response?.data?.Error?.[0]?.Message ||
      error?.response?.data?.Message ||
      error?.response?.data?.message ||
      error?.response?.data?.error ||
      error?.message ||
      "Unknown error";

    console.error("❌ Activate Agreement Error:", errMsg);
    //throw new Error(errMsg); // ✅ re-throw clean message to processRow
    handleApiError(error, "Get DocumentDetailsEroor");
  }
};

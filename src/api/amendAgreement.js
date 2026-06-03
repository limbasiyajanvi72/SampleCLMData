import axios from "axios";
import { getAuthData } from "./loginPlatformAuth";
import { checkApiSuccess, handleApiError } from "./apiErrorHandler";

export const amendAgreement = async (agreementId) => {
  const auth = getAuthData();
  const token = auth.token;
  const BASE_URL = auth.tokenData?.c_org_iurl;
  const USER_ID = auth.tokenData?.c_user_id;

  try {
    const response = await axios.post(
      `${BASE_URL}/api/clm/v1/contracts/${agreementId}/amend`,
      {},
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "User-Id": USER_ID,
        },
      }
    );

    console.log("Amend Agreement Response:", response.data);
    checkApiSuccess(response.data, "Amend Agreement Response");
    return response.data;
  } catch (error) {
    handleApiError(error, "Amend Agreement Error");
  }
};

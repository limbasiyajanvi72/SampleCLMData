import axios from "axios";
import { getAuthData } from "./loginPlatformAuth";
import { checkApiSuccess, handleApiError } from "./apiErrorHandler";

/*
UPLOAD EXECUTED AGREEMENT
*/
export const uploadExecutedAgreement = async (
  agreementId,
  blobData,
  fileName
) => {
  const auth = getAuthData();
  const token = auth.token;
  const BASE_URL = auth.tokenData?.c_org_iurl;
  const USER_ID = auth.tokenData?.c_user_id;

  try {
    // ✅ Convert Base64 -> Blob
    const byteCharacters = atob(blobData);
    const byteNumbers = new Array(byteCharacters.length);

    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }

    const byteArray = new Uint8Array(byteNumbers);

    const fileBlob = new Blob([byteArray], {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });

    const formData = new FormData();

    // ✅ Use converted blob instead of raw base64
    formData.append("file", fileBlob, fileName || "file.docx");

    formData.append(
      "documentAttributes",
      JSON.stringify({
        DocumentType: "ExecutedDocument",
      })
    );

    formData.append("Source", "WetSign");

    formData.append("Action", "Wet Signature");

    const response = await axios.post(
      `${BASE_URL}/api/clm/v1/contracts/${agreementId}/documents`,
      formData,
      {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
          "User-Id": USER_ID,
          "Content-Type": "multipart/form-data",
        },
      }
    );

    console.log("Executed Upload Success", response.data);

    const data = response.data;
    if (data?.Success === false) {
      const errMsg =
        data?.Errors?.[0]?.Message ||
        data?.Error?.[0]?.Message ||
        data?.Message ||
        "agreement create failed";

      console.error("❌ Agreement Failed:", errMsg);
      throw new Error(errMsg);
    }

    console.log("✅ executed Agreement :", data);

    //return response.data;
    checkApiSuccess(response.data, "Executed Agreement Response");
    return response.data.Data.Id;
  } catch (error) {
    // console.error(
    //   "Executed Upload Error",
    //   error.response?.data || error.message
    // );

    // return null;
    handleApiError(error, "Executed Agreement API");
  }
};

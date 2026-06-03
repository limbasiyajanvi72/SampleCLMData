import axios from "axios";
import { getAuthData } from "./loginPlatformAuth";
import { checkApiSuccess, handleApiError } from "./apiErrorHandler";

export const getDocumentDetails = async (
  agreementId,
  documentParentId,
  documentId
) => {
  const auth = getAuthData();

  const token = auth.token;
  const BASE_URL = auth.tokenData?.c_org_iurl;
  const USER_ID = auth.tokenData?.c_user_id;

  try {
    const response = await axios.get(
      `${BASE_URL}/api/clm/v1/contracts/${agreementId}/documents/${documentParentId}/versions/${documentId}`,

      {
        headers: {
          Authorization: `Bearer ${token}`,
          "User-Id": USER_ID,
        },
      }
    );

    console.log("Blob Response:", response);
    /*const data = response.data;
    if (data?.Success === false) {
      const errMsg =
        data?.Errors?.[0]?.Message  ||
        data?.Error?.[0]?.Message   ||
        data?.Message               ||
        "Get Document failed";

      console.error("❌ Get Document Failed:", errMsg);
      throw new Error(errMsg);
    }*/
    checkApiSuccess(response.data, "Fecth Documentdata Response");
    return {
      // Actual file blob
      blobData: response.data.Data.BlobData,

      // File Name
      fileName: response.data.Data.DocumentMetadata.Name,
    };
  } catch (error) {
    // console.error(
    //   "Get Document Details Error:",
    //   error.response?.data ||
    //   error.message
    // );

    // return null;
    handleApiError(error, "Get DocumentDetailsEroor");
  }
};

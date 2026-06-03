import axios from "axios";
import { getAuthData } from "./loginPlatformAuth";
import { checkApiSuccess, handleApiError } from "./apiErrorHandler";

export const fetchTemplateId = async (agreementId, recordType) => {
  const auth = getAuthData();
  const token = auth.token;
  const BASE_URL = auth.tokenData?.c_org_iurl;
  const USER_ID = auth.tokenData?.c_user_id;

  const XAUTHOR_URL = BASE_URL.replace("https://", "https://xauthor-");
  console.log("XAUTHOR_URL--", XAUTHOR_URL);

  const payload = {
    searchRequest: {
      filters: [
        {
          field: "BusinessObject",
          operator: 0,
          connectNextFilterBy: 1,
          value: "'Agreement'",
        },
        {
          field: "IsActive",
          operator: 0,
          connectNextFilterBy: 1,
          value: "True",
        },
        {
          field: "ContractType",
          operator: 7,
          connectNextFilterBy: 1,
          value: `'${recordType}'`,
        },
        {
          field: "Type",
          operator: 0,
          connectNextFilterBy: 0,
          value: "'Template'",
        },
      ],
      orderBy: [
        {
          field: "ModifiedDate",
          sortOrder: 1,
        },
      ],
      offset: 0,
      limit: 100,
    },
    filterType: "AgreementTemplateFilter",
  };

  try {
    const response = await axios.post(
      `${XAUTHOR_URL}/api/template-management/v1/templatefilterrules/Agreement/${agreementId}/query`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "User-Id": USER_ID,
        },
      }
    );

    const templateId = response.data?.Result?.[0]?.Id;

    console.log("Template Id", templateId);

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

    console.log("✅ Create Agreement :", data);
    checkApiSuccess(response.data, "Fecth TemplateID Response");
    return templateId;
  } catch (error) {
    // console.error("Fetch Template Error", error);
    // return null;
    handleApiError(error, "Error in fetch ID of template");
  }
};

/*
GENERATE DOCUMENT
*/
export const generateDocument = async (
  agreementId,
  templateId,
  outputFormat = "PDF"
) => {
  const auth = getAuthData();
  const token = auth.token;
  const BASE_URL = auth.tokenData?.c_org_iurl;
  const USER_ID = auth.tokenData?.c_user_id;

  const payload = {
    TemplateId: templateId,
    IncludeWatermark: false,
    OutputFormat: outputFormat, //"PDF"
  };

  try {
    const response = await axios.post(
      `${BASE_URL}/api/clm/v1/contracts/${agreementId}/generate`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "User-Id": USER_ID,
        },
      }
    );

    console.log("Generate Response", response.data);

    const data = response.data?.Data || response.data;

    return {
      documentId: data?.DocumentId,

      documentParentId: data?.DocumentParentId,

      versionId: data?.DocumentVersionId,

      fullResponse: data,
    };
  } catch (error) {
    // console.error("Generate Doc Error", error.response?.data || error.message);
    // return null;

    handleApiError(error, "Error in generating Document");
  }
};

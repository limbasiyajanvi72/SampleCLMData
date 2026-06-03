import axios from "axios";
import Papa from "papaparse";
import { getPlatformToken } from "./platformAuth";

const masterOrgBaseUrl = import.meta.env.VITE_MASTER_BASE_URL;

const userId = import.meta.env.VITE_REACT_MASTER_USER_ID;

export const fetchCLMData = async () => {
  try {
    // const blobName =      "Agreements Sample Data";

    const blobName = "Testdata";

    const platformToken = await getPlatformToken();
    console.log(
      "platformToken:",
      platformToken,
      "master org url:",
      masterOrgBaseUrl
    );
    if (!platformToken) {
      throw new Error("Platform token not received");
    }

    // STEP 1
    const filesResponse = await axios.get(
      `${masterOrgBaseUrl}/api/drive/v1/files`,
      {
        headers: {
          Authorization: `Bearer ${platformToken}`,
          "User-Id": userId,
        },
      }
    );

    const fileId = filesResponse.data.data.find(
      (file) => file.fileName === blobName
    )?.fileId;

    if (!fileId) {
      throw new Error("CSV file not found in Drive");
    }

    // STEP 2
    const downloadResponse = await axios.get(
      `${masterOrgBaseUrl}/api/drive/v1/files/${fileId}/download`,
      {
        responseType: "blob",
        headers: {
          Authorization: `Bearer ${platformToken}`,
          "User-Id": userId,
        },
      }
    );

    const csvText = await downloadResponse.data.text();

    // STEP 3
    return new Promise((resolve, reject) => {
      Papa.parse(csvText, {
        header: true,
        skipEmptyLines: true,

        complete: (results) => {
          resolve(results.data);
        },

        error: (error) => {
          reject(error);
        },
      });
    });
  } catch (error) {
    console.error("Drive CSV Read Error", error);

    return [];
  }
};

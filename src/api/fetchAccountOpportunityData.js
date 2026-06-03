import axios from "axios";
import { getAuthData } from "./loginPlatformAuth";
/*
ACCOUNT QUERY
*/
export const fetchAccountData = async (accountName) => {
  console.log("accountName--", accountName);

  const auth = getAuthData();

  const token = auth.token;
  const BASE_URL = auth.tokenData?.c_org_iurl;
  const USER_ID = auth.tokenData?.c_user_id;
  try {
    const payload = {
      ObjectName: "Account",
      Criteria: accountName,
      AdditionalTypeAheadFilterCriteria: "",
      Select: [],
      Skip: 0,
      Limit: 10,
      SearchType: "TypeAhead",
    };

    const response = await axios.post(
      `${BASE_URL}/api/search/v1/objects/Account/query?includeTotalCount=true`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "User-Id": USER_ID,
        },
      }
    );
    console.log("Response account Id--->", response.data.Data[0].Id);
    console.log("Response account Id-2-->", response.data.Data);
    // checkApiSuccess(response.data, "Fecth Account");
    return response.data.Data || [];
  } catch (error) {
    console.error("Account Fetch Error", error);
    //handleApiError(error, "Fetch Account Error");
    return [];
  }
};

/*
OPPORTUNITY QUERY
*/
export const fetchOpportunityData = async (oppName) => {
  console.log("oppName--", oppName);

  const auth = getAuthData();

  const token = auth.token;
  const BASE_URL = auth.tokenData?.c_org_iurl;
  const USER_ID = auth.tokenData?.c_user_id;

  try {
    const payload = {
      ObjectName: "Opportunity",
      Criteria: oppName,
      AdditionalTypeAheadFilterCriteria: "",
      Select: [],
      Skip: 0,
      Limit: 10,
      SearchType: "TypeAhead",
    };

    const response = await axios.post(
      `${BASE_URL}/api/search/v1/objects/Opportunity/query?includeTotalCount=true`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "User-Id": USER_ID,
        },
      }
    );
    console.log("Response opportunityId--->", response.data);
    // checkApiSuccess(response.data, "Fecth Account");
    return response.data.Data || [];
  } catch (error) {
    console.error("Opportunity Fetch Error", error);
    return [];
    // handleApiError(error, "Create Agreement");
  }
};

import axios from "axios";
import { getAuthData } from "./loginPlatformAuth";

export const createOpportunity = async (oppName) => {


 const auth = getAuthData();
  const token = auth.token;
    const BASE_URL = auth.tokenData?.c_org_iurl;
    const USER_ID = auth.tokenData?.c_user_id;


  try {

    const payload = {
      Name: oppName     
    };

    const response = await axios.post(
      `${BASE_URL}/api/data/v1/objects/Opportunity`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "User-Id": USER_ID
        }
      }
    );

    console.log("✅ Opportunity Created:", response.data);

    return response.data?.Data;

  } catch (error) {
    console.error("❌ Opportunity Create Error", error.response?.data || error.message);
    throw error;
  }
};
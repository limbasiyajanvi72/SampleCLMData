import axios from "axios";
import { getAuthData } from "./loginPlatformAuth";

export const createAccount = async (accountName) => {
  const auth = getAuthData();

  const token = auth.token;
  const BASE_URL = auth.tokenData?.c_org_iurl;
  const USER_ID = auth.tokenData?.c_user_id;

  console.log("auth:", auth);

  try {
    const payload = {
      Name: accountName,
    };

    const response = await axios.post(
      `${BASE_URL}/api/data/v1/objects/Account`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          "User-Id": USER_ID,
        },
      }
    );

    console.log("✅ Account Created:", response.data);

    return response.data?.Data;
  } catch (error) {
    console.error(
      "❌ Account Create Error",
      error.response?.data || error.message
    );
    throw error;
  }
};

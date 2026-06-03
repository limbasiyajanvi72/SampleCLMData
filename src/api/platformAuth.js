import axios from "axios";
import qs from "qs";

const CLIENT_ID     ="267afd12-68b4-4a83-b37a-429b74f231d2"; //import.meta.env.VITE_REACT_APP_CLIENT_ID;
const CLIENT_SECRET = "AzGU_3?O0@jPW08Uc?c1u$A$G" //import.meta.env.VITE_REACT_APP_CLIENT_SECRET;

export const getPlatformToken = async () => {

  console.log(" CLIENT_ID:", CLIENT_ID);
  console.log(" CLIENT_SECRET:", CLIENT_SECRET);

  const data = qs.stringify({
    grant_type:    "client_credentials",
    scope:         "sign",
    client_id:     CLIENT_ID,
    client_secret: CLIENT_SECRET,
  });

  try {
    const response = await axios.post(
      "https://login-rls.congacloud.com/api/v1/auth/connect/token",
      data,
      {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
         
        },
      }
    );

    console.log("✅ Token received:", response.data.access_token);
    return response.data.access_token;

  } catch (error) {
    console.error("❌ Platform Token Error:", error.response?.data || error.message);
    return null;
  }
};
// src/utils/apiErrorHandler.js

/**
 * Custom error class that carries clean API message
 * Preserves the message through throw/catch chain
 */
export class ApiError extends Error {
  constructor(message) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * Extracts clean error message from any API error
 */
export const extractErrorMessage = (error) => {
  const responseData = error?.response?.data;

  return (
    responseData?.Errors?.[0]?.Message ||
    responseData?.Error?.[0]?.Message ||
    responseData?.Message ||
    responseData?.message ||
    responseData?.error ||
    responseData?.Error ||
    (typeof responseData === "string" ? responseData : null) ||
    error?.message ||
    "Unknown error"
  );
};

/**
 * Checks Success: false in API response body (HTTP 200 but failed)
 */
export const checkApiSuccess = (data, fallbackMsg = "API call failed") => {
  if (data?.Success === false) {
    const errMsg =
      data?.Errors?.[0]?.Message ||
      data?.Error?.[0]?.Message ||
      data?.Message ||
      fallbackMsg;

    throw new ApiError(errMsg);
  }
};

/**
 * Single handler — use this in every API catch block
 * Extracts message, logs it, throws ApiError with clean message
 */
export const handleApiError = (error, apiName = "API") => {
  const errMsg = extractErrorMessage(error);
  console.error(`❌ ${apiName} Error:`, errMsg);
  throw new ApiError(errMsg); // ✅ ApiError carries clean message
};

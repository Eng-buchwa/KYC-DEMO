import apiClient from "./apiClient";

export async function getVerifications() {
  const { data } = await apiClient.get("/verifications/me");
  return data;
}

export async function issueVerificationToken(payload) {
  const { data } = await apiClient.post("/verification-tokens", payload);
  return data;
}

export async function redeemVerificationToken(token) {
  const { data } = await apiClient.post("/verification-tokens/redeem", { token });
  return data;
}

export function getVerificationApiError(error, fallback) {
  if (!error.response) return "Unable to connect to the server. Please try again.";
  return error.response.data?.detail || fallback;
}

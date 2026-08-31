import apiClient from "./apiClient";

function isNotFound(error) {
  return error.response?.status === 404;
}

export async function getOrganization() {
  try {
    const { data } = await apiClient.get("/organizations/me");
    return data;
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

export async function createOrganization(payload) {
  const { data } = await apiClient.post("/organizations", payload);
  return data;
}

export async function getKyc() {
  try {
    const { data } = await apiClient.get("/kyc/me");
    return data;
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

export async function submitKyc(payload) {
  const formData = new FormData();
  formData.append("registration_number", payload.registration_number);
  formData.append("tin", payload.tin);
  formData.append("tin_document", payload.tin_document);
  const { data } = await apiClient.post("/kyc", formData);
  return data;
}

export async function downloadOwnTinDocument() {
  const { data } = await apiClient.get("/kyc/me/tin-document", {
    responseType: "blob",
  });
  return data;
}

export async function getOnboardingState() {
  const organization = await getOrganization();
  const kyc = organization ? await getKyc() : null;
  return { organization, kyc };
}

export function getReadableApiError(error, fallback) {
  if (!error.response) return "Unable to connect to the server. Please try again.";
  if (error.response.status === 422) {
    return typeof error.response.data?.detail === "string"
      ? error.response.data.detail
      : "Check the information provided and try again.";
  }
  return fallback;
}

import apiClient from "./apiClient";

export async function getAdminKycApplications() {
  const { data } = await apiClient.get("/admin/kyc");
  return data;
}

export async function getAdminKycApplication(kycId) {
  const { data } = await apiClient.get(`/admin/kyc/${kycId}`);
  return data;
}

export async function approveAdminKyc(kycId) {
  const { data } = await apiClient.patch(`/admin/kyc/${kycId}/approve`);
  return data;
}

export async function rejectAdminKyc(kycId, reason) {
  const { data } = await apiClient.patch(`/admin/kyc/${kycId}/reject`, { reason });
  return data;
}

export async function downloadAdminTinDocument(kycId) {
  const { data } = await apiClient.get(`/admin/kyc/${kycId}/tin-document`, {
    responseType: "blob",
  });
  return data;
}

export function getAdminApiError(error, fallback) {
  if (!error.response) return "Unable to connect to the server. Please try again.";
  if (error.response.status === 403) return "Administrator access is required.";
  if (error.response.status === 404) return "The KYC application could not be found.";
  if (error.response.status === 409) return "This KYC application has already been reviewed.";
  if (error.response.status === 422) return "Check the submitted information and try again.";
  return fallback;
}

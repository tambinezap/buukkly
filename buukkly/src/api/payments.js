import client from "./client";

export const getPaymentOverview = () => client.get("/payments/overview");

export const updatePayoutDetails = (payload) =>
  client.put("/payments/payout-details", payload);

export const requestWithdrawal = (payload) =>
  client.post("/payments/withdrawals", payload);

export const cancelWithdrawal = (withdrawalId) =>
  client.post(`/payments/withdrawals/${withdrawalId}/cancel`);
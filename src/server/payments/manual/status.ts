export const manualStatuses = ["pending_payment", "receipt_submitted", "processing", "pending_review", "approved", "rejected", "test_delivered", "expired", "cancelled"] as const;
export type ManualStatus = (typeof manualStatuses)[number];

/** The only allowed moves. approved, expired and cancelled are final. */
export const transitions: Record<ManualStatus, readonly ManualStatus[]> = {
  pending_payment: ["receipt_submitted", "test_delivered", "expired", "cancelled"],
  receipt_submitted: ["processing", "pending_review", "test_delivered", "cancelled"],
  processing: ["pending_review", "cancelled"],
  pending_review: ["approved", "rejected", "cancelled"],
  rejected: ["receipt_submitted", "expired", "cancelled"],
  approved: [],
  test_delivered: [],
  expired: [],
  cancelled: [],
};

export const canTransition = (from: ManualStatus, to: ManualStatus) => transitions[from].includes(to);
export const canUpload = (status: ManualStatus) => canTransition(status, "receipt_submitted");

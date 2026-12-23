// Gallery contract, shared by the builder (which resizes before upload) and the API.

export const photoLimits = {
  perInvitation: 6,
  /** Upload size after the browser re-encodes the photo. */
  maxBytes: 1024 * 1024,
  /** The builder scales the longer side down to this; the server accepts up to 4000. */
  targetSide: 1600,
  maxSide: 4000,
} as const;

export type InvitationPhoto = { id: string; width: number; height: number; byteSize: number; createdAt: string };

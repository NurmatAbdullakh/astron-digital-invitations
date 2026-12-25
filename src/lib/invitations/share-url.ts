/** Short public address of a published invitation; the page takes its language from the invitation. */
export function publicInvitationPath(slug: string): string {
  return `/i/${slug}`;
}

export function publicInvitationUrl(slug: string, siteUrl: string): string {
  return `${siteUrl.trim().replace(/\/+$/, "")}${publicInvitationPath(slug)}`;
}

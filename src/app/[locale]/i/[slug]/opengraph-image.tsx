import { invitationOpenGraphImage } from "@/components/invitations/InvitationOpenGraphImage";

export const alt = "Maktub by Astron — digital invitation";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  return invitationOpenGraphImage((await params).slug);
}

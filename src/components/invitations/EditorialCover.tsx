import type { InvitationDetails, InvitationEventType, InvitationLocale } from "@/lib/invitations/draft";
import { getInvitationTemplate } from "@/lib/invitations/templates";
import { IssueLine, Masthead } from "./heroes/EditorialHero";
import { heroView, Names } from "./heroes/shared";

/** The closed magazine shown by the intro (EnvelopeIntro variant="cover"); decorative. */
export default function EditorialCover({ locale, eventType, details }: { locale: InvitationLocale; eventType: InvitationEventType; details: InvitationDetails }) {
  const view = heroView({ template: getInvitationTemplate("editorial"), locale, eventType, details, mode: "page", headingLevel: "p" });
  return (
    <div className="ed-front">
      <IssueLine view={view} />
      <Masthead view={view} />
      <div className="ed-front-art" />
      <Names view={view} className="ed-names" />
      <span className="ed-barcode" />
    </div>
  );
}

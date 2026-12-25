"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createHref, glow } from "@/components/catalog/parts";
import { TemplateThumb } from "@/components/invitations/TemplateHero";
import { dateParts } from "@/lib/invitations/content";
import type { InvitationLocale } from "@/lib/invitations/draft";
import { loadGuestStatus, type GuestStatus } from "@/lib/invitations/draft-sync";
import { eventTypeNames, sampleDetails } from "@/lib/invitations/invitation-copy";
import { listDeviceInvitations, type DeviceInvitation } from "@/lib/invitations/my-invitations";
import { getInvitationTemplate, isInvitationTemplateId } from "@/lib/invitations/templates";
import { publicInvitationPath } from "@/lib/invitations/share-url";

const copy = {
  uz: { loading: "Yuklanmoqda…", emptyTitle: "Hozircha taklifnoma yo‘q", emptyHelp: "Shu qurilma va brauzerda yaratgan taklifnomalaringiz shu yerda ko‘rinadi.", cta: "Katalogdan dizayn tanlash", resume: "Davom ettirish", open: "Ochish", order: "Buyurtma", noDate: "Sana kiritilmagan", noName: "Ismsiz taklifnoma",
    status: { draft: "Qoralama", pending_payment: "To‘lov kutilmoqda", paid: "To‘landi", published: "E’lon qilingan", cancelled: "Bekor qilingan", unknown: "Holatni tekshirib bo‘lmadi" } },
  ru: { loading: "Загружаем…", emptyTitle: "Приглашений пока нет", emptyHelp: "Здесь появятся приглашения, созданные на этом устройстве и в этом браузере.", cta: "Выбрать дизайн в каталоге", resume: "Продолжить", open: "Открыть", order: "Заказ", noDate: "Дата не указана", noName: "Приглашение без имени",
    status: { draft: "Черновик", pending_payment: "Ожидает оплаты", paid: "Оплачено", published: "Опубликовано", cancelled: "Отменено", unknown: "Статус не удалось проверить" } },
  en: { loading: "Loading…", emptyTitle: "No invitations yet", emptyHelp: "Invitations created on this device, in this browser, appear here.", cta: "Choose a design", resume: "Continue", open: "Open", order: "Order", noDate: "No date yet", noName: "Untitled invitation",
    status: { draft: "Draft", pending_payment: "Awaiting payment", paid: "Paid", published: "Published", cancelled: "Cancelled", unknown: "Status unavailable" } },
} as const;

type Item = DeviceInvitation & { server: GuestStatus | null; missing: boolean };

async function load(entry: DeviceInvitation): Promise<Item> {
  const result = entry.ref ? await loadGuestStatus(entry.ref.id, entry.ref.token) : null;
  return { ...entry, server: result === "not_found" ? null : result, missing: result === "not_found" };
}

function Card({ item, locale }: { item: Item; locale: InvitationLocale }) {
  const t = copy[locale];
  const data = item.server ?? item.local;
  if (!data || !isInvitationTemplateId(data.templateId)) return null;
  const template = getInvitationTemplate(data.templateId);
  const eventType = data.eventType as keyof (typeof eventTypeNames)["ru"];
  // The local copy may be newer than the server draft (autosave delay, offline).
  const status = item.server?.status ?? (item.ref && !item.missing ? "unknown" : "draft");
  const details = status === "draft" && item.local?.details.hosts ? item.local.details : data.details;
  const name = details.hosts.trim() || details.title.trim() || t.noName;
  const editLocale = item.local?.locale ?? (data.locale as InvitationLocale);
  const editable = status === "draft" || status === "unknown";
  const orderHref = item.ref ? `/${locale}/order/${item.ref.id}` : "";
  const publicHref = status === "published" && item.server?.publicSlug ? publicInvitationPath(item.server.publicSlug) : "";
  return (
    <li className="cine-item" style={glow(template)}>
      <div className="cine-poster">
        <TemplateThumb className="tpl-thumb" decorative template={template} locale={locale} eventType={eventType} details={details.hosts.trim() ? details : sampleDetails(eventType, locale)} />
      </div>
      <div className="cine-item-body">
        <span className="cine-status" data-status={status}>{t.status[status]}</span>
        <h2>{name}</h2>
        <p>{dateParts(details.date, locale)?.full ?? t.noDate}</p>
        <span className="cine-tag">{template.name[locale]} · {eventTypeNames[locale][eventType]}</span>
        <div className="cine-cta">
          {editable
            ? <Link className="cine-btn cine-btn--main" href={createHref(editLocale, template.id, eventType)} aria-label={`${t.resume}: ${name}`}>{t.resume}</Link>
            : <Link className="cine-btn cine-btn--main" href={publicHref || orderHref} aria-label={`${t.open}: ${name}`}>{t.open}</Link>}
          {publicHref && <Link className="cine-btn" href={orderHref}>{t.order}</Link>}
        </div>
      </div>
    </li>
  );
}

export default function MyInvitations({ locale }: { locale: InvitationLocale }) {
  const t = copy[locale];
  const [items, setItems] = useState<Item[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    let entries: DeviceInvitation[] = [];
    try { entries = listDeviceInvitations(); } catch { /* storage blocked: show the empty state */ }
    void Promise.all(entries.map(load)).then((loaded) => {
      // A removed or expired invitation with no local copy has nothing left to show.
      if (!cancelled) setItems(loaded.filter((item) => item.server || item.local || (item.ref && !item.missing)));
    });
    return () => { cancelled = true; };
  }, []);

  if (!items) return <p className="cine-note" role="status">{t.loading}</p>;
  if (items.length === 0) {
    return (
      <div className="cine-empty">
        <div className="cine-empty-art" aria-hidden="true"><span /><span /><span /></div>
        <h2>{t.emptyTitle}</h2>
        <p>{t.emptyHelp}</p>
        <Link className="cine-btn cine-btn--main" href={`/${locale}/templates`}>{t.cta}</Link>
      </div>
    );
  }
  return <ul>{items.map((item) => <Card key={item.key} item={item} locale={locale} />)}</ul>;
}

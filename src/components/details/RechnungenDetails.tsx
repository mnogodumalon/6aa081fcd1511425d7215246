import type { Rechnungen, Kunden, Projekte, BeraterInnen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { MediaThumbnail } from '@/components/widgets/MediaViewer';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface RechnungenDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Rechnungen;
  /** N:1-Ziel „Kunden": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  kundenList: Kunden[];
  /** Klick auf die Kunden-Relation → overlay.push auf dessen Detail. */
  onOpenKunden?: (record: Kunden) => void;
  /** N:1-Ziel „Projekte": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  projekteList: Projekte[];
  /** Klick auf die Projekte-Relation → overlay.push auf dessen Detail. */
  onOpenProjekte?: (record: Projekte) => void;
  /** N:1-Ziel „BeraterInnen": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  beraterInnenList: BeraterInnen[];
  /** Klick auf die BeraterInnen-Relation → overlay.push auf dessen Detail. */
  onOpenBeraterInnen?: (record: BeraterInnen) => void;
}

export function RechnungenDetails({
  record,
  kundenList,
  onOpenKunden,
  projekteList,
  onOpenProjekte,
  beraterInnenList,
  onOpenBeraterInnen,
}: RechnungenDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const kundeTarget = kundenList.find(r => r.record_id === extractRecordId(record.fields.kunde));
  const projektTarget = projekteList.find(r => r.record_id === extractRecordId(record.fields.projekt));
  const freigabe_zustaendigTarget = beraterInnenList.find(r => r.record_id === extractRecordId(record.fields.freigabe_zustaendig));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('rechnungen', 'rechnungsnummer')} value={record.fields.rechnungsnummer} format="text" />
        <RecordField label={fieldLabel('rechnungen', 'rechnungsdatum')} value={record.fields.rechnungsdatum} format="date" />
        <RecordField label={fieldLabel('rechnungen', 'faelligkeitsdatum')} value={record.fields.faelligkeitsdatum} format="date" />
        <RecordField label={fieldLabel('rechnungen', 'rechnungsstatus')} value={record.fields.rechnungsstatus} format="pill" />
        <RecordField label={fieldLabel('rechnungen', 'abrechnungsmonat')} value={record.fields.abrechnungsmonat} format="pill" />
        <RecordField label={fieldLabel('rechnungen', 'abrechnungsjahr')} value={record.fields.abrechnungsjahr} format="text" />
        <RecordField label={fieldLabel('rechnungen', 'nettobetrag')} value={record.fields.nettobetrag} format="text" />
        <RecordField label={fieldLabel('rechnungen', 'mehrwertsteuer')} value={record.fields.mehrwertsteuer} format="text" />
        <RecordField label={fieldLabel('rechnungen', 'gesamtbetrag')} value={record.fields.gesamtbetrag} format="text" />
        <RecordField label={fieldLabel('rechnungen', 'zahlungseingang')} value={record.fields.zahlungseingang} format="date" />
        <RecordField label={fieldLabel('rechnungen', 'leistungspositionen')} value={record.fields.leistungspositionen} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('rechnungen', 'notizen')} value={record.fields.notizen} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('rechnungen', 'rechnungsdatei')} className="md:col-span-2">
          {record.fields.rechnungsdatei ? (
            <MediaThumbnail src={record.fields.rechnungsdatei as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('rechnungen', 'berater')} value={Array.isArray(record.fields.berater) ? record.fields.berater.map((u: unknown) => beraterInnenList.find(t => t.record_id === extractRecordId(u))?.fields.titel ?? '—').join(', ') : null} format="text" />
        <RecordField label={fieldLabel('rechnungen', 'freigabestatus')} value={record.fields.freigabestatus} format="pill" />
        <RecordField label={fieldLabel('rechnungen', 'freigabedatum')} value={record.fields.freigabedatum} format="date" />
        <RecordField label={fieldLabel('rechnungen', 'freigabekommentar')} value={record.fields.freigabekommentar} format="longtext" className="md:col-span-2" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={2}>
        <RecordRelation
          label={fieldLabel('rechnungen', 'kunde')}
          name={kundeTarget ? (displayNameOf('kunden', kundeTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[kundeTarget?.fields.email, kundeTarget?.fields.telefon].filter(Boolean).join(' · ') || undefined}
          onClick={kundeTarget && onOpenKunden ? () => onOpenKunden!(kundeTarget!) : undefined}
        />
        <RecordRelation
          label={fieldLabel('rechnungen', 'projekt')}
          name={projektTarget ? (displayNameOf('projekte', projektTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[projektTarget?.fields.projektstart_jahr].filter(Boolean).join(' · ') || undefined}
          onClick={projektTarget && onOpenProjekte ? () => onOpenProjekte!(projektTarget!) : undefined}
        />
        <RecordRelation
          label={fieldLabel('rechnungen', 'freigabe_zustaendig')}
          name={freigabe_zustaendigTarget ? (displayNameOf('berater/innen', freigabe_zustaendigTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[freigabe_zustaendigTarget?.fields.email_beruflich, freigabe_zustaendigTarget?.fields.email_privat].filter(Boolean).join(' · ') || undefined}
          onClick={freigabe_zustaendigTarget && onOpenBeraterInnen ? () => onOpenBeraterInnen!(freigabe_zustaendigTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.RECHNUNGEN} recordId={record.record_id} readOnly={!perms.canWrite('rechnungen')} />
    </>
  );
}

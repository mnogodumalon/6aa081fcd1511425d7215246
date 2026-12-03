import type { Ansprechpartner, Kunden, Projekte } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface AnsprechpartnerDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Ansprechpartner;
  /** N:1-Ziel „Kunden": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  kundenList: Kunden[];
  /** Klick auf die Kunden-Relation → overlay.push auf dessen Detail. */
  onOpenKunden?: (record: Kunden) => void;
  /** 1:N „Projekte" (ansprechpartner_kunde): VOLLE Liste — der Block filtert auf diesen Record. */
  projekteList: Projekte[];
  /** Zeilen-Klick → overlay.push auf das Projekte-Detail (nie der Edit-Dialog). */
  onOpenProjekte: (record: Projekte) => void;
  /** Kontextuelles „+": öffnet den Projekte-Dialog mit diesem Record vorgesetzt. */
  onAddProjekte?: () => void;
}

export function AnsprechpartnerDetails({
  record,
  kundenList,
  onOpenKunden,
  projekteList,
  onOpenProjekte,
  onAddProjekte,
}: AnsprechpartnerDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const kundeTarget = kundenList.find(r => r.record_id === extractRecordId(record.fields.kunde));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('ansprechpartner', 'bemerkung')} value={record.fields.bemerkung} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('ansprechpartner', 'hauptansprechpartner')} value={record.fields.hauptansprechpartner} format="bool" />
        <RecordField label={fieldLabel('ansprechpartner', 'vorname')} value={record.fields.vorname} format="text" />
        <RecordField label={fieldLabel('ansprechpartner', 'nachname')} value={record.fields.nachname} format="text" />
        <RecordField label={fieldLabel('ansprechpartner', 'email')} value={record.fields.email} format="email" />
        <RecordField label={fieldLabel('ansprechpartner', 'telefon')} value={record.fields.telefon} format="text" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('ansprechpartner', 'kunde')}
          name={kundeTarget ? (displayNameOf('kunden', kundeTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[kundeTarget?.fields.email, kundeTarget?.fields.telefon].filter(Boolean).join(' · ') || undefined}
          onClick={kundeTarget && onOpenKunden ? () => onOpenKunden!(kundeTarget!) : undefined}
        />
      </RecordSection>

      <SatelliteSection
        title={appLabel('projekte')}
        items={projekteList.filter(r => extractRecordId(r.fields.ansprechpartner_kunde) === record.record_id)}
        map={r => ({ name: displayNameOf('projekte', r.fields as Record<string, unknown>) || appLabel('projekte'), meta: displayPart(r.fields.projektende) })}
        onOpen={onOpenProjekte}
        onAdd={onAddProjekte}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.ANSPRECHPARTNER} recordId={record.record_id} readOnly={!perms.canWrite('ansprechpartner')} />
    </>
  );
}

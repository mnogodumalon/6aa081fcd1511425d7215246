import type { Leistungskatalog, BeraterInnen, Zeiterfassung } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface LeistungskatalogDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: Leistungskatalog;
  /** N:1-Ziel „BeraterInnen": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  beraterInnenList: BeraterInnen[];
  /** Reserviert — BeraterInnen ist hier nur über ein Mehrfach-Feld verknüpft (Text-Join, keine Einzel-Relation); Übergabe erlaubt, aber ohne Wirkung. */
  onOpenBeraterInnen?: (record: BeraterInnen) => void;
  /** 1:N „Berater/innen" (leistungen): VOLLE Liste — der Block filtert auf diesen Record. */
  beraterInnenLeistungenList: BeraterInnen[];
  /** Zeilen-Klick → overlay.push auf das BeraterInnen-Detail (nie der Edit-Dialog). */
  onOpenBeraterInnenLeistungen: (record: BeraterInnen) => void;
  /** Kontextuelles „+": öffnet den BeraterInnen-Dialog mit diesem Record vorgesetzt. */
  onAddBeraterInnenLeistungen?: () => void;
  /** „Vorhandene wählen": Listenfeld-Rückbezug — hängt diesen Record an einen bestehenden BeraterInnen-Datensatz. */
  onPickBeraterInnenLeistungen?: () => void;
  /** 1:N „Zeiterfassung" (leistung): VOLLE Liste — der Block filtert auf diesen Record. */
  zeiterfassungList: Zeiterfassung[];
  /** Zeilen-Klick → overlay.push auf das Zeiterfassung-Detail (nie der Edit-Dialog). */
  onOpenZeiterfassung: (record: Zeiterfassung) => void;
  /** Kontextuelles „+": öffnet den Zeiterfassung-Dialog mit diesem Record vorgesetzt. */
  onAddZeiterfassung?: () => void;
}

export function LeistungskatalogDetails({
  record,
  beraterInnenList,
  beraterInnenLeistungenList,
  onOpenBeraterInnenLeistungen,
  onAddBeraterInnenLeistungen,
  onPickBeraterInnenLeistungen,
  zeiterfassungList,
  onOpenZeiterfassung,
  onAddZeiterfassung,
}: LeistungskatalogDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('leistungskatalog', 'leistungsbezeichnung')} value={record.fields.leistungsbezeichnung} format="text" />
        <RecordField label={fieldLabel('leistungskatalog', 'leistungstyp')} value={record.fields.leistungstyp} format="pill" />
        <RecordField label={fieldLabel('leistungskatalog', 'beschreibung')} value={record.fields.beschreibung} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('leistungskatalog', 'kostenvoranschlag')} value={record.fields.kostenvoranschlag} format="text" />
        <RecordField label={fieldLabel('leistungskatalog', 'stundensatz_leistung')} value={record.fields.stundensatz_leistung} format="text" />
        <RecordField label={fieldLabel('leistungskatalog', 'einheit')} value={record.fields.einheit} format="pill" />
        <RecordField label={fieldLabel('leistungskatalog', 'verfuegbarkeit')} value={record.fields.verfuegbarkeit} format="longtext" className="md:col-span-2" />
        <RecordField label={fieldLabel('leistungskatalog', 'kuerzel')} value={record.fields.kuerzel} format="text" />
        <RecordField label={fieldLabel('leistungskatalog', 'berater_innen')} value={Array.isArray(record.fields.berater_innen) ? record.fields.berater_innen.map((u: unknown) => beraterInnenList.find(t => t.record_id === extractRecordId(u))?.fields.titel ?? '—').join(', ') : null} format="text" />
      </RecordSection>

      <SatelliteSection
        title={`${appLabel('berater/innen')} · ${fieldLabel('berater/innen', 'leistungen')}`}
        items={beraterInnenLeistungenList.filter(r => Array.isArray(r.fields.leistungen) && r.fields.leistungen.some((u: unknown) => extractRecordId(u) === record.record_id))}
        map={r => ({ name: displayNameOf('berater/innen', r.fields as Record<string, unknown>) || appLabel('berater/innen'), meta: displayPart(r.fields.einstiegsdatum) })}
        onOpen={onOpenBeraterInnenLeistungen}
        onAdd={onAddBeraterInnenLeistungen}
        onPick={onPickBeraterInnenLeistungen}
        getKey={r => r.record_id}
      />

      <SatelliteSection
        title={appLabel('zeiterfassung')}
        items={zeiterfassungList.filter(r => extractRecordId(r.fields.leistung) === record.record_id)}
        map={r => ({ name: displayNameOf('zeiterfassung', r.fields as Record<string, unknown>) || appLabel('zeiterfassung'), meta: displayPart(r.fields.datum) })}
        onOpen={onOpenZeiterfassung}
        onAdd={onAddZeiterfassung}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.LEISTUNGSKATALOG} recordId={record.record_id} readOnly={!perms.canWrite('leistungskatalog')} />
    </>
  );
}

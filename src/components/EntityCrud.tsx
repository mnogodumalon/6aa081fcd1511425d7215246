/**
 * EntityCrud — pre-generated CRUD + overlay plumbing for the dashboard.
 * Compose it; NEVER re-roll dialog state, submit handlers, an overlay stack
 * or a RecordOverlayHost in the page — this file owns all of it.
 *
 * API at a glance:
 *   const data = useDashboardData();
 *   const crud = useEntityCrud(data, {
 *     // optional — the ONE semantic slot on the overlay: the record's next
 *     // workflow step. Return undefined for types without one.
 *     footer: (top) => top.type === 'beraterInnen'
 *       ? { label: …, onClick: () => … }
 *       : undefined,
 *   });
 *
 *   `top.type` is the SAME camelCase key as `crud.<entity>` — one spelling
 *   per entity, everywhere in this API.
 *   …
 *   crud.beraterInnen.openCreate({ …defaults })   // create dialog, prefilled — defaults are
 *                                       // shape-tolerant: bare lookup keys / record ids are fine
 *   crud.beraterInnen.openEdit(record)            // edit dialog (recordId + defaults wired)
 *   crud.beraterInnen.openDetail(record)          // record overlay — pass the RAW record,
 *                                       // enrichment is resolved inside
 *   crud.overlay                         // RecordOverlayStack<OverlayItem> for drills:
 *                                       // push / pop / replace / close
 *   crud.enriched.beraterInnen              // the display-ready array for EVERY entity —
 *                                       // Enriched* where relations exist, the raw array
 *                                       // otherwise. Reuse these; never call enrich*()
 *                                       // in the page, and never guess which entity has
 *                                       // one: they all do.
 *   {crud.surfaces}                      // render ONCE at the end of the page JSX:
 *                                       // all entity dialogs + the overlay host
 *
 * Built in (do NOT re-implement): optimistic update + Rückgängig counter-write
 * on edit, fetchAll-on-error, edit-from-overlay, and per-entity overlay bodies
 * (RecordHeader + <{Entity}Details> with every relation reachable and the
 * contextual "+" prefilled; list-field back-references additionally get a
 * "choose existing" picker that links an EXISTING record — built in, do not
 * re-roll). Drag writes (onEventDrop/onCardMove) stay YOURS:
 * optimistic setter first, PATCH in background, undoToast with counter-write.
 *
 * Overlay content per entity (the host renders these — you never compose
 * Details blocks yourself):
 *   berater/innen: nachname, vorname, titel, strasse, hausnummer, plz, ort, email_beruflich, …  ·  → leistungskatalog · → projekte · ← leistungskatalog (list + contextual + + choose existing) · ← projekte (list + contextual +) · ← angebote (list + contextual +) · ← zeiterfassung (list + contextual +) · ← rechnungen (list + contextual + + choose existing) · ← rechnungen (list + contextual +)
 *   ansprechpartner: bemerkung, hauptansprechpartner, kunde, vorname, nachname, email, telefon  ·  → kunden · ← projekte (list + contextual +)
 *   kunden: kundenname, kundentyp, email, telefon, strasse, hausnummer, plz, ort, …  ·  → projekte · ← ansprechpartner (list + contextual +) · ← projekte (list + contextual +) · ← angebote (list + contextual +) · ← rechnungen (list + contextual +)
 *   leistungskatalog: leistungsbezeichnung, leistungstyp, beschreibung, kostenvoranschlag, stundensatz_leistung, einheit, verfuegbarkeit, kuerzel, …  ·  → berater/innen · ← berater/innen (list + contextual + + choose existing) · ← zeiterfassung (list + contextual +)
 *   projekte: projektkennung, projektnummer, projektart, projektstart_jahr, projektstart_monat, status, ansprechpartner_kunde, letzter_schritt, …  ·  → ansprechpartner · → kunden · → berater/innen · ← berater/innen (list + contextual + + choose existing) · ← kunden (list + contextual + + choose existing) · ← angebote (list + contextual +) · ← zeiterfassung (list + contextual +) · ← rechnungen (list + contextual +)
 *   angebote: angebotsnummer, angebotsjahr, angebotstyp, angebotsdatum, gueltig_bis, zeitrahmen_anfang, zeitrahmen_ende, dauer, …  ·  → projekte · → kunden · → berater/innen
 *   zeiterfassung: datum, stunden, monat, jahr, taetigkeitsbeschreibung, verrechenbar, notizen, berater, …  ·  → berater/innen · → projekte · → leistungskatalog
 *   rechnungen: rechnungsnummer, rechnungsdatum, faelligkeitsdatum, rechnungsstatus, abrechnungsmonat, abrechnungsjahr, nettobetrag, mehrwertsteuer, …  ·  → kunden · → projekte · → berater/innen
 */
import { useState, useMemo, type ReactNode } from 'react';
import type { BeraterInnen, Ansprechpartner, Kunden, Leistungskatalog, Projekte, Angebote, Zeiterfassung, Rechnungen } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, createRecordUrl, extractRecordIds } from '@/services/livingAppsService';
import { enrichBeraterInnen, enrichAnsprechpartner, enrichKunden, enrichLeistungskatalog, enrichProjekte, enrichAngebote, enrichZeiterfassung, enrichRechnungen } from '@/lib/enrich';
import type { EnrichedBeraterInnen, EnrichedAnsprechpartner, EnrichedKunden, EnrichedLeistungskatalog, EnrichedProjekte, EnrichedAngebote, EnrichedZeiterfassung, EnrichedRechnungen } from '@/types/enriched';
import { useDashboardData } from '@/hooks/useDashboardData';
import {
  useRecordOverlayStack, RecordOverlayHost, RecordHeader,
  type RecordOverlayStack,
} from '@/components/widgets/RecordView';
import { BeraterInnenDialog, type BeraterInnenDialogDefaults } from '@/components/dialogs/BeraterInnenDialog';
import { BeraterInnenDetails } from '@/components/details/BeraterInnenDetails';
import { AnsprechpartnerDialog, type AnsprechpartnerDialogDefaults } from '@/components/dialogs/AnsprechpartnerDialog';
import { AnsprechpartnerDetails } from '@/components/details/AnsprechpartnerDetails';
import { KundenDialog, type KundenDialogDefaults } from '@/components/dialogs/KundenDialog';
import { KundenDetails } from '@/components/details/KundenDetails';
import { LeistungskatalogDialog, type LeistungskatalogDialogDefaults } from '@/components/dialogs/LeistungskatalogDialog';
import { LeistungskatalogDetails } from '@/components/details/LeistungskatalogDetails';
import { ProjekteDialog, type ProjekteDialogDefaults } from '@/components/dialogs/ProjekteDialog';
import { ProjekteDetails } from '@/components/details/ProjekteDetails';
import { AngeboteDialog, type AngeboteDialogDefaults } from '@/components/dialogs/AngeboteDialog';
import { AngeboteDetails } from '@/components/details/AngeboteDetails';
import { ZeiterfassungDialog, type ZeiterfassungDialogDefaults } from '@/components/dialogs/ZeiterfassungDialog';
import { ZeiterfassungDetails } from '@/components/details/ZeiterfassungDetails';
import { RechnungenDialog, type RechnungenDialogDefaults } from '@/components/dialogs/RechnungenDialog';
import { RechnungenDetails } from '@/components/details/RechnungenDetails';
import { PickExistingDialog } from '@/components/PickExistingDialog';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { t, appLabel } from '@/i18n';
import { undoToast } from '@/lib/polish';
import { usePermissions } from '@/lib/permissions';
import { toast } from 'sonner';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import { displayNameOf, displayPart } from '@/lib/journey/rules';
import { formatDate } from '@/lib/formatters';

// The overlay union — one branch per entity, `record` typed the way the data
// flows: Enriched* where enrichment exists, the raw record type otherwise.
// The host resolves enrichment itself; pages pass raw records everywhere.
export type OverlayItem =
  | { type: 'beraterInnen'; record: EnrichedBeraterInnen }
  | { type: 'ansprechpartner'; record: EnrichedAnsprechpartner }
  | { type: 'kunden'; record: EnrichedKunden }
  | { type: 'leistungskatalog'; record: EnrichedLeistungskatalog }
  | { type: 'projekte'; record: EnrichedProjekte }
  | { type: 'angebote'; record: EnrichedAngebote }
  | { type: 'zeiterfassung'; record: EnrichedZeiterfassung }
  | { type: 'rechnungen'; record: EnrichedRechnungen };

/** The useDashboardData() return — pass it in, never re-fetch inside. */
export type EntityCrudData = ReturnType<typeof useDashboardData>;

export interface EntityCrudOptions {
  /** Per-type overlay footer — the record's next workflow step. */
  /** The action may return a sentence — the reason the step was NOT taken; the overlay shows it under the button. */
  footer?: (top: OverlayItem) => ReactNode | { label: ReactNode; onClick: () => void | string | Promise<void | string> } | undefined;
  placement?: 'side' | 'center';
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export interface EntityCrudApi<TRecord, TDefaults> {
  /** Open the create dialog, optionally prefilled (shape-tolerant defaults). */
  openCreate: (defaults?: TDefaults) => void;
  /** Open the edit dialog for a record (recordId + defaults are wired). */
  openEdit: (record: TRecord) => void;
  /** Open the record overlay (raw record is fine — enrichment resolved inside). */
  openDetail: (record: TRecord) => void;
  /** May the signed-in user create/change records of this list? (the
   *  platform's rights — show a „+ Neu“ only when true; openCreate/openEdit
   *  refuse with a notice otherwise). */
  canWrite: boolean;
}

export interface EntityCrud {
  /** The overlay stack for drills: push / pop / replace / close. */
  overlay: RecordOverlayStack<OverlayItem>;
  /** Render ONCE at the end of the page JSX — all dialogs + the overlay host. */
  surfaces: ReactNode;
  beraterInnen: EntityCrudApi<BeraterInnen, BeraterInnenDialogDefaults>;
  ansprechpartner: EntityCrudApi<Ansprechpartner, AnsprechpartnerDialogDefaults>;
  kunden: EntityCrudApi<Kunden, KundenDialogDefaults>;
  leistungskatalog: EntityCrudApi<Leistungskatalog, LeistungskatalogDialogDefaults>;
  projekte: EntityCrudApi<Projekte, ProjekteDialogDefaults>;
  angebote: EntityCrudApi<Angebote, AngeboteDialogDefaults>;
  zeiterfassung: EntityCrudApi<Zeiterfassung, ZeiterfassungDialogDefaults>;
  rechnungen: EntityCrudApi<Rechnungen, RechnungenDialogDefaults>;
  /** The display-ready array per entity: Enriched* where an enrich function
   *  exists, the raw array otherwise. One key per entity so no page has to
   *  know which is which. Reuse these; never re-enrich in the page. */
  enriched: { beraterInnen: EnrichedBeraterInnen[]; ansprechpartner: EnrichedAnsprechpartner[]; kunden: EnrichedKunden[]; leistungskatalog: EnrichedLeistungskatalog[]; projekte: EnrichedProjekte[]; angebote: EnrichedAngebote[]; zeiterfassung: EnrichedZeiterfassung[]; rechnungen: EnrichedRechnungen[] };
}

export function useEntityCrud(data: EntityCrudData, options?: EntityCrudOptions): EntityCrud {
  const overlay = useRecordOverlayStack<OverlayItem>();
  // the platform's rights of the signed-in user (lib/permissions.ts) — unknown = allowed
  const perms = usePermissions();
  const refuse = () => { toast.error(t('perm_denied_title'), { description: t('perm_denied_desc') }); };
  const [beraterInnenDialog, setBeraterInnenDialog] = useState<{ defaults?: BeraterInnenDialogDefaults; editing?: BeraterInnen } | null>(null);
  const [ansprechpartnerDialog, setAnsprechpartnerDialog] = useState<{ defaults?: AnsprechpartnerDialogDefaults; editing?: Ansprechpartner } | null>(null);
  const [kundenDialog, setKundenDialog] = useState<{ defaults?: KundenDialogDefaults; editing?: Kunden } | null>(null);
  const [leistungskatalogDialog, setLeistungskatalogDialog] = useState<{ defaults?: LeistungskatalogDialogDefaults; editing?: Leistungskatalog } | null>(null);
  const [projekteDialog, setProjekteDialog] = useState<{ defaults?: ProjekteDialogDefaults; editing?: Projekte } | null>(null);
  const [angeboteDialog, setAngeboteDialog] = useState<{ defaults?: AngeboteDialogDefaults; editing?: Angebote } | null>(null);
  const [zeiterfassungDialog, setZeiterfassungDialog] = useState<{ defaults?: ZeiterfassungDialogDefaults; editing?: Zeiterfassung } | null>(null);
  const [rechnungenDialog, setRechnungenDialog] = useState<{ defaults?: RechnungenDialogDefaults; editing?: Rechnungen } | null>(null);
  // „Vorhandene wählen" für den Listenfeld-Rückbezug leistungskatalog.berater_innen → berater/innen: hält die Hub-record_id.
  const [pickBeraterInnenLeistungskatalogBeraterInnen, setPickBeraterInnenLeistungskatalogBeraterInnen] = useState<string | null>(null);
  // „Vorhandene wählen" für den Listenfeld-Rückbezug rechnungen.berater → berater/innen: hält die Hub-record_id.
  const [pickBeraterInnenRechnungenBerater, setPickBeraterInnenRechnungenBerater] = useState<string | null>(null);
  // „Vorhandene wählen" für den Listenfeld-Rückbezug berater/innen.leistungen → leistungskatalog: hält die Hub-record_id.
  const [pickLeistungskatalogBeraterInnenLeistungen, setPickLeistungskatalogBeraterInnenLeistungen] = useState<string | null>(null);
  // „Vorhandene wählen" für den Listenfeld-Rückbezug berater/innen.projekte → projekte: hält die Hub-record_id.
  const [pickProjekteBeraterInnenProjekte, setPickProjekteBeraterInnenProjekte] = useState<string | null>(null);
  // „Vorhandene wählen" für den Listenfeld-Rückbezug kunden.laufende_projekte → projekte: hält die Hub-record_id.
  const [pickProjekteKundenLaufendeProjekte, setPickProjekteKundenLaufendeProjekte] = useState<string | null>(null);
  const enrichedBeraterInnen = useMemo(() => enrichBeraterInnen(data.beraterInnen, { leistungskatalogMap: data.leistungskatalogMap, projekteMap: data.projekteMap }), [data.beraterInnen, data.leistungskatalogMap, data.projekteMap]);
  const enrichedAnsprechpartner = useMemo(() => enrichAnsprechpartner(data.ansprechpartner, { kundenMap: data.kundenMap }), [data.ansprechpartner, data.kundenMap]);
  const enrichedKunden = useMemo(() => enrichKunden(data.kunden, { projekteMap: data.projekteMap }), [data.kunden, data.projekteMap]);
  const enrichedLeistungskatalog = useMemo(() => enrichLeistungskatalog(data.leistungskatalog, { beraterInnenMap: data.beraterInnenMap }), [data.leistungskatalog, data.beraterInnenMap]);
  const enrichedProjekte = useMemo(() => enrichProjekte(data.projekte, { ansprechpartnerMap: data.ansprechpartnerMap, kundenMap: data.kundenMap, beraterInnenMap: data.beraterInnenMap }), [data.projekte, data.ansprechpartnerMap, data.kundenMap, data.beraterInnenMap]);
  const enrichedAngebote = useMemo(() => enrichAngebote(data.angebote, { projekteMap: data.projekteMap, kundenMap: data.kundenMap, beraterInnenMap: data.beraterInnenMap }), [data.angebote, data.projekteMap, data.kundenMap, data.beraterInnenMap]);
  const enrichedZeiterfassung = useMemo(() => enrichZeiterfassung(data.zeiterfassung, { beraterInnenMap: data.beraterInnenMap, projekteMap: data.projekteMap, leistungskatalogMap: data.leistungskatalogMap }), [data.zeiterfassung, data.beraterInnenMap, data.projekteMap, data.leistungskatalogMap]);
  const enrichedRechnungen = useMemo(() => enrichRechnungen(data.rechnungen, { kundenMap: data.kundenMap, projekteMap: data.projekteMap, beraterInnenMap: data.beraterInnenMap }), [data.rechnungen, data.kundenMap, data.projekteMap, data.beraterInnenMap]);

  function detailBeraterInnen(record: BeraterInnen, push = false) {
    const rec = enrichedBeraterInnen.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'beraterInnen', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitBeraterInnen(fields: BeraterInnen['fields']) {
    const editing = beraterInnenDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setBeraterInnen(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateBeraterInnenEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('berater/innen')} — ${t('crud_updated')}`, async () => {
        data.setBeraterInnen(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateBeraterInnenEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('berater/innen', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createBeraterInnenEntry(fields);
      undoToast(`${appLabel('berater/innen')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('berater/innen', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  // Link an EXISTING Leistungskatalog to the BeraterInnen hub: append the hub URL to the
  // source's list field. Optimistic setter first, PATCH, undoToast counter-write.
  async function linkBeraterInnenLeistungskatalogBeraterInnen(sourceId: string) {
    const hub = pickBeraterInnenLeistungskatalogBeraterInnen;
    const src = data.leistungskatalog.find(r => r.record_id === sourceId);
    if (!hub || !src) return;
    const ids = extractRecordIds(src.fields.berater_innen);
    if (ids.includes(hub)) return;
    const next = [...ids, hub].map(id => createRecordUrl(APP_IDS.BERATERINNEN, id));
    data.setLeistungskatalog(list => list.map(r => (r.record_id === sourceId ? { ...r, fields: { ...r.fields, berater_innen: next } } : r)));
    try {
      await LivingAppsService.updateLeistungskatalogEntry(sourceId, { berater_innen: next });
    } catch (err) {
      data.fetchAll();
      throw err;
    }
    undoToast(`${appLabel('leistungskatalog')} — ${t('pick_linked')}`, async () => {
      data.setLeistungskatalog(list => list.map(r => (r.record_id === sourceId ? src : r)));
      try { await LivingAppsService.updateLeistungskatalogEntry(sourceId, { berater_innen: src.fields.berater_innen }); } catch { data.fetchAll(); }
    });
  }

  // Link an EXISTING Rechnungen to the BeraterInnen hub: append the hub URL to the
  // source's list field. Optimistic setter first, PATCH, undoToast counter-write.
  async function linkBeraterInnenRechnungenBerater(sourceId: string) {
    const hub = pickBeraterInnenRechnungenBerater;
    const src = data.rechnungen.find(r => r.record_id === sourceId);
    if (!hub || !src) return;
    const ids = extractRecordIds(src.fields.berater);
    if (ids.includes(hub)) return;
    const next = [...ids, hub].map(id => createRecordUrl(APP_IDS.BERATERINNEN, id));
    data.setRechnungen(list => list.map(r => (r.record_id === sourceId ? { ...r, fields: { ...r.fields, berater: next } } : r)));
    try {
      await LivingAppsService.updateRechnungenEntry(sourceId, { berater: next });
    } catch (err) {
      data.fetchAll();
      throw err;
    }
    undoToast(`${appLabel('rechnungen')} — ${t('pick_linked')}`, async () => {
      data.setRechnungen(list => list.map(r => (r.record_id === sourceId ? src : r)));
      try { await LivingAppsService.updateRechnungenEntry(sourceId, { berater: src.fields.berater }); } catch { data.fetchAll(); }
    });
  }

  function detailAnsprechpartner(record: Ansprechpartner, push = false) {
    const rec = enrichedAnsprechpartner.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'ansprechpartner', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitAnsprechpartner(fields: Ansprechpartner['fields']) {
    const editing = ansprechpartnerDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setAnsprechpartner(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateAnsprechpartnerEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('ansprechpartner')} — ${t('crud_updated')}`, async () => {
        data.setAnsprechpartner(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateAnsprechpartnerEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('ansprechpartner', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createAnsprechpartnerEntry(fields);
      undoToast(`${appLabel('ansprechpartner')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('ansprechpartner', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailKunden(record: Kunden, push = false) {
    const rec = enrichedKunden.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'kunden', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitKunden(fields: Kunden['fields']) {
    const editing = kundenDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setKunden(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateKundenEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('kunden')} — ${t('crud_updated')}`, async () => {
        data.setKunden(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateKundenEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('kunden', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createKundenEntry(fields);
      undoToast(`${appLabel('kunden')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('kunden', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailLeistungskatalog(record: Leistungskatalog, push = false) {
    const rec = enrichedLeistungskatalog.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'leistungskatalog', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitLeistungskatalog(fields: Leistungskatalog['fields']) {
    const editing = leistungskatalogDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setLeistungskatalog(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateLeistungskatalogEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('leistungskatalog')} — ${t('crud_updated')}`, async () => {
        data.setLeistungskatalog(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateLeistungskatalogEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('leistungskatalog', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createLeistungskatalogEntry(fields);
      undoToast(`${appLabel('leistungskatalog')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('leistungskatalog', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  // Link an EXISTING BeraterInnen to the Leistungskatalog hub: append the hub URL to the
  // source's list field. Optimistic setter first, PATCH, undoToast counter-write.
  async function linkLeistungskatalogBeraterInnenLeistungen(sourceId: string) {
    const hub = pickLeistungskatalogBeraterInnenLeistungen;
    const src = data.beraterInnen.find(r => r.record_id === sourceId);
    if (!hub || !src) return;
    const ids = extractRecordIds(src.fields.leistungen);
    if (ids.includes(hub)) return;
    const next = [...ids, hub].map(id => createRecordUrl(APP_IDS.LEISTUNGSKATALOG, id));
    data.setBeraterInnen(list => list.map(r => (r.record_id === sourceId ? { ...r, fields: { ...r.fields, leistungen: next } } : r)));
    try {
      await LivingAppsService.updateBeraterInnenEntry(sourceId, { leistungen: next });
    } catch (err) {
      data.fetchAll();
      throw err;
    }
    undoToast(`${appLabel('berater/innen')} — ${t('pick_linked')}`, async () => {
      data.setBeraterInnen(list => list.map(r => (r.record_id === sourceId ? src : r)));
      try { await LivingAppsService.updateBeraterInnenEntry(sourceId, { leistungen: src.fields.leistungen }); } catch { data.fetchAll(); }
    });
  }

  function detailProjekte(record: Projekte, push = false) {
    const rec = enrichedProjekte.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'projekte', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitProjekte(fields: Projekte['fields']) {
    const editing = projekteDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setProjekte(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateProjekteEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('projekte')} — ${t('crud_updated')}`, async () => {
        data.setProjekte(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateProjekteEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('projekte', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createProjekteEntry(fields);
      undoToast(`${appLabel('projekte')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('projekte', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  // Link an EXISTING BeraterInnen to the Projekte hub: append the hub URL to the
  // source's list field. Optimistic setter first, PATCH, undoToast counter-write.
  async function linkProjekteBeraterInnenProjekte(sourceId: string) {
    const hub = pickProjekteBeraterInnenProjekte;
    const src = data.beraterInnen.find(r => r.record_id === sourceId);
    if (!hub || !src) return;
    const ids = extractRecordIds(src.fields.projekte);
    if (ids.includes(hub)) return;
    const next = [...ids, hub].map(id => createRecordUrl(APP_IDS.PROJEKTE, id));
    data.setBeraterInnen(list => list.map(r => (r.record_id === sourceId ? { ...r, fields: { ...r.fields, projekte: next } } : r)));
    try {
      await LivingAppsService.updateBeraterInnenEntry(sourceId, { projekte: next });
    } catch (err) {
      data.fetchAll();
      throw err;
    }
    undoToast(`${appLabel('berater/innen')} — ${t('pick_linked')}`, async () => {
      data.setBeraterInnen(list => list.map(r => (r.record_id === sourceId ? src : r)));
      try { await LivingAppsService.updateBeraterInnenEntry(sourceId, { projekte: src.fields.projekte }); } catch { data.fetchAll(); }
    });
  }

  // Link an EXISTING Kunden to the Projekte hub: append the hub URL to the
  // source's list field. Optimistic setter first, PATCH, undoToast counter-write.
  async function linkProjekteKundenLaufendeProjekte(sourceId: string) {
    const hub = pickProjekteKundenLaufendeProjekte;
    const src = data.kunden.find(r => r.record_id === sourceId);
    if (!hub || !src) return;
    const ids = extractRecordIds(src.fields.laufende_projekte);
    if (ids.includes(hub)) return;
    const next = [...ids, hub].map(id => createRecordUrl(APP_IDS.PROJEKTE, id));
    data.setKunden(list => list.map(r => (r.record_id === sourceId ? { ...r, fields: { ...r.fields, laufende_projekte: next } } : r)));
    try {
      await LivingAppsService.updateKundenEntry(sourceId, { laufende_projekte: next });
    } catch (err) {
      data.fetchAll();
      throw err;
    }
    undoToast(`${appLabel('kunden')} — ${t('pick_linked')}`, async () => {
      data.setKunden(list => list.map(r => (r.record_id === sourceId ? src : r)));
      try { await LivingAppsService.updateKundenEntry(sourceId, { laufende_projekte: src.fields.laufende_projekte }); } catch { data.fetchAll(); }
    });
  }

  function detailAngebote(record: Angebote, push = false) {
    const rec = enrichedAngebote.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'angebote', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitAngebote(fields: Angebote['fields']) {
    const editing = angeboteDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setAngebote(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateAngeboteEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('angebote')} — ${t('crud_updated')}`, async () => {
        data.setAngebote(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateAngeboteEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('angebote', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createAngeboteEntry(fields);
      undoToast(`${appLabel('angebote')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('angebote', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailZeiterfassung(record: Zeiterfassung, push = false) {
    const rec = enrichedZeiterfassung.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'zeiterfassung', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitZeiterfassung(fields: Zeiterfassung['fields']) {
    const editing = zeiterfassungDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setZeiterfassung(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateZeiterfassungEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('zeiterfassung')} — ${t('crud_updated')}`, async () => {
        data.setZeiterfassung(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateZeiterfassungEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('zeiterfassung', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createZeiterfassungEntry(fields);
      undoToast(`${appLabel('zeiterfassung')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('zeiterfassung', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  function detailRechnungen(record: Rechnungen, push = false) {
    const rec = enrichedRechnungen.find(r => r.record_id === record.record_id);
    if (!rec) return;
    const item: OverlayItem = { type: 'rechnungen', record: rec };
    if (push) overlay.push(item); else overlay.replace(item);
  }

  async function submitRechnungen(fields: Rechnungen['fields']) {
    const editing = rechnungenDialog?.editing;
    if (editing) {
      const prev = editing;
      data.setRechnungen(list => list.map(r => (r.record_id === editing.record_id ? { ...r, fields } : r)));
      try {
        await LivingAppsService.updateRechnungenEntry(editing.record_id, fields);
      } catch (err) {
        data.fetchAll();
        throw err;
      }
      undoToast(`${appLabel('rechnungen')} — ${t('crud_updated')}`, async () => {
        data.setRechnungen(list => list.map(r => (r.record_id === prev.record_id ? prev : r)));
        try { await LivingAppsService.updateRechnungenEntry(prev.record_id, prev.fields); } catch { data.fetchAll(); }
      });
      void syncDoorsAfterWrite('rechnungen', editing.record_id, fields as Record<string, unknown>);
    } else {
      const made = await LivingAppsService.createRechnungenEntry(fields);
      undoToast(`${appLabel('rechnungen')} — ${t('crud_created')}`);
      // EF-51: a new parent record gets its pair of doors right away (the record's own link)
      const madeId = (made as { id?: string; record_id?: string } | undefined)?.id ?? (made as { record_id?: string } | undefined)?.record_id;
      if (madeId) void syncDoorsAfterWrite('rechnungen', madeId, fields as Record<string, unknown>).then(r => { if (!r.ok) toast.error(r.message ? `${t('door_failed')}: ${r.message}` : t('door_failed_later')); });
      data.fetchAll();
    }
  }

  const surfaces = (
    <>
      <BeraterInnenDialog
        open={beraterInnenDialog !== null}
        onClose={() => setBeraterInnenDialog(null)}
        onSubmit={submitBeraterInnen}
        defaultValues={beraterInnenDialog?.defaults}
        recordId={beraterInnenDialog?.editing?.record_id}
        leistungskatalogList={data.leistungskatalog}
        projekteList={data.projekte}
        enablePhotoScan={AI_PHOTO_SCAN['BeraterInnen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['BeraterInnen']}
      />
      <AnsprechpartnerDialog
        open={ansprechpartnerDialog !== null}
        onClose={() => setAnsprechpartnerDialog(null)}
        onSubmit={submitAnsprechpartner}
        defaultValues={ansprechpartnerDialog?.defaults}
        recordId={ansprechpartnerDialog?.editing?.record_id}
        kundenList={data.kunden}
        enablePhotoScan={AI_PHOTO_SCAN['Ansprechpartner']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Ansprechpartner']}
      />
      <KundenDialog
        open={kundenDialog !== null}
        onClose={() => setKundenDialog(null)}
        onSubmit={submitKunden}
        defaultValues={kundenDialog?.defaults}
        recordId={kundenDialog?.editing?.record_id}
        projekteList={data.projekte}
        enablePhotoScan={AI_PHOTO_SCAN['Kunden']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Kunden']}
      />
      <LeistungskatalogDialog
        open={leistungskatalogDialog !== null}
        onClose={() => setLeistungskatalogDialog(null)}
        onSubmit={submitLeistungskatalog}
        defaultValues={leistungskatalogDialog?.defaults}
        recordId={leistungskatalogDialog?.editing?.record_id}
        beraterInnenList={data.beraterInnen}
        enablePhotoScan={AI_PHOTO_SCAN['Leistungskatalog']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Leistungskatalog']}
      />
      <ProjekteDialog
        open={projekteDialog !== null}
        onClose={() => setProjekteDialog(null)}
        onSubmit={submitProjekte}
        defaultValues={projekteDialog?.defaults}
        recordId={projekteDialog?.editing?.record_id}
        ansprechpartnerList={data.ansprechpartner}
        kundenList={data.kunden}
        beraterInnenList={data.beraterInnen}
        enablePhotoScan={AI_PHOTO_SCAN['Projekte']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Projekte']}
      />
      <AngeboteDialog
        open={angeboteDialog !== null}
        onClose={() => setAngeboteDialog(null)}
        onSubmit={submitAngebote}
        defaultValues={angeboteDialog?.defaults}
        recordId={angeboteDialog?.editing?.record_id}
        projekteList={data.projekte}
        kundenList={data.kunden}
        beraterInnenList={data.beraterInnen}
        enablePhotoScan={AI_PHOTO_SCAN['Angebote']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Angebote']}
      />
      <ZeiterfassungDialog
        open={zeiterfassungDialog !== null}
        onClose={() => setZeiterfassungDialog(null)}
        onSubmit={submitZeiterfassung}
        defaultValues={zeiterfassungDialog?.defaults}
        recordId={zeiterfassungDialog?.editing?.record_id}
        beraterInnenList={data.beraterInnen}
        projekteList={data.projekte}
        leistungskatalogList={data.leistungskatalog}
        enablePhotoScan={AI_PHOTO_SCAN['Zeiterfassung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Zeiterfassung']}
      />
      <RechnungenDialog
        open={rechnungenDialog !== null}
        onClose={() => setRechnungenDialog(null)}
        onSubmit={submitRechnungen}
        defaultValues={rechnungenDialog?.defaults}
        recordId={rechnungenDialog?.editing?.record_id}
        kundenList={data.kunden}
        projekteList={data.projekte}
        beraterInnenList={data.beraterInnen}
        enablePhotoScan={AI_PHOTO_SCAN['Rechnungen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Rechnungen']}
      />
      <PickExistingDialog
        open={pickBeraterInnenLeistungskatalogBeraterInnen !== null}
        onClose={() => setPickBeraterInnenLeistungskatalogBeraterInnen(null)}
        title={t('pick_title', { title: appLabel('leistungskatalog') })}
        items={data.leistungskatalog
          .filter(r => !extractRecordIds(r.fields.berater_innen).includes(pickBeraterInnenLeistungskatalogBeraterInnen ?? ''))
          .map(r => ({ id: r.record_id, label: String(displayNameOf('leistungskatalog', r.fields as Record<string, unknown>) || appLabel('leistungskatalog')) }))}
        onPick={linkBeraterInnenLeistungskatalogBeraterInnen}
      />
      <PickExistingDialog
        open={pickBeraterInnenRechnungenBerater !== null}
        onClose={() => setPickBeraterInnenRechnungenBerater(null)}
        title={t('pick_title', { title: appLabel('rechnungen') })}
        items={data.rechnungen
          .filter(r => !extractRecordIds(r.fields.berater).includes(pickBeraterInnenRechnungenBerater ?? ''))
          .map(r => ({ id: r.record_id, label: String(displayNameOf('rechnungen', r.fields as Record<string, unknown>) || appLabel('rechnungen')), hint: displayPart(r.fields.rechnungsdatum) ? String(displayPart(r.fields.rechnungsdatum)) : undefined }))}
        onPick={linkBeraterInnenRechnungenBerater}
      />
      <PickExistingDialog
        open={pickLeistungskatalogBeraterInnenLeistungen !== null}
        onClose={() => setPickLeistungskatalogBeraterInnenLeistungen(null)}
        title={t('pick_title', { title: appLabel('berater/innen') })}
        items={data.beraterInnen
          .filter(r => !extractRecordIds(r.fields.leistungen).includes(pickLeistungskatalogBeraterInnenLeistungen ?? ''))
          .map(r => ({ id: r.record_id, label: String(displayNameOf('berater/innen', r.fields as Record<string, unknown>) || appLabel('berater/innen')), hint: displayPart(r.fields.einstiegsdatum) ? String(displayPart(r.fields.einstiegsdatum)) : undefined }))}
        onPick={linkLeistungskatalogBeraterInnenLeistungen}
      />
      <PickExistingDialog
        open={pickProjekteBeraterInnenProjekte !== null}
        onClose={() => setPickProjekteBeraterInnenProjekte(null)}
        title={t('pick_title', { title: appLabel('berater/innen') })}
        items={data.beraterInnen
          .filter(r => !extractRecordIds(r.fields.projekte).includes(pickProjekteBeraterInnenProjekte ?? ''))
          .map(r => ({ id: r.record_id, label: String(displayNameOf('berater/innen', r.fields as Record<string, unknown>) || appLabel('berater/innen')), hint: displayPart(r.fields.einstiegsdatum) ? String(displayPart(r.fields.einstiegsdatum)) : undefined }))}
        onPick={linkProjekteBeraterInnenProjekte}
      />
      <PickExistingDialog
        open={pickProjekteKundenLaufendeProjekte !== null}
        onClose={() => setPickProjekteKundenLaufendeProjekte(null)}
        title={t('pick_title', { title: appLabel('kunden') })}
        items={data.kunden
          .filter(r => !extractRecordIds(r.fields.laufende_projekte).includes(pickProjekteKundenLaufendeProjekte ?? ''))
          .map(r => ({ id: r.record_id, label: String(displayNameOf('kunden', r.fields as Record<string, unknown>) || appLabel('kunden')), hint: displayPart(r.fields.anlagedatum) ? String(displayPart(r.fields.anlagedatum)) : undefined }))}
        onPick={linkProjekteKundenLaufendeProjekte}
      />
      <RecordOverlayHost
        overlay={overlay}
        placement={options?.placement}
        size={options?.size}
        footer={options?.footer}
        render={(top) => {
          if (top.type === 'beraterInnen') {
            return (
              <>
                <RecordHeader title={displayNameOf('berater/innen', top.record.fields as Record<string, unknown>) || appLabel('berater/innen')} subtitle={top.record.fields.einstiegsdatum ? formatDate(top.record.fields.einstiegsdatum) : undefined} />
                <BeraterInnenDetails
                  record={top.record}
                  leistungskatalogList={data.leistungskatalog}
                  projekteList={data.projekte}
                  leistungskatalogBeraterInnenList={data.leistungskatalog}
                  onOpenLeistungskatalogBeraterInnen={(r) => detailLeistungskatalog(r, true)}
                  onAddLeistungskatalogBeraterInnen={perms.canWrite('leistungskatalog') ? () => setLeistungskatalogDialog({ defaults: { berater_innen: [createRecordUrl(APP_IDS.BERATERINNEN, top.record.record_id)] } }) : undefined}
                  onPickLeistungskatalogBeraterInnen={perms.canWrite('leistungskatalog') ? () => setPickBeraterInnenLeistungskatalogBeraterInnen(top.record.record_id) : undefined}
                  projekteProjektleitungList={data.projekte}
                  onOpenProjekteProjektleitung={(r) => detailProjekte(r, true)}
                  onAddProjekteProjektleitung={perms.canWrite('projekte') ? () => setProjekteDialog({ defaults: { projektleitung: createRecordUrl(APP_IDS.BERATERINNEN, top.record.record_id) } }) : undefined}
                  angeboteList={data.angebote}
                  onOpenAngebote={(r) => detailAngebote(r, true)}
                  onAddAngebote={perms.canWrite('angebote') ? () => setAngeboteDialog({ defaults: { freigabe_zustaendig: createRecordUrl(APP_IDS.BERATERINNEN, top.record.record_id) } }) : undefined}
                  zeiterfassungList={data.zeiterfassung}
                  onOpenZeiterfassung={(r) => detailZeiterfassung(r, true)}
                  onAddZeiterfassung={perms.canWrite('zeiterfassung') ? () => setZeiterfassungDialog({ defaults: { berater: createRecordUrl(APP_IDS.BERATERINNEN, top.record.record_id) } }) : undefined}
                  rechnungenBeraterList={data.rechnungen}
                  onOpenRechnungenBerater={(r) => detailRechnungen(r, true)}
                  onAddRechnungenBerater={perms.canWrite('rechnungen') ? () => setRechnungenDialog({ defaults: { berater: [createRecordUrl(APP_IDS.BERATERINNEN, top.record.record_id)] } }) : undefined}
                  onPickRechnungenBerater={perms.canWrite('rechnungen') ? () => setPickBeraterInnenRechnungenBerater(top.record.record_id) : undefined}
                  rechnungenFreigabeZustaendigList={data.rechnungen}
                  onOpenRechnungenFreigabeZustaendig={(r) => detailRechnungen(r, true)}
                  onAddRechnungenFreigabeZustaendig={perms.canWrite('rechnungen') ? () => setRechnungenDialog({ defaults: { freigabe_zustaendig: createRecordUrl(APP_IDS.BERATERINNEN, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'ansprechpartner') {
            return (
              <>
                <RecordHeader title={displayNameOf('ansprechpartner', top.record.fields as Record<string, unknown>) || appLabel('ansprechpartner')} subtitle={undefined} />
                <AnsprechpartnerDetails
                  record={top.record}
                  kundenList={data.kunden}
                  onOpenKunden={(r) => detailKunden(r, true)}
                  projekteList={data.projekte}
                  onOpenProjekte={(r) => detailProjekte(r, true)}
                  onAddProjekte={perms.canWrite('projekte') ? () => setProjekteDialog({ defaults: { ansprechpartner_kunde: createRecordUrl(APP_IDS.ANSPRECHPARTNER, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'kunden') {
            return (
              <>
                <RecordHeader title={displayNameOf('kunden', top.record.fields as Record<string, unknown>) || appLabel('kunden')} subtitle={top.record.fields.anlagedatum ? formatDate(top.record.fields.anlagedatum) : undefined} />
                <KundenDetails
                  record={top.record}
                  projekteList={data.projekte}
                  ansprechpartnerList={data.ansprechpartner}
                  onOpenAnsprechpartner={(r) => detailAnsprechpartner(r, true)}
                  onAddAnsprechpartner={perms.canWrite('ansprechpartner') ? () => setAnsprechpartnerDialog({ defaults: { kunde: createRecordUrl(APP_IDS.KUNDEN, top.record.record_id) } }) : undefined}
                  projekteKundeList={data.projekte}
                  onOpenProjekteKunde={(r) => detailProjekte(r, true)}
                  onAddProjekteKunde={perms.canWrite('projekte') ? () => setProjekteDialog({ defaults: { kunde: createRecordUrl(APP_IDS.KUNDEN, top.record.record_id) } }) : undefined}
                  angeboteList={data.angebote}
                  onOpenAngebote={(r) => detailAngebote(r, true)}
                  onAddAngebote={perms.canWrite('angebote') ? () => setAngeboteDialog({ defaults: { kunde: createRecordUrl(APP_IDS.KUNDEN, top.record.record_id) } }) : undefined}
                  rechnungenList={data.rechnungen}
                  onOpenRechnungen={(r) => detailRechnungen(r, true)}
                  onAddRechnungen={perms.canWrite('rechnungen') ? () => setRechnungenDialog({ defaults: { kunde: createRecordUrl(APP_IDS.KUNDEN, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'leistungskatalog') {
            return (
              <>
                <RecordHeader title={displayNameOf('leistungskatalog', top.record.fields as Record<string, unknown>) || appLabel('leistungskatalog')} subtitle={undefined} />
                <LeistungskatalogDetails
                  record={top.record}
                  beraterInnenList={data.beraterInnen}
                  beraterInnenLeistungenList={data.beraterInnen}
                  onOpenBeraterInnenLeistungen={(r) => detailBeraterInnen(r, true)}
                  onAddBeraterInnenLeistungen={perms.canWrite('berater/innen') ? () => setBeraterInnenDialog({ defaults: { leistungen: [createRecordUrl(APP_IDS.LEISTUNGSKATALOG, top.record.record_id)] } }) : undefined}
                  onPickBeraterInnenLeistungen={perms.canWrite('berater/innen') ? () => setPickLeistungskatalogBeraterInnenLeistungen(top.record.record_id) : undefined}
                  zeiterfassungList={data.zeiterfassung}
                  onOpenZeiterfassung={(r) => detailZeiterfassung(r, true)}
                  onAddZeiterfassung={perms.canWrite('zeiterfassung') ? () => setZeiterfassungDialog({ defaults: { leistung: createRecordUrl(APP_IDS.LEISTUNGSKATALOG, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'projekte') {
            return (
              <>
                <RecordHeader title={displayNameOf('projekte', top.record.fields as Record<string, unknown>) || appLabel('projekte')} subtitle={top.record.fields.projektende ? formatDate(top.record.fields.projektende) : undefined} />
                <ProjekteDetails
                  record={top.record}
                  ansprechpartnerList={data.ansprechpartner}
                  onOpenAnsprechpartner={(r) => detailAnsprechpartner(r, true)}
                  kundenList={data.kunden}
                  onOpenKunden={(r) => detailKunden(r, true)}
                  beraterInnenList={data.beraterInnen}
                  onOpenBeraterInnen={(r) => detailBeraterInnen(r, true)}
                  beraterInnenProjekteList={data.beraterInnen}
                  onOpenBeraterInnenProjekte={(r) => detailBeraterInnen(r, true)}
                  onAddBeraterInnenProjekte={perms.canWrite('berater/innen') ? () => setBeraterInnenDialog({ defaults: { projekte: [createRecordUrl(APP_IDS.PROJEKTE, top.record.record_id)] } }) : undefined}
                  onPickBeraterInnenProjekte={perms.canWrite('berater/innen') ? () => setPickProjekteBeraterInnenProjekte(top.record.record_id) : undefined}
                  kundenLaufendeProjekteList={data.kunden}
                  onOpenKundenLaufendeProjekte={(r) => detailKunden(r, true)}
                  onAddKundenLaufendeProjekte={perms.canWrite('kunden') ? () => setKundenDialog({ defaults: { laufende_projekte: [createRecordUrl(APP_IDS.PROJEKTE, top.record.record_id)] } }) : undefined}
                  onPickKundenLaufendeProjekte={perms.canWrite('kunden') ? () => setPickProjekteKundenLaufendeProjekte(top.record.record_id) : undefined}
                  angeboteList={data.angebote}
                  onOpenAngebote={(r) => detailAngebote(r, true)}
                  onAddAngebote={perms.canWrite('angebote') ? () => setAngeboteDialog({ defaults: { projekt: createRecordUrl(APP_IDS.PROJEKTE, top.record.record_id) } }) : undefined}
                  zeiterfassungList={data.zeiterfassung}
                  onOpenZeiterfassung={(r) => detailZeiterfassung(r, true)}
                  onAddZeiterfassung={perms.canWrite('zeiterfassung') ? () => setZeiterfassungDialog({ defaults: { projekt: createRecordUrl(APP_IDS.PROJEKTE, top.record.record_id) } }) : undefined}
                  rechnungenList={data.rechnungen}
                  onOpenRechnungen={(r) => detailRechnungen(r, true)}
                  onAddRechnungen={perms.canWrite('rechnungen') ? () => setRechnungenDialog({ defaults: { projekt: createRecordUrl(APP_IDS.PROJEKTE, top.record.record_id) } }) : undefined}
                />
              </>
            );
          }
          if (top.type === 'angebote') {
            return (
              <>
                <RecordHeader title={displayNameOf('angebote', top.record.fields as Record<string, unknown>) || appLabel('angebote')} subtitle={top.record.fields.angebotsdatum ? formatDate(top.record.fields.angebotsdatum) : undefined} />
                <AngeboteDetails
                  record={top.record}
                  projekteList={data.projekte}
                  onOpenProjekte={(r) => detailProjekte(r, true)}
                  kundenList={data.kunden}
                  onOpenKunden={(r) => detailKunden(r, true)}
                  beraterInnenList={data.beraterInnen}
                  onOpenBeraterInnen={(r) => detailBeraterInnen(r, true)}
                />
              </>
            );
          }
          if (top.type === 'zeiterfassung') {
            return (
              <>
                <RecordHeader title={displayNameOf('zeiterfassung', top.record.fields as Record<string, unknown>) || appLabel('zeiterfassung')} subtitle={top.record.fields.datum ? formatDate(top.record.fields.datum) : undefined} />
                <ZeiterfassungDetails
                  record={top.record}
                  beraterInnenList={data.beraterInnen}
                  onOpenBeraterInnen={(r) => detailBeraterInnen(r, true)}
                  projekteList={data.projekte}
                  onOpenProjekte={(r) => detailProjekte(r, true)}
                  leistungskatalogList={data.leistungskatalog}
                  onOpenLeistungskatalog={(r) => detailLeistungskatalog(r, true)}
                />
              </>
            );
          }
          if (top.type === 'rechnungen') {
            return (
              <>
                <RecordHeader title={displayNameOf('rechnungen', top.record.fields as Record<string, unknown>) || appLabel('rechnungen')} subtitle={top.record.fields.rechnungsdatum ? formatDate(top.record.fields.rechnungsdatum) : undefined} />
                <RechnungenDetails
                  record={top.record}
                  kundenList={data.kunden}
                  onOpenKunden={(r) => detailKunden(r, true)}
                  projekteList={data.projekte}
                  onOpenProjekte={(r) => detailProjekte(r, true)}
                  beraterInnenList={data.beraterInnen}
                  onOpenBeraterInnen={(r) => detailBeraterInnen(r, true)}
                />
              </>
            );
          }
          return null;
        }}
        canEdit={(top) => {
          if (top.type === 'beraterInnen') return perms.canWrite('berater/innen');
          if (top.type === 'ansprechpartner') return perms.canWrite('ansprechpartner');
          if (top.type === 'kunden') return perms.canWrite('kunden');
          if (top.type === 'leistungskatalog') return perms.canWrite('leistungskatalog');
          if (top.type === 'projekte') return perms.canWrite('projekte');
          if (top.type === 'angebote') return perms.canWrite('angebote');
          if (top.type === 'zeiterfassung') return perms.canWrite('zeiterfassung');
          if (top.type === 'rechnungen') return perms.canWrite('rechnungen');
          return true;
        }}
        onEdit={(top) => {
          overlay.close();
          if (top.type === 'beraterInnen') setBeraterInnenDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'ansprechpartner') setAnsprechpartnerDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'kunden') setKundenDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'leistungskatalog') setLeistungskatalogDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'projekte') setProjekteDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'angebote') setAngeboteDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'zeiterfassung') setZeiterfassungDialog({ editing: top.record, defaults: top.record.fields });
          if (top.type === 'rechnungen') setRechnungenDialog({ editing: top.record, defaults: top.record.fields });
        }}
      />
    </>
  );

  return {
    overlay,
    surfaces,
    beraterInnen: {
      openCreate: (defaults?: BeraterInnenDialogDefaults) => (perms.canWrite('berater/innen') ? setBeraterInnenDialog({ defaults }) : refuse()),
      openEdit: (record: BeraterInnen) => (perms.canWrite('berater/innen') ? setBeraterInnenDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: BeraterInnen) => detailBeraterInnen(record, false),
      canWrite: perms.canWrite('berater/innen'),
    },
    ansprechpartner: {
      openCreate: (defaults?: AnsprechpartnerDialogDefaults) => (perms.canWrite('ansprechpartner') ? setAnsprechpartnerDialog({ defaults }) : refuse()),
      openEdit: (record: Ansprechpartner) => (perms.canWrite('ansprechpartner') ? setAnsprechpartnerDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Ansprechpartner) => detailAnsprechpartner(record, false),
      canWrite: perms.canWrite('ansprechpartner'),
    },
    kunden: {
      openCreate: (defaults?: KundenDialogDefaults) => (perms.canWrite('kunden') ? setKundenDialog({ defaults }) : refuse()),
      openEdit: (record: Kunden) => (perms.canWrite('kunden') ? setKundenDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Kunden) => detailKunden(record, false),
      canWrite: perms.canWrite('kunden'),
    },
    leistungskatalog: {
      openCreate: (defaults?: LeistungskatalogDialogDefaults) => (perms.canWrite('leistungskatalog') ? setLeistungskatalogDialog({ defaults }) : refuse()),
      openEdit: (record: Leistungskatalog) => (perms.canWrite('leistungskatalog') ? setLeistungskatalogDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Leistungskatalog) => detailLeistungskatalog(record, false),
      canWrite: perms.canWrite('leistungskatalog'),
    },
    projekte: {
      openCreate: (defaults?: ProjekteDialogDefaults) => (perms.canWrite('projekte') ? setProjekteDialog({ defaults }) : refuse()),
      openEdit: (record: Projekte) => (perms.canWrite('projekte') ? setProjekteDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Projekte) => detailProjekte(record, false),
      canWrite: perms.canWrite('projekte'),
    },
    angebote: {
      openCreate: (defaults?: AngeboteDialogDefaults) => (perms.canWrite('angebote') ? setAngeboteDialog({ defaults }) : refuse()),
      openEdit: (record: Angebote) => (perms.canWrite('angebote') ? setAngeboteDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Angebote) => detailAngebote(record, false),
      canWrite: perms.canWrite('angebote'),
    },
    zeiterfassung: {
      openCreate: (defaults?: ZeiterfassungDialogDefaults) => (perms.canWrite('zeiterfassung') ? setZeiterfassungDialog({ defaults }) : refuse()),
      openEdit: (record: Zeiterfassung) => (perms.canWrite('zeiterfassung') ? setZeiterfassungDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Zeiterfassung) => detailZeiterfassung(record, false),
      canWrite: perms.canWrite('zeiterfassung'),
    },
    rechnungen: {
      openCreate: (defaults?: RechnungenDialogDefaults) => (perms.canWrite('rechnungen') ? setRechnungenDialog({ defaults }) : refuse()),
      openEdit: (record: Rechnungen) => (perms.canWrite('rechnungen') ? setRechnungenDialog({ editing: record, defaults: record.fields }) : refuse()),
      openDetail: (record: Rechnungen) => detailRechnungen(record, false),
      canWrite: perms.canWrite('rechnungen'),
    },
    enriched: { beraterInnen: enrichedBeraterInnen, ansprechpartner: enrichedAnsprechpartner, kunden: enrichedKunden, leistungskatalog: enrichedLeistungskatalog, projekte: enrichedProjekte, angebote: enrichedAngebote, zeiterfassung: enrichedZeiterfassung, rechnungen: enrichedRechnungen },
  };
}

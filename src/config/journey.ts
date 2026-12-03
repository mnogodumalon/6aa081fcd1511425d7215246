/**
 * Occupancy semantics — DECIDED BY THE PLAN when it has a no_overlap check
 * (rendered below, generator-owned), else by the build agent, never by a
 * heuristic. Without a plan the Phase-2 orchestrator writes its decision to
 * `.intents-staging/occupancy.json` (stay pair, booked resource, statuses
 * that do not occupy); the integration step validates it against the app
 * metadata and renders it into the block below. Do not edit outside the markers.
 *
 * Both doors read this and nothing else: `occupancyFor` (internal flows AND
 * public pages) and the owner service (the public grant's occupancy read).
 * No rule for an entity = no availability calendar, no occupancy claim —
 * a plain date field pair is shown instead.
 *
 * Facts from the metadata — candidates, NOT decisions:
 *   - berater/innen: applookups leistungen→leistungskatalog, projekte→projekte · lookups status[aktiv|urlaub|elternzeit|unternehmen_verlassen|sonstiges]
 *   - ansprechpartner: applookups kunde→kunden
 *   - kunden: applookups laufende_projekte→projekte · lookups kundentyp[einzelperson|firma|behoerde|kirche|diakonie|caritas|inklusionsbetrieb|sonstiges], bevorzugte_kontaktart[email|telefon|post|persoenlich]
 *   - leistungskatalog: applookups berater_innen→berater/innen · lookups leistungstyp[beratung|entwicklung|schulung|support|konzeption|sonstiges], einheit[stunde|tag|pauschal|monat]
 *   - projekte: applookups ansprechpartner_kunde→ansprechpartner, kunde→kunden, projektleitung→berater/innen · lookups projektart[it_beratung|entwicklung|schulung|konzeption|support|sonstiges|inklusionsbetriebe|interimsgeschaeftsfuehrung|projekte_inklusion|strategieberatung|coaching|personalprojekte|sonstige_projekte|workshops_seminare|immobilienprojekte|it_projekte], projektstart_monat[januar|februar|maerz|april|mai|juni|juli|august|september|oktober|november|dezember], status[in_bearbeitung|akquise|abgeschlossen]
 *   - angebote: applookups projekt→projekte, kunde→kunden, freigabe_zustaendig→berater/innen · lookups angebotstyp[dienstleistung|projekt|wartung|schulung|sonstiges], kostentyp[einmalig|monatlich|jaehrlich|nach_aufwand|pauschal|sonstiges], angebotsstatus[entwurf|freigegeben|versendet|angenommen|abgelehnt], freigabestatus[nicht_zugewiesen|ausstehend|freigegeben|abgelehnt]
 *   - zeiterfassung: applookups berater→berater/innen, projekt→projekte, leistung→leistungskatalog · lookups monat[januar|februar|maerz|april|mai|juni|juli|august|september|oktober|november|dezember]
 *   - rechnungen: applookups kunde→kunden, projekt→projekte, berater→berater/innen, freigabe_zustaendig→berater/innen · lookups rechnungsstatus[offen|bezahlt|storniert|ueberfaellig], abrechnungsmonat[januar|februar|maerz|april|mai|juni|juli|august|september|oktober|november|dezember], freigabestatus[nicht_zugewiesen|ausstehend|freigegeben|abgelehnt]
 */
import type { EntityKey } from '@/lib/journey/rules';

export interface OccupancyRule {
  /** Arrival / departure fields (the departure day is exclusive). */
  from: string;
  to: string;
  /** applookup field naming the booked RESOURCE (room, vehicle, court).
   *  Omit when the entity itself is the one resource (a single holiday flat). */
  resource?: string;
  /** lookup field + the keys that mean "does NOT occupy" (cancelled, no-show). */
  statusField?: string;
  freeKeys?: string[];
}

export const OCCUPANCY: Partial<Record<EntityKey, OccupancyRule>> = {
  // <custom:occupancy>
  // </custom:occupancy>
};

/**
 * A record of the KEY entity is TAKEN while a record of `entity` points at it
 * through `field` — a slot with a booking, a seat with a ticket. Generated
 * from the plan's blocking `unique` check on that reference (05.10.2026:
 * the salon's public page offered booked slots again). Pickers on both
 * doors leave taken records out (useRecordSearch); a public page reads only
 * `field` of `entity` — never who booked. Generator-owned: no markers.
 */
export interface TakenRule {
  entity: EntityKey;
  field: string;
  /** F1: a taking record in one of these statuses takes nothing (a cancelled booking) */
  statusField?: string;
  freeKeys?: string[];
}

export const TAKEN_BY: Partial<Record<EntityKey, TakenRule>> = {
};

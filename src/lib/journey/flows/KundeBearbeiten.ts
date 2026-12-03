/**
 * useKundeBearbeitenFlow — the plumbing of the flow « Kunde bearbeiten », generated from the plan.
 *
 * Changes `kunden`: the record to change is picked (`flow.pick('kunden')`), the form is prefilled with its values; asks `ort`, `plz`, `email`, `re_ort`, `re_plz`, `notizen`, `strasse`, `telefon`, `ap_email`, `ap_titel`, `kundentyp`, `ap_telefon`, `ap_vorname`, `hausnummer`, `kundenname`, `re_strasse`, `ap_nachname`, `re_hausnummer`, `bevorzugte_kontaktart`, `letzter_kontakt_datum`, `letzter_kontakt_ansprechpartner`.
 * The hook OWNS: the form(s) with exactly these fields and the plan's required
 * ingredients, one record search per picked field (columns and filter from
 * the plan), and the submit plan with its fixed and derived values. A page
 * that only calls `flow.submit.run()` cannot write a field the plan does not
 * know — there is no way to spell it.
 *
 * YOU decide what a person notices, through the options:
 *   steps     which wizard step asks which field (default: one step per pick,
 *             then one for the typed fields, then "Prüfen" = step 3)
 *   items     how a search hit is displayed per pick (title, subtitle, status …)
 *   initial   prefills for typed fields
 *   messages  the sentence for an empty required field, per field
 *
 *   const flow = useKundeBearbeitenFlow({
 *     steps: { kunden: 1, ort: 2, plz: 2, email: 2, re_ort: 2, re_plz: 2, notizen: 2, strasse: 2, telefon: 2, ap_email: 2, ap_titel: 2, kundentyp: 2, ap_telefon: 2, ap_vorname: 2, hausnummer: 2, kundenname: 2, re_strasse: 2, ap_nachname: 2, re_hausnummer: 2, bevorzugte_kontaktart: 2, letzter_kontakt_datum: 2, letzter_kontakt_ansprechpartner: 2 },
 *     items: { kunden: r => ({ id: r.id, title: fieldText(r, 'kundenname') }) },
 *   });
 *   <IntentWizardShell forms={flow.forms} draftKey={flow.draftKey} …>
 *     // the record this flow changes: <EntitySelectStep {...flow.picks.kunden.select} {...flow.pick('kunden')} />
 *     <Bound form={flow.forms.kunden} name="ort" />
 *     <Bound form={flow.forms.kunden} name="plz" />
 *     <Bound form={flow.forms.kunden} name="email" />
 *     <Bound form={flow.forms.kunden} name="re_ort" />
 *     <Bound form={flow.forms.kunden} name="re_plz" />
 *     <Bound form={flow.forms.kunden} name="notizen" />
 *     <Bound form={flow.forms.kunden} name="strasse" />
 *     <Bound form={flow.forms.kunden} name="telefon" />
 *     <Bound form={flow.forms.kunden} name="ap_email" />
 *     <Bound form={flow.forms.kunden} name="ap_titel" />
 *     <Bound form={flow.forms.kunden} name="kundentyp" />
 *     <Bound form={flow.forms.kunden} name="ap_telefon" />
 *     <Bound form={flow.forms.kunden} name="ap_vorname" />
 *     <Bound form={flow.forms.kunden} name="hausnummer" />
 *     <Bound form={flow.forms.kunden} name="kundenname" />
 *     <Bound form={flow.forms.kunden} name="re_strasse" />
 *     <Bound form={flow.forms.kunden} name="ap_nachname" />
 *     <Bound form={flow.forms.kunden} name="re_hausnummer" />
 *     <Bound form={flow.forms.kunden} name="bevorzugte_kontaktart" />
 *     <Bound form={flow.forms.kunden} name="letzter_kontakt_datum" />
 *     <Bound form={flow.forms.kunden} name="letzter_kontakt_ansprechpartner" />
 *     <StepNav onNext={() => flow.validateStep(n)} />
 *     {!flow.submit.done && <SummaryStep forms={flow.formList} submit={flow.submit} />}
 *     {flow.submit.result && <SuccessStep result={flow.submit.result} forms={flow.formList} submit={flow.submit} />}
 *   </IntentWizardShell>
 */
import { useEffect, useRef, useState } from 'react';
import { readJourneyExtra, writeJourneyExtra } from '@/lib/journey/draft';
import { DOOR_PARENTS, nounOne } from '@/config/plan';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import {
  useStepForm, useJourneySubmit, useRecordSearch,
  fieldText, fieldLookup, fieldLookups, fieldNumber, fieldDate, fieldRef,
  todayIso, nowIso, isEmptyValue, policyFixedValue, withPickPolicy, usePolicyVersion,  type StepForm, type JourneyRecord, type RefContext, type SelectItemLike, type FormValues, type PlanStep,} from '@/lib/journey';
import { servicePort } from '@/services/journeyPort';
import { readOnly } from '@/lib/journey/port';
import { requestWizardStep } from '@/lib/journey/useStepForm';
import { reportReadFailure } from '@/lib/journey/readFailures';
import { pickHint, whereSentence, type PickWhere } from '@/lib/journey/policy';
import { labelOf, optionsOf, type EntityKey } from '@/lib/journey/rules';
import { entityLabel } from '@/lib/journey/rules';

export type KundeBearbeitenFieldKey = 'ap_email' | 'ap_nachname' | 'ap_telefon' | 'ap_titel' | 'ap_vorname' | 'bevorzugte_kontaktart' | 'email' | 'hausnummer' | 'kunden' | 'kundenname' | 'kundentyp' | 'letzter_kontakt_ansprechpartner' | 'letzter_kontakt_datum' | 'notizen' | 'ort' | 'plz' | 're_hausnummer' | 're_ort' | 're_plz' | 're_strasse' | 'strasse' | 'telefon';

export interface KundeBearbeitenForms {
  kunden: StepForm<'kunden'>;
}

// Alias so the option generics stay readable.
type Key = KundeBearbeitenFieldKey;

export interface KundeBearbeitenFlowOptions {
  /** field → wizard step that asks it; drives „Ändern“ links and answer chips. */
  steps?: Partial<Record<Key, number>>;
  initial?: Partial<Record<Key, unknown>>;
  messages?: Partial<Record<Key, string>>;
  /** How a search hit reads — the card's title/subtitle/status per pick. */
  items?: {
    kunden?: (record: JourneyRecord, ctx: RefContext) => SelectItemLike;
  };
  /** A page-side narrowing per pick, on top of the plan's filter (J-3): the
   *  questions of the picked event, the open ones — `r => fieldRef(r, 'veranstaltung') === eventId`. */
  where?: {
    kunden?: (record: JourneyRecord) => boolean;
  };
}

const DEFAULT_STEPS: Record<string, number> = {"ap_email": 2, "ap_nachname": 2, "ap_telefon": 2, "ap_titel": 2, "ap_vorname": 2, "bevorzugte_kontaktart": 2, "email": 2, "hausnummer": 2, "kunden": 1, "kundenname": 2, "kundentyp": 2, "letzter_kontakt_ansprechpartner": 2, "letzter_kontakt_datum": 2, "notizen": 2, "ort": 2, "plz": 2, "re_hausnummer": 2, "re_ort": 2, "re_plz": 2, "re_strasse": 2, "strasse": 2, "telefon": 2};
/** The door a page of this flow reads through — one stable object, no write on it. */
const flowReadPort = readOnly(servicePort);

export const KUNDEBEARBEITEN_REVIEW_STEP = 3;

function fromPick<T>(pick: { recordOf(id: string): JourneyRecord | undefined }, form: StepForm, field: string, read: (r: JourneyRecord) => T): T | undefined {
  const id = form.get(field);
  const rec = typeof id === 'string' && id ? pick.recordOf(id) : undefined;
  return rec ? read(rec) : undefined;
}
// local calendar day — the ISO-string of a Date is UTC and flips the date in the evening (J-7)
function isoDaysFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Returns T, not Partial<T>: a Record's index signature is already "maybe
// absent", and Partial<Record<string, string>> does not assign to the
// Record<string, string> useStepForm wants (tsc, live 23.09.2026 — eight
// errors, one per hook, caught only in the sandbox build).
function only<T extends Record<string, unknown>>(obj: T | undefined, keys: string[]): T | undefined {
  if (!obj) return undefined;
  const out: Record<string, unknown> = {};
  for (const k of keys) if (k in obj) out[k] = obj[k];
  return out as T;
}

function hasValues(form: StepForm): boolean {
  return form.keys.some(k => !isEmptyValue(form.values[k]));
}
// The picked record as `?record=<id>` in the address — a reload or a shared
// address opens the flow on the same record (J-8). replaceState: no navigation.
function mirrorRecordParam(id: string | null): void {
  try {
    const [base, query = ''] = window.location.hash.split('?');
    const q = new URLSearchParams(query);
    if (id) q.set('record', id); else q.delete('record');
    const qs = q.toString();
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}${base}${qs ? `?${qs}` : ''}`);
  } catch {
    /* ignore */
  }
}

export function useKundeBearbeitenFlow(options: KundeBearbeitenFlowOptions = {}) {
  const steps = { ...DEFAULT_STEPS, ...(options.steps ?? {}) } as Record<string, number>;
  const [kundenTargetId, setKundenTargetId] = useState<string | null>(null);
  const kunden = useStepForm('kunden', {
    fields: ["ort", "plz", "email", "re_ort", "re_plz", "notizen", "strasse", "telefon", "ap_email", "ap_titel", "kundentyp", "ap_telefon", "ap_vorname", "hausnummer", "kundenname", "re_strasse", "ap_nachname", "re_hausnummer", "bevorzugte_kontaktart", "letzter_kontakt_datum", "letzter_kontakt_ansprechpartner"],
    steps: only(steps, ["ort", "plz", "email", "re_ort", "re_plz", "notizen", "strasse", "telefon", "ap_email", "ap_titel", "kundentyp", "ap_telefon", "ap_vorname", "hausnummer", "kundenname", "re_strasse", "ap_nachname", "re_hausnummer", "bevorzugte_kontaktart", "letzter_kontakt_datum", "letzter_kontakt_ansprechpartner"]) as Record<string, number>,
    initial: only(options.initial as FormValues | undefined, ["ort", "plz", "email", "re_ort", "re_plz", "notizen", "strasse", "telefon", "ap_email", "ap_titel", "kundentyp", "ap_telefon", "ap_vorname", "hausnummer", "kundenname", "re_strasse", "ap_nachname", "re_hausnummer", "bevorzugte_kontaktart", "letzter_kontakt_datum", "letzter_kontakt_ansprechpartner"]),
    messages: only(options.messages as Record<string, string> | undefined, ["ort", "plz", "email", "re_ort", "re_plz", "notizen", "strasse", "telefon", "ap_email", "ap_titel", "kundentyp", "ap_telefon", "ap_vorname", "hausnummer", "kundenname", "re_strasse", "ap_nachname", "re_hausnummer", "bevorzugte_kontaktart", "letzter_kontakt_datum", "letzter_kontakt_ansprechpartner"]),
  });
  const forms: KundeBearbeitenForms = { kunden };
  // the editor of a list is not a record of its own: the review and the success
  // page read the entries (PlanStep.review), never the half-filled editor
  const formList: StepForm[] = [kunden];
  // The owner's rules after the build (intent-policies.json): a fixed value
  // for a field this flow sets itself, a narrower or wider pick — read at
  // render time, so a change works on the running application.
  usePolicyVersion();
  const searches = {
    kunden: useRecordSearch(servicePort, 'kunden', withPickPolicy('kunden', {
      searchFields: ["kundenname"] as never,
      where: options.where?.kunden,
      toItem: options.items?.kunden as never,
      includeTaken: true,
    })),
  };
  // Whether a pick offers „Neu anlegen“ is the plan's call: off for the record
  // this flow changes, for multi picks, for a catalogue entity and for an
  // entity with its own flow. The page spreads `.select` and writes no `create=`.
  // what the person sees under the search field: the rule that narrows the
  // pick (the owner's, else the plan's) — and the link that changes it
  const hintFor = (key: string, entity: EntityKey, planned: PickWhere | null) => pickHint(key, planned,
    w => whereSentence(w, f => labelOf(entity, f), (f, v) => optionsOf(entity, f).find(o => o.key === String(v))?.label ?? String(v)),
    `#/verwaltung/anwendung?line=intent:kunde-bearbeiten:read:${entity}`);
  const picks = {
    kunden: { ...searches.kunden, select: { ...searches.kunden.select, create: false as boolean, hint: hintFor('kunden', 'kunden', null as PickWhere | null) } },
  };

  const plan: PlanStep[] = [
    {
      key: 'kunden', entity: 'kunden', form: kunden, label: nounOne('kunden', entityLabel('kunden')), primary: true,
      updates: () => kundenTargetId ?? undefined,
      // the review names the record this step changes; "Ändern" leads back to its pick
      target: () => kundenTargetId
        ? { key: 'target:kunden', label: nounOne('kunden', entityLabel('kunden')), value: picks.kunden.labelOf(kundenTargetId) ?? kundenTargetId, step: steps.kunden }
        : undefined,    },
  ];

  const submit = useJourneySubmit(servicePort, plan, { draftKey: 'kunde-bearbeiten', onSuccess: (r) => {
    // EF-51: a created or changed parent record keeps its pair of doors in step (made, closed, reopened)
    for (const [k, rec] of Object.entries(r.records)) {
      const ent = plan.find(s => s.key === k)?.entity;
      if (ent && Object.values(DOOR_PARENTS).some(d => d.entity === ent)) void syncDoorsAfterWrite(ent, rec.id, rec.fields);
    }
  } });

  // A typed field the plan prefills from the picked record (`user:from_pick`),
  // still the person's to change: filled once, only while empty (PV-12)
  const prefillFrom = (pickKey: string, rec: JourneyRecord) => {
    void pickKey; void rec;
  };

  // Opened with `?<field>=<value>` for a field this flow asks — a dashboard
  // link that pre-picks the event, a form that hands the question on (J-2):
  // a typed field takes the value while it is empty (a draft wins), a pick
  // loads the record, takes it into the pick and selects it WITH its name.
  // `initial` with a bare record id gets its name the same way.
  const [linkedParams] = useState(() => new URLSearchParams(window.location.hash.split('?')[1] ?? ''));
  useEffect(() => {
    let on = true;
    const coerce = (form: StepForm, key: string, raw: string): unknown => {
      const kind = form.rules[key]?.kind;
      if (kind === 'number') { const n = Number(raw); return Number.isFinite(n) ? n : raw; }
      if (kind === 'bool') return raw === 'true' || raw === '1' || raw === 'ja';
      return raw;
    };
    { const v = linkedParams.get('ort'); if (v !== null && isEmptyValue(kunden.get('ort'))) (kunden.set as (k: string, v: unknown) => void)('ort', coerce(kunden, 'ort', v)); }
    { const v = linkedParams.get('plz'); if (v !== null && isEmptyValue(kunden.get('plz'))) (kunden.set as (k: string, v: unknown) => void)('plz', coerce(kunden, 'plz', v)); }
    { const v = linkedParams.get('email'); if (v !== null && isEmptyValue(kunden.get('email'))) (kunden.set as (k: string, v: unknown) => void)('email', coerce(kunden, 'email', v)); }
    { const v = linkedParams.get('re_ort'); if (v !== null && isEmptyValue(kunden.get('re_ort'))) (kunden.set as (k: string, v: unknown) => void)('re_ort', coerce(kunden, 're_ort', v)); }
    { const v = linkedParams.get('re_plz'); if (v !== null && isEmptyValue(kunden.get('re_plz'))) (kunden.set as (k: string, v: unknown) => void)('re_plz', coerce(kunden, 're_plz', v)); }
    { const v = linkedParams.get('notizen'); if (v !== null && isEmptyValue(kunden.get('notizen'))) (kunden.set as (k: string, v: unknown) => void)('notizen', coerce(kunden, 'notizen', v)); }
    { const v = linkedParams.get('strasse'); if (v !== null && isEmptyValue(kunden.get('strasse'))) (kunden.set as (k: string, v: unknown) => void)('strasse', coerce(kunden, 'strasse', v)); }
    { const v = linkedParams.get('telefon'); if (v !== null && isEmptyValue(kunden.get('telefon'))) (kunden.set as (k: string, v: unknown) => void)('telefon', coerce(kunden, 'telefon', v)); }
    { const v = linkedParams.get('ap_email'); if (v !== null && isEmptyValue(kunden.get('ap_email'))) (kunden.set as (k: string, v: unknown) => void)('ap_email', coerce(kunden, 'ap_email', v)); }
    { const v = linkedParams.get('ap_titel'); if (v !== null && isEmptyValue(kunden.get('ap_titel'))) (kunden.set as (k: string, v: unknown) => void)('ap_titel', coerce(kunden, 'ap_titel', v)); }
    { const v = linkedParams.get('kundentyp'); if (v !== null && isEmptyValue(kunden.get('kundentyp'))) (kunden.set as (k: string, v: unknown) => void)('kundentyp', coerce(kunden, 'kundentyp', v)); }
    { const v = linkedParams.get('ap_telefon'); if (v !== null && isEmptyValue(kunden.get('ap_telefon'))) (kunden.set as (k: string, v: unknown) => void)('ap_telefon', coerce(kunden, 'ap_telefon', v)); }
    { const v = linkedParams.get('ap_vorname'); if (v !== null && isEmptyValue(kunden.get('ap_vorname'))) (kunden.set as (k: string, v: unknown) => void)('ap_vorname', coerce(kunden, 'ap_vorname', v)); }
    { const v = linkedParams.get('hausnummer'); if (v !== null && isEmptyValue(kunden.get('hausnummer'))) (kunden.set as (k: string, v: unknown) => void)('hausnummer', coerce(kunden, 'hausnummer', v)); }
    { const v = linkedParams.get('kundenname'); if (v !== null && isEmptyValue(kunden.get('kundenname'))) (kunden.set as (k: string, v: unknown) => void)('kundenname', coerce(kunden, 'kundenname', v)); }
    { const v = linkedParams.get('re_strasse'); if (v !== null && isEmptyValue(kunden.get('re_strasse'))) (kunden.set as (k: string, v: unknown) => void)('re_strasse', coerce(kunden, 're_strasse', v)); }
    { const v = linkedParams.get('ap_nachname'); if (v !== null && isEmptyValue(kunden.get('ap_nachname'))) (kunden.set as (k: string, v: unknown) => void)('ap_nachname', coerce(kunden, 'ap_nachname', v)); }
    { const v = linkedParams.get('re_hausnummer'); if (v !== null && isEmptyValue(kunden.get('re_hausnummer'))) (kunden.set as (k: string, v: unknown) => void)('re_hausnummer', coerce(kunden, 're_hausnummer', v)); }
    { const v = linkedParams.get('bevorzugte_kontaktart'); if (v !== null && isEmptyValue(kunden.get('bevorzugte_kontaktart'))) (kunden.set as (k: string, v: unknown) => void)('bevorzugte_kontaktart', coerce(kunden, 'bevorzugte_kontaktart', v)); }
    { const v = linkedParams.get('letzter_kontakt_datum'); if (v !== null && isEmptyValue(kunden.get('letzter_kontakt_datum'))) (kunden.set as (k: string, v: unknown) => void)('letzter_kontakt_datum', coerce(kunden, 'letzter_kontakt_datum', v)); }
    { const v = linkedParams.get('letzter_kontakt_ansprechpartner'); if (v !== null && isEmptyValue(kunden.get('letzter_kontakt_ansprechpartner'))) (kunden.set as (k: string, v: unknown) => void)('letzter_kontakt_ansprechpartner', coerce(kunden, 'letzter_kontakt_ansprechpartner', v)); }
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per link
  }, []);

  /** The record(s) this flow CHANGES: picked through {...flow.picks.<entity>.select} {...flow.pick('<entity>')};
   *  picking prefills the form with the record's current values, and the plan step updates that record. */
  const targets = {
    kunden: {
      selectedId: kundenTargetId,
      onSelect: (id: string) => {
        setKundenTargetId(id);
        const rec = picks.kunden.recordOf(id);
        if (rec) kunden.reset({ ort: fieldText(rec, "ort"), plz: fieldText(rec, "plz"), email: fieldText(rec, "email"), re_ort: fieldText(rec, "re_ort"), re_plz: fieldText(rec, "re_plz"), notizen: fieldText(rec, "notizen"), strasse: fieldText(rec, "strasse"), telefon: fieldText(rec, "telefon"), ap_email: fieldText(rec, "ap_email"), ap_titel: fieldText(rec, "ap_titel"), kundentyp: fieldLookup(rec, "kundentyp")?.key, ap_telefon: fieldText(rec, "ap_telefon"), ap_vorname: fieldText(rec, "ap_vorname"), hausnummer: fieldText(rec, "hausnummer"), kundenname: fieldText(rec, "kundenname"), re_strasse: fieldText(rec, "re_strasse"), ap_nachname: fieldText(rec, "ap_nachname"), re_hausnummer: fieldText(rec, "re_hausnummer"), bevorzugte_kontaktart: fieldLookup(rec, "bevorzugte_kontaktart")?.key, letzter_kontakt_datum: fieldDate(rec, "letzter_kontakt_datum"), letzter_kontakt_ansprechpartner: fieldText(rec, "letzter_kontakt_ansprechpartner"), });
        // survives a reload: in the draft's side data, and as `?record=` in the address (J-8)
        writeJourneyExtra('kunde-bearbeiten', 'target:kunden', id);
        mirrorRecordParam(id);
      },
      get record(): JourneyRecord | undefined { return kundenTargetId ? picks.kunden.recordOf(kundenTargetId) : undefined; },
    },
  };
  // Opened for one record — `#/intents/kunde-bearbeiten?record=<id>`, the dashboard's
  // flowActionFor(): that record is the one to change. Loaded, taken into the
  // pick and selected — when this flow may change it at all (the pick's rule).
  // After a reload the pick comes back the same way: from the address, else
  // from the draft's side data (J-8).
  const [linkedId] = useState(() => new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('record')
    ?? readJourneyExtra<string>('kunde-bearbeiten', 'target:kunden'));
  useEffect(() => {
    if (!linkedId) return;
    let on = true;
    void servicePort.get('kunden', linkedId).then(rec => {
      if (!on || !rec) return;
      reportReadFailure('kunde-bearbeiten:linked', null);
      picks.kunden.adopt(rec);
      targets.kunden.onSelect(rec.id);
      // the link named the record — start after the steps that pick it, without the start screen
      const after = Math.max(...Object.keys(targets).map(k => steps[k] ?? 1)) + 1;
      if (new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('record') === linkedId) requestWizardStep(after);
    }).catch(() => { if (on) reportReadFailure('kunde-bearbeiten:linked', 'kunden'); });
    return () => { on = false; reportReadFailure('kunde-bearbeiten:linked', null); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per link
  }, [linkedId]);
  /** Props for a single-record pick step: {...flow.picks.x.select} {...flow.pick('x')} */
  const pick = (field: KundeBearbeitenFieldKey) => {
    if (field in targets) {
      const t = targets[field as keyof typeof targets];
      return { selectedId: t.selectedId, onSelect: t.onSelect };
    }
    const owner = formList.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined; recordOf?(id: string): JourneyRecord | undefined }>)[field];
    return {
      selectedId: (typeof owner.get(field) === 'string' ? (owner.get(field) as string) : null) || null,
      // `field as never` collapsed the conditional SetArgs<E, never> to never and
      // no argument was assignable any more (tsc, live 23.09.2026); widen `set`
      // itself instead — the label stays a required third argument.
      onSelect: (id: string) => {
        (owner.set as (k: string, v: unknown, l?: string) => void)(field, id, search?.labelOf(id));
        const rec = search?.recordOf?.(id);
        if (rec) prefillFrom(field, rec);
      },
    };
  };
  /** Props for a multi-record pick step: {...flow.picks.x.select} {...flow.pickMany('x')} */
  const pickMany = (field: KundeBearbeitenFieldKey) => {
    const owner = formList.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined }>)[field];
    return owner.records(field, id => search?.labelOf(id));
  };
  /** Validate every field the wizard asks in step `n` — for StepNav.onNext. */
  const validateStep = (n: number): boolean =>
    formList.every(f => f.validate(f.keys.filter(k => steps[k] === n)))    && Object.entries(targets).every(([k, t]) => steps[k] !== n || !!t.selectedId);
  const reset = () => { submit.reset(); formList.forEach(f => f.reset()); setKundenTargetId(null); writeJourneyExtra('kunde-bearbeiten', 'target:kunden', null); mirrorRecordParam(null); };

  return {
    slug: 'kunde-bearbeiten' as const,
    draftKey: 'kunde-bearbeiten' as const,    entity: 'kunden' as const,
    form: kunden,
    forms, formList, picks, submit, steps, targets,    reviewStep: KUNDEBEARBEITEN_REVIEW_STEP,
    pick, pickMany, validateStep, reset,    // the door the hook reads through — for what it does not own: availability
    // (useOccupancy(flow.port, …)), a count (useRecordCount(flow.port, …)). A page
    // importing servicePort next to the hook fails gate 3 (fewo 05.10.2026: the
    // gate taught useOccupancy(servicePort, …) and forbade servicePort at once)
    // READ ONLY (list, count, get): the hook's submit plan is the one way this flow
    // writes — `flow.port.create` / `.update` do not exist, in the type or at runtime.
    port: flowReadPort,
  };
}

export type KundeBearbeitenFlow = ReturnType<typeof useKundeBearbeitenFlow>;

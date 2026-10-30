import type { Angebote, Ansprechpartner, BeraterInnen, Kunden, Leistungskatalog, Projekte, Rechnungen, Zeiterfassung } from './app';

export type EnrichedBeraterInnen = BeraterInnen & {
  leistungenName: string;
  projekteName: string;
};

export type EnrichedAnsprechpartner = Ansprechpartner & {
  kundeName: string;
};

export type EnrichedKunden = Kunden & {
  laufende_projekteName: string;
};

export type EnrichedLeistungskatalog = Leistungskatalog & {
  berater_innenName: string;
};

export type EnrichedProjekte = Projekte & {
  ansprechpartner_kundeName: string;
  kundeName: string;
  projektleitungName: string;
};

export type EnrichedAngebote = Angebote & {
  projektName: string;
  kundeName: string;
  freigabe_zustaendigName: string;
};

export type EnrichedZeiterfassung = Zeiterfassung & {
  beraterName: string;
  projektName: string;
  leistungName: string;
};

export type EnrichedRechnungen = Rechnungen & {
  kundeName: string;
  projektName: string;
  beraterName: string;
  freigabe_zustaendigName: string;
};

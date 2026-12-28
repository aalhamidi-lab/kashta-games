import raw from "#content/countries.json" with { type: "json" };

export interface Country {
  id: string;
  name: string;
  // why: where people argue about which city it is, this stays empty and the game does not mention it.
  capital: string;
  near: string[];
}

export const COUNTRIES: ReadonlyMap<string, Country> = new Map(raw.map(country => [country.id, country]));

export const isCountry = (id: string) => COUNTRIES.has(id);

export const countryName = (id: string) => COUNTRIES.get(id)?.name ?? "";

// why: a guess right beside the country is worth something, so these are close on the globe and need not share a border.
export const areClose = (one: string, other: string) => COUNTRIES.get(one)?.near.includes(other) === true;

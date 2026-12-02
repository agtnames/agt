/**
 * `agt available`: turn the site's `/api/search` answer into the lines and JSON the command prints. Pure, so every
 * pricing shape is unit-tested without the network.
 *
 *   perpetual    term "perpetual": one price, paid once, no renewal (new standard names since 2026-12-02, card only)
 *   early access status "early-access" or earlyAccess true: premium names and names of four characters or fewer;
 *                not buyable yet whatever `available` says (the site is moving them to available: false)
 *   annual       anything else with registerUsd: the older first-year price, plus renewUsd when the site sends it
 */
export interface SearchResult {
  success?: boolean;
  error?: string;
  available?: boolean;
  reserved?: boolean;
  status?: string;
  tier?: string;
  term?: string;
  price?: { currency?: string; amount?: number } | null;
  priceNote?: string;
  registerUsd?: number | null;
  renewUsd?: number | null;
  earlyAccess?: boolean;
  registrationOpen?: boolean;
  founding?: { rung?: number; count?: number; leftAtPrice?: number; nextUsd?: number | null } | null;
}

export interface Availability {
  name: string;
  available: boolean;
  status?: string;
  tier?: string;
  term?: string;
  earlyAccess: boolean;
  priceUsd?: number;
  priceNote?: string;
  registerUsd?: number | null;
  renewUsd?: number | null;
  founding?: SearchResult["founding"];
  registrationOpen?: boolean;
  registerUrl: string;
}

export function availability(label: string, j: SearchResult, site: string): { json: Availability; human: string[] } {
  const name = `${label}.agt`;
  const registerUrl = `${site}/register?name=${encodeURIComponent(label)}`;
  const earlyAccess = j.earlyAccess === true || j.status === "early-access";
  const priceUsd = j.price?.amount ?? j.registerUsd ?? undefined;
  const json: Availability = {
    name, available: !!j.available && !earlyAccess, status: j.status, tier: j.tier, term: j.term, earlyAccess,
    priceUsd, priceNote: j.priceNote, registerUsd: j.registerUsd, renewUsd: j.renewUsd, founding: j.founding,
    registrationOpen: j.registrationOpen, registerUrl,
  };

  let human: string[];
  if (earlyAccess) {
    human = [`${name} opens in early access and is not buyable yet.`, `Sign up for early access at ${registerUrl}`];
  } else if (!j.available) {
    const why = j.reserved ? "reserved" : !j.status || j.status === "unavailable" ? "taken" : j.status;
    human = [`${name} is not available (${why}).`];
  } else if (j.term === "perpetual") {
    human = [priceUsd != null ? `${name} is available for $${priceUsd}, paid once.` : `${name} is available, paid once.`];
    const f = j.founding;
    if (f?.leftAtPrice != null && f.nextUsd != null) human.push(`${f.leftAtPrice} names left at this founding price, then $${f.nextUsd}.`);
    human.push(`Register it by card at ${registerUrl}`);
  } else {
    const renew = j.renewUsd != null ? `, $${j.renewUsd}/year after.` : ".";
    human = [`${name} is available: $${j.registerUsd} for the first year${renew}`, `Register it with: agt register ${label}`];
  }
  if (json.available && j.registrationOpen === false) human.push("Registration is not open yet.");
  return { json, human };
}

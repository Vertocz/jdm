import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { lienAnnulation, signatureValide } from "../lib/annulationDeces";
import { entityToPersonne } from "../lib/wikidata";

describe("lien d'annulation d'un décès", () => {
  beforeEach(() => { vi.stubEnv("CRON_SECRET", "secret-de-test"); });
  afterEach(() => { vi.unstubAllEnvs(); });

  it("n'accepte que le bon candidat et la bonne date", () => {
    const sig = new URLSearchParams(lienAnnulation("https://x.fr", 12, "2027-03-04")!.split("#")[1]).get("sig")!;
    expect(signatureValide(12, "2027-03-04", sig)).toBe(true);
    expect(signatureValide(13, "2027-03-04", sig)).toBe(false);
    expect(signatureValide(12, "2027-03-05", sig)).toBe(false);
    expect(signatureValide(12, "2027-03-04", "")).toBe(false);
  });
  it("refuse tout sans secret", () => {
    vi.stubEnv("CRON_SECRET", "");
    expect(lienAnnulation("https://x.fr", 12, "2027-03-04")).toBeNull();
    expect(signatureValide(12, "2027-03-04", "")).toBe(false);
  });
});

describe("êtres humains uniquement", () => {
  const entite = (type: string) => ({ claims: {
    P31: [{ rank: "normal", mainsnak: { datavalue: { value: { id: type } } } }],
    P569: [{ rank: "normal", mainsnak: { datavalue: { value: { time: "+2001-03-01T00:00:00Z", precision: 11 } } } }],
  } });
  it("accepte une personne et refuse un cheval", () => {
    expect(entityToPersonne("Q1", entite("Q5")).estPersonne).toBe(true);
    expect(entityToPersonne("Q2", entite("Q726")).estPersonne).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { retirerFragments } from "@/lib/analytics";

describe("retirerFragments", () => {
  it("retire le jeton de session des URL, même imbriquées", () => {
    const url = "https://lejeudelamort.fr/reset-password?a=1#access_token=secret&type=recovery";
    const propre = "https://lejeudelamort.fr/reset-password?a=1";
    expect(retirerFragments({ $current_url: url, $set_once: { u: [url] } }))
      .toEqual({ $current_url: propre, $set_once: { u: [propre] } });
  });

  it("laisse le reste intact", () => {
    const date = new Date();
    expect(retirerFragments({ saison: 2027, texte: "pari #1", vide: null, date }))
      .toEqual({ saison: 2027, texte: "pari #1", vide: null, date });
  });
});

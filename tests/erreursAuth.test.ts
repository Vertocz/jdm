import { describe, expect, it } from "vitest";
import { messageErreurAuth } from "../lib/erreursAuth";

describe("messageErreurAuth", () => {
  it("distingue email non confirmé et mauvais mot de passe", () => {
    expect(messageErreurAuth({ code: "invalid_credentials" })).toBe("Email ou mot de passe incorrect");
    expect(messageErreurAuth({ code: "email_not_confirmed" })).toContain("pas encore confirmée");
  });
  it("reconnaît une panne réseau", () => {
    expect(messageErreurAuth({ name: "AuthRetryableFetchError", status: 0 })).toContain("réseau");
  });
  it("ne montre jamais un message anglais inconnu", () => {
    expect(messageErreurAuth(new Error("Something odd"))).toBe("Une erreur est survenue, réessaie");
    expect(messageErreurAuth(null)).toBe("Une erreur est survenue, réessaie");
  });
});

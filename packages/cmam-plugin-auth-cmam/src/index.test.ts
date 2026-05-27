import { afterEach, describe, expect, it } from "vitest";
import { createCmamAuthProvider, createCmamSsoAuthProvider, createDevAuthProvider } from "./index";

describe("cmam auth providers", () => {
  afterEach(() => {
    delete process.env.CMAM_DEV_USER_ID;
    delete process.env.CMAM_DEV_TEAM_ID;
    delete process.env.CMAM_DEV_DISPLAY_NAME;
  });

  it("resolves the P0 dev session", async () => {
    const provider = createDevAuthProvider();

    await expect(provider.resolveDevSession({ teamId: "cmam-team-test" })).resolves.toMatchObject({
      userId: "cmam-dev-user",
      teamId: "cmam-team-test",
      source: "dev",
    });
    expect(provider.kind).toBe("AuthProvider");
    expect(createCmamAuthProvider({ backend: "dev" }).name).toBe("cmam-plugin-auth-dev");
  });

  it("allows Prompt 5 dev session values to be overridden by CMAM env vars", async () => {
    process.env.CMAM_DEV_USER_ID = "cmam-dev-user-env";
    process.env.CMAM_DEV_TEAM_ID = "cmam-dev-team-env";
    process.env.CMAM_DEV_DISPLAY_NAME = "CMAM Env User";

    await expect(createDevAuthProvider().resolveDevSession({})).resolves.toMatchObject({
      userId: "cmam-dev-user-env",
      teamId: "cmam-dev-team-env",
      displayName: "CMAM Env User",
      source: "dev",
    });
  });

  it("keeps the CMAM SSO provider as NotImplemented", async () => {
    await expect(createCmamSsoAuthProvider().resolveDevSession({})).rejects.toThrow(
      "CMAM_NOT_IMPLEMENTED_CMAM_SSO_AUTH_PROVIDER"
    );
  });
});

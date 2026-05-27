import { describe, expect, it } from "vitest";
import { buildCmamDevToken, encodeCmamDevToken } from "@cmam-editor/cmam-embed-protocol";
import { authenticateCmamDevRequest } from "./cmam-dev-auth-middleware";

describe("authenticateCmamDevRequest", () => {
  it("accepts Authorization bearer tokens", () => {
    const token = buildCmamDevToken("cmam-dev-user", "cmam-dev-team", "CMAM Dev User");

    expect(authenticateCmamDevRequest({ authorization: `Bearer ${token}` }).user).toEqual({
      userId: "cmam-dev-user",
      teamId: "cmam-dev-team",
      displayName: "CMAM Dev User",
    });
  });

  it("accepts X-Cmam-Dev-Token", () => {
    const token = buildCmamDevToken("cmam-dev-user", "cmam-dev-team", "CMAM Dev User");

    expect(authenticateCmamDevRequest({ "x-cmam-dev-token": token }).user?.teamId).toBe("cmam-dev-team");
  });

  it("returns INVALID_TOKEN for missing or malformed tokens", () => {
    expect(authenticateCmamDevRequest({}).error?.code).toBe("INVALID_TOKEN");
    expect(authenticateCmamDevRequest({ authorization: "Bearer nope" }).error?.code).toBe("INVALID_TOKEN");
  });

  it("returns TOKEN_EXPIRED for expired tokens", () => {
    const token = encodeCmamDevToken({
      userId: "cmam-dev-user",
      teamId: "cmam-dev-team",
      displayName: "CMAM Dev User",
      iat: Date.now() - 2000,
      exp: Date.now() - 1000,
    });

    expect(authenticateCmamDevRequest({ authorization: `Bearer ${token}` }).error?.code).toBe("TOKEN_EXPIRED");
  });
});

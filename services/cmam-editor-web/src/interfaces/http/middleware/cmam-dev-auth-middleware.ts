import { CmamEmbedTokenError, decodeCmamDevToken } from "@cmam-editor/cmam-embed-protocol";

export interface CmamHttpUser {
  readonly userId: string;
  readonly teamId: string;
  readonly displayName: string;
}

export interface CmamAuthResult {
  readonly user?: CmamHttpUser;
  readonly error?: { readonly code: "INVALID_TOKEN" | "TOKEN_EXPIRED"; readonly message: string };
}

export function authenticateCmamDevRequest(headers: HeadersLike): CmamAuthResult {
  const token = getBearerToken(headers.authorization) ?? headers["x-cmam-dev-token"];
  if (!token) {
    return { error: { code: "INVALID_TOKEN", message: "CMAM_DEV_TOKEN_REQUIRED" } };
  }

  try {
    const claims = decodeCmamDevToken(token);
    return {
      user: {
        userId: claims.userId,
        teamId: claims.teamId,
        displayName: claims.displayName,
      },
    };
  } catch (error) {
    if (error instanceof CmamEmbedTokenError) {
      return { error: { code: error.code, message: error.message } };
    }
    return { error: { code: "INVALID_TOKEN", message: "CMAM_INVALID_DEV_TOKEN" } };
  }
}

export interface HeadersLike {
  readonly authorization?: string;
  readonly "x-cmam-dev-token"?: string;
}

function getBearerToken(authorization: string | undefined): string | undefined {
  const match = /^Bearer\s+(.+)$/i.exec(authorization ?? "");
  return match?.[1];
}

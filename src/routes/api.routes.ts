import { Router, type Request } from "express";
import { connectDatabase } from "../config/database.js";
import {
  getGuestbook,
  postGuestbook,
} from "../controllers/guestbook.controller.js";
import { postRsvp } from "../controllers/rsvp.controller.js";
import { getHealth } from "../controllers/health.controller.js";
import { verifyApiTokenWithReason } from "../services/token.service.js";
import { getRequestContext } from "../utils/client-ip.js";

function extractApiToken(request: Request): string {
  const authHeader = request.headers.authorization;
  if (typeof authHeader === "string") {
    const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
    if (match?.[1]) {
      return match[1].trim();
    }
  }

  const tokenHeader = request.headers["x-api-token"];
  if (typeof tokenHeader === "string" && tokenHeader.trim()) {
    return tokenHeader.trim();
  }

  return "";
}

function getRequestHost(request: Request): string {
  const forwardedHost = request.headers["x-forwarded-host"];
  const rawForwarded = Array.isArray(forwardedHost)
    ? forwardedHost[0]
    : forwardedHost;
  const hostHeader = rawForwarded || request.headers.host || "";
  return hostHeader.split(",")[0]?.trim().toLowerCase() ?? "";
}

function isAllowedWriteOrigin(request: Request): boolean {
  const originHeader = request.headers.origin;
  const refererHeader = request.headers.referer;
  const candidate =
    typeof originHeader === "string" && originHeader.trim()
      ? originHeader.trim()
      : typeof refererHeader === "string" && refererHeader.trim()
        ? refererHeader.trim()
        : "";

  if (!candidate) {
    return false;
  }

  try {
    const candidateHost = new URL(candidate).host.toLowerCase();
    const requestHost = getRequestHost(request);
    if (requestHost && candidateHost === requestHost) {
      return true;
    }

    const extraAllowed = process.env.ALLOWED_ORIGINS?.split(",")
      .map((entry) => entry.trim().toLowerCase())
      .filter(Boolean);
    if (extraAllowed?.length) {
      return extraAllowed.some((allowed) => {
        if (allowed === candidate.toLowerCase() || allowed === candidateHost) {
          return true;
        }
        try {
          return new URL(allowed).host.toLowerCase() === candidateHost;
        } catch {
          return false;
        }
      });
    }

    return false;
  } catch {
    return false;
  }
}

const apiRouter = Router();

apiRouter.use((request, response, next) => {
  const token = extractApiToken(request);
  const verification = token
    ? verifyApiTokenWithReason(token, getRequestContext(request))
    : ({ valid: false, reason: "invalid" } as const);

  if (!verification.valid) {
    if (verification.reason === "expired") {
      response.status(401).json({
        code: "TOKEN_EXPIRED",
        error:
          "Your session has expired after 15 minutes. Please refresh the page and try again.",
      });
      return;
    }

    response.status(401).json({
      code: "TOKEN_INVALID",
      error:
        "Unable to verify your session. Please refresh the page and try again.",
    });
    return;
  }

  if (
    request.method !== "GET" &&
    request.method !== "HEAD" &&
    request.method !== "OPTIONS"
  ) {
    if (!isAllowedWriteOrigin(request)) {
      response.status(403).json({ error: "Forbidden request origin." });
      return;
    }

    if (
      typeof request.body?.website === "string" &&
      request.body.website.trim().length > 0
    ) {
      response.status(400).json({ error: "Invalid submission." });
      return;
    }
  }

  next();
});

apiRouter.use(async (request, _response, next) => {
  try {
    await connectDatabase();
    next();
  } catch (error) {
    if (request.path === "/health") {
      next();
      return;
    }
    next(error);
  }
});

apiRouter.get("/health", getHealth);
apiRouter.get("/guestbook", getGuestbook);
apiRouter.post("/guestbook", postGuestbook);
apiRouter.post("/rsvp", postRsvp);
apiRouter.use((_request, response) => {
  response.status(404).json({ error: "API endpoint not found." });
});

export default apiRouter;

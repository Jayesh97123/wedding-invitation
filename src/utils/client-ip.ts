import { isIP } from "node:net";
import type { Request } from "express";

export interface ClientContext {
  ip: string;
  userAgent: string;
}

export function getClientIp(request: Request): string {
  const cloudflareIp = request.headers["cf-connecting-ip"];
  if (typeof cloudflareIp === "string" && isIP(cloudflareIp.trim())) {
    return cloudflareIp.trim();
  }

  const netlifyIp = request.headers["x-nf-client-connection-ip"];
  if (typeof netlifyIp === "string" && isIP(netlifyIp.trim())) {
    return netlifyIp.trim();
  }

  const forwardedFor = request.headers["x-forwarded-for"];
  const rawForwarded = Array.isArray(forwardedFor)
    ? forwardedFor[0]
    : forwardedFor;
  if (typeof rawForwarded === "string") {
    const firstIp = rawForwarded.split(",")[0]?.trim();
    if (firstIp && isIP(firstIp)) {
      return firstIp;
    }
  }

  if (request.ip && isIP(request.ip)) {
    return request.ip;
  }

  return "unknown";
}

export function getRequestContext(request: Request): ClientContext {
  const userAgentHeader = request.headers["user-agent"];
  return {
    ip: getClientIp(request),
    userAgent: typeof userAgentHeader === "string" ? userAgentHeader.trim() : "",
  };
}

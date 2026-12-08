import fs from "node:fs";
import { isIP } from "node:net";
import path from "node:path";
import express, { type ErrorRequestHandler, type Request } from "express";
import { ipKeyGenerator, rateLimit, type Store } from "express-rate-limit";
import { renderView } from "./generated/views.js";
import apiRouter from "./routes/api.routes.js";

function getClientIp(request: Request): string {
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

const app = express();
const publicDirectory = path.resolve(process.cwd(), "public");

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(express.json({ limit: "16kb" }));
class LazyMemoryRateLimitStore implements Store {
  localKeys = true;
  private windowMs = 15 * 60 * 1000;
  private hits = new Map<string, { totalHits: number; resetTime: number }>();

  init(options: { windowMs: number }): void {
    this.windowMs = options.windowMs;
  }

  get(key: string) {
    const entry = this.hits.get(key);
    if (!entry || entry.resetTime <= Date.now()) {
      this.hits.delete(key);
      return undefined;
    }
    return { totalHits: entry.totalHits, resetTime: new Date(entry.resetTime) };
  }

  increment(key: string) {
    const now = Date.now();
    for (const [entryKey, value] of this.hits) {
      if (value.resetTime <= now) {
        this.hits.delete(entryKey);
      }
    }

    const existing = this.hits.get(key);
    if (!existing || existing.resetTime <= now) {
      const resetTime = now + this.windowMs;
      this.hits.set(key, { totalHits: 1, resetTime });
      return { totalHits: 1, resetTime: new Date(resetTime) };
    }

    existing.totalHits += 1;
    return {
      totalHits: existing.totalHits,
      resetTime: new Date(existing.resetTime),
    };
  }

  decrement(key: string): void {
    const existing = this.hits.get(key);
    if (existing && existing.totalHits > 0) {
      existing.totalHits -= 1;
    }
  }

  resetKey(key: string): void {
    this.hits.delete(key);
  }

  resetAll(): void {
    this.hits.clear();
  }
}

app.use(
  "/api/",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 60,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    store: new LazyMemoryRateLimitStore(),
    keyGenerator: (request) => {
      const clientIp = getClientIp(request);
      return clientIp === "unknown" ? "unknown" : ipKeyGenerator(clientIp);
    },
  }),
);
type CoupleSide = "jayshree" | "nikhil";

function buildInvitationViewModel(side: CoupleSide) {
  const isNikhilFirst = side === "nikhil";
  const partnerOne = isNikhilFirst ? "Nikhil" : "Jayshree (Vaishnavi)";
  const partnerTwo = isNikhilFirst ? "Jayshree (Vaishnavi)" : "Nikhil";
  const partnerOneMr = isNikhilFirst ? "निखिल" : "जयश्री (वैष्णवी)";
  const partnerTwoMr = isNikhilFirst ? "जयश्री (वैष्णवी)" : "निखिल";
  const partnerOneFullMr = isNikhilFirst
    ? "निखिल पाटील"
    : "जयश्री (वैष्णवी) सैंदाणे";
  const partnerTwoFullMr = isNikhilFirst
    ? "जयश्री (वैष्णवी) सैंदाणे"
    : "निखिल पाटील";

  const haldiVenueMr = isNikhilFirst
    ? "राहत्या घरी, २, विद्यानगर,<br />नूतन कॉलेज जवळ, दोंडाईचा"
    : "घर क्र. २, विद्यानगर,<br />नूतन कॉलेज जवळ, दोंडाईचा";

  return {
    layout: "main",
    titleMr: `${partnerOneMr} आणि ${partnerTwoMr} — शुभमंगल आमंत्रण`,
    partnerOneMr,
    partnerTwoMr,
    partnerOneFullMr,
    partnerTwoFullMr,
    haldiVenueMr,
    calendarTitleEncoded: encodeURIComponent(
      `${partnerOne} & ${partnerTwo} Wedding`,
    ),
  };
}

app.use("/api", apiRouter);
app.get("/", (_request, response) => {
  response.type("html").send(renderView("index", { layout: false }));
});
app.get("/jayshree", (_request, response) => {
  response
    .type("html")
    .send(renderView("jayshree", buildInvitationViewModel("jayshree")));
});
app.get("/nikhil", (_request, response) => {
  response
    .type("html")
    .send(renderView("nikhil", buildInvitationViewModel("nikhil")));
});
if (fs.existsSync(publicDirectory)) {
  app.use(
    express.static(publicDirectory, {
      extensions: ["html"],
      maxAge: process.env.NODE_ENV === "production" ? "1h" : 0,
    }),
  );
}

const errorHandler: ErrorRequestHandler = (
  error,
  _request,
  response,
  _next,
) => {
  console.error(error);
  response
    .status(500)
    .json({ error: "Something went wrong. Please try again." });
};

app.use(errorHandler);

export default app;

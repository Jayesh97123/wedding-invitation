import { isIP } from "node:net";
import path from "node:path";
import express, { type ErrorRequestHandler, type Request } from "express";
import { engine } from "express-handlebars";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import apiRouter from "./routes/api.routes.js";

function getClientIp(request: Request): string {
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
const viewsDirectory = path.resolve(process.cwd(), "src", "views");

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.engine("hbs", engine({ extname: ".hbs", defaultLayout: false }));
app.set("view engine", "hbs");
app.set("views", viewsDirectory);
app.use(express.json({ limit: "16kb" }));
app.use(
  "/api/",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 60,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    keyGenerator: (request) => {
      const clientIp = getClientIp(request);
      return clientIp === "unknown" ? "unknown" : ipKeyGenerator(clientIp);
    },
  }),
);
app.use("/api", apiRouter);
app.get("/", (_request, response) => {
  response.render("index", {
    title: "Jayshree (Vaishnavi) and Nikhil Wedding Invitation",
    partnerOne: "Jayshree (Vaishnavi)",
    partnerTwo: "Nikhil",
    weddingDate: "December 28, 2026",
  });
});
app.use(
  express.static(publicDirectory, {
    extensions: ["html"],
    maxAge: process.env.NODE_ENV === "production" ? "1h" : 0,
  }),
);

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

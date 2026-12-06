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
app.engine(
  "hbs",
  engine({
    extname: ".hbs",
    defaultLayout: false,
    layoutsDir: path.join(viewsDirectory, "layouts"),
  }),
);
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
  response.render("index", { layout: false });
});
app.get("/jayshree", (_request, response) => {
  response.render("jayshree", buildInvitationViewModel("jayshree"));
});
app.get("/nikhil", (_request, response) => {
  response.render("nikhil", buildInvitationViewModel("nikhil"));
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

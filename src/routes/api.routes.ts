import { Router } from "express";
import {
  getGuestbook,
  postGuestbook,
} from "../controllers/guestbook.controller.js";
import { postRsvp } from "../controllers/rsvp.controller.js";
import { getHealth } from "../controllers/health.controller.js";

const apiRouter = Router();

apiRouter.get("/health", getHealth);
apiRouter.get("/guestbook", getGuestbook);
apiRouter.post("/guestbook", postGuestbook);
apiRouter.post("/rsvp", postRsvp);
apiRouter.use((_request, response) => {
  response.status(404).json({ error: "API endpoint not found." });
});

export default apiRouter;

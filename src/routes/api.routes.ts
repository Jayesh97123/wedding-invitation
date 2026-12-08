import { Router } from "express";
import { connectDatabase } from "../config/database.js";
import {
  getGuestbook,
  postGuestbook,
} from "../controllers/guestbook.controller.js";
import { postRsvp } from "../controllers/rsvp.controller.js";
import { getHealth } from "../controllers/health.controller.js";

const apiRouter = Router();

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

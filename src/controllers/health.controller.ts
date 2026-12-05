import type { Request, Response } from "express";
import { AppDataSource } from "../config/database.js";

export function getHealth(_request: Request, response: Response) {
  if (AppDataSource.isInitialized) {
    response.json({ ok: true, database: "connected" });
  } else {
    response.status(503).json({ ok: false, database: "disconnected" });
  }
}

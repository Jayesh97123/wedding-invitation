import type { Request, Response } from "express";
import {
  createGuestbookEntry,
  listGuestbookEntries,
} from "../services/guestbook.service.js";

function readText(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export async function getGuestbook(_request: Request, response: Response) {
  const entries = await listGuestbookEntries();

  response.json(
    entries.map(({ _id, name, message, createdAt }) => ({
      id: _id.toString(),
      name,
      message,
      createdAt,
    })),
  );
}

export async function postGuestbook(request: Request, response: Response) {
  const name = readText(request.body?.name, 80);
  const message = readText(request.body?.message, 1000);

  if (!name || !message) {
    response
      .status(400)
      .json({ error: "Please enter your name and a message." });
    return;
  }

  const entry = await createGuestbookEntry({
    name,
    message,
    createdAt: new Date(),
  });

  response.status(201).json({
    id: entry._id.toString(),
    name: entry.name,
    message: entry.message,
    createdAt: entry.createdAt,
  });
}

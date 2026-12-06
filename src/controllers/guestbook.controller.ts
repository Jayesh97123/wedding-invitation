import type { Request, Response } from "express";
import {
  createGuestbookEntry,
  listGuestbookEntries,
  saveGuestbookTranslation,
} from "../services/guestbook.service.js";
import {
  parseSupportedLanguage,
  translateText,
} from "../services/translation.service.js";

function readText(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export async function getGuestbook(request: Request, response: Response) {
  const entries = await listGuestbookEntries();
  const targetLang = parseSupportedLanguage(request.query.lang);

  const formattedEntries = await Promise.all(
    entries.map(async (entry) => {
      const { _id, name, message, createdAt } = entry;
      if (!targetLang) {
        return {
          id: _id.toString(),
          name,
          message,
          createdAt,
        };
      }

      const cachedInDb =
        targetLang === "mr" ? entry.messageMr : entry.messageEn;
      if (cachedInDb) {
        return {
          id: _id.toString(),
          name,
          message: cachedInDb,
          createdAt,
        };
      }

      const translatedMessage = await translateText(message, targetLang);
      if (translatedMessage !== message) {
        void saveGuestbookTranslation(_id, targetLang, translatedMessage).catch(
          () => {},
        );
      }

      return {
        id: _id.toString(),
        name,
        message: translatedMessage,
        createdAt,
      };
    }),
  );

  response.json(formattedEntries);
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

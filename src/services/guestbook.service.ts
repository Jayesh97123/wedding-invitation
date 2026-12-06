import type { ObjectId } from "mongodb";
import { AppDataSource } from "../config/database.js";
import {
  GuestbookEntry,
  type NewGuestbookEntry,
} from "../models/guestbook.model.js";
import type { SupportedLanguage } from "./translation.service.js";

export async function listGuestbookEntries(): Promise<GuestbookEntry[]> {
  return AppDataSource.getMongoRepository(GuestbookEntry).find({
    order: { createdAt: "DESC" },
    take: 50,
  });
}

export async function createGuestbookEntry(
  entry: NewGuestbookEntry,
): Promise<GuestbookEntry> {
  const repository = AppDataSource.getMongoRepository(GuestbookEntry);
  return repository.save(repository.create(entry));
}

export async function saveGuestbookTranslation(
  id: ObjectId,
  lang: SupportedLanguage,
  translatedMessage: string,
): Promise<void> {
  const repository = AppDataSource.getMongoRepository(GuestbookEntry);
  const field = lang === "mr" ? "messageMr" : "messageEn";
  await repository.updateOne(
    { _id: id },
    { $set: { [field]: translatedMessage } },
  );
}

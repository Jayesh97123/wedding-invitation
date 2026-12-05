import { AppDataSource } from "../config/database.js";
import {
  GuestbookEntry,
  type NewGuestbookEntry,
} from "../models/guestbook.model.js";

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

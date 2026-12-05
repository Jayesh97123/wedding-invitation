import { DataSource } from "typeorm";
import { GuestbookEntry } from "../models/guestbook.model.js";
import { Rsvp } from "../models/rsvp.model.js";

export const AppDataSource = new DataSource({
  type: "mongodb",
  url: process.env.MONGODB_URI,
  database: process.env.MONGODB_DB || "marriage_invitation",
  entities: [GuestbookEntry, Rsvp],
  synchronize: true,
});

export async function connectDatabase(): Promise<void> {
  if (!process.env.MONGODB_URI) {
    throw new Error(
      "Set MONGODB_URI in your .env file before starting the app.",
    );
  }

  if (!AppDataSource.isInitialized) {
    await AppDataSource.initialize();
  }
}

export async function closeDatabase(): Promise<void> {
  if (AppDataSource.isInitialized) {
    await AppDataSource.destroy();
  }
}

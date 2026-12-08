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

let connectionPromise: Promise<void> | null = null;

export async function connectDatabase(): Promise<void> {
  if (AppDataSource.isInitialized) {
    return;
  }

  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error(
      "Set MONGODB_URI in your environment before starting the app.",
    );
  }

  if (!connectionPromise) {
    AppDataSource.setOptions({
      url: mongoUri,
      database: process.env.MONGODB_DB || "marriage_invitation",
    });

    connectionPromise = AppDataSource.initialize()
      .then(() => undefined)
      .catch((error: unknown) => {
        connectionPromise = null;
        throw error;
      });
  }

  await connectionPromise;
}

export async function closeDatabase(): Promise<void> {
  if (AppDataSource.isInitialized) {
    await AppDataSource.destroy();
  }
}

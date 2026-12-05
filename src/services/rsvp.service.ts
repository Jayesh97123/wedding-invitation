import { AppDataSource } from "../config/database.js";
import { Rsvp, type NewRsvp } from "../models/rsvp.model.js";

export async function createRsvp(rsvp: NewRsvp): Promise<Rsvp> {
  const repository = AppDataSource.getMongoRepository(Rsvp);
  return repository.save(repository.create(rsvp));
}

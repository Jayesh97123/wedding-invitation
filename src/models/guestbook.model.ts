import { ObjectId } from "mongodb";
import { Column, Entity, ObjectIdColumn } from "typeorm";

@Entity("guestbook")
export class GuestbookEntry {
  @ObjectIdColumn()
  _id!: ObjectId;

  @Column("string")
  name!: string;

  @Column("string")
  message!: string;

  @Column("string", { nullable: true })
  messageMr?: string;

  @Column("string", { nullable: true })
  messageEn?: string;

  @Column("date")
  createdAt!: Date;
}

export type NewGuestbookEntry = Omit<GuestbookEntry, "_id">;

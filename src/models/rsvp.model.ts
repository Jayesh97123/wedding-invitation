import { ObjectId } from "mongodb";
import { Column, Entity, ObjectIdColumn } from "typeorm";

export type Attendance = "joyfully accepts" | "regretfully declines";

@Entity("rsvps")
export class Rsvp {
  @ObjectIdColumn()
  _id!: ObjectId;

  @Column("string")
  name!: string;

  @Column("string")
  attendance!: Attendance;

  @Column("number")
  guests!: number;

  @Column("string")
  dietary!: string;

  @Column("date")
  createdAt!: Date;
}

export type NewRsvp = Omit<Rsvp, "_id">;

import type { Request, Response } from "express";
import type { Attendance, NewRsvp } from "../models/rsvp.model.js";
import { createRsvp } from "../services/rsvp.service.js";

function readText(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

export async function postRsvp(request: Request, response: Response) {
  const name = readText(request.body?.name, 100);
  const attendance = request.body?.attendance;
  const guests = Number.parseInt(String(request.body?.guests), 10);
  const dietary = readText(request.body?.dietary, 500);
  const validAttendance: Attendance[] = [
    "joyfully accepts",
    "regretfully declines",
  ];

  if (
    !name ||
    !validAttendance.includes(attendance) ||
    !Number.isInteger(guests) ||
    guests < 1 ||
    guests > 4
  ) {
    response
      .status(400)
      .json({ error: "Please check your name, attendance, and guest count." });
    return;
  }

  const rsvp: NewRsvp = {
    name,
    attendance,
    guests,
    dietary,
    createdAt: new Date(),
  };

  await createRsvp(rsvp);

  response
    .status(201)
    .json({ ok: true, message: "Thank you. Your RSVP has been received." });
}

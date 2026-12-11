// Run 5 to 10 minutes BEFORE the evaluation slot: re-creates the rows that expire.
//   npm run prepare:slot
//  - U4: login lock (5 failed logins) that expires 15 minutes from now
//  - S1: U2's session made inactive (last activity 31 minutes ago). Log in as U2 in a browser FIRST.
//  - HOLD-F5: a Pending Payment hold on flight F5 (NA501), expires 10 minutes from now
import { NestFactory } from '@nestjs/core';
import { getConnectionToken } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';
import { AppModule } from '../../app.module';
import { EMAILS, assertEvalDatabase, model } from './eval-common';

async function prepare() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  const conn = app.get<Connection>(getConnectionToken());
  assertEvalDatabase(conn.db!.databaseName);
  const Users = model(app, 'User');
  const now = Date.now();

  // U4: locked for the next 15 minutes (ACC-05)
  await Users.updateOne({ email: EMAILS.U4 }, { $set: { failedLoginAttempts: 0, lockUntil: new Date(now + 15 * 60 * 1000) } });
  console.log(`U4 ${EMAILS.U4}: locked until ${new Date(now + 15 * 60 * 1000).toLocaleTimeString()}`);

  // S1: U2's last authenticated request was 31 minutes ago (ACC-06)
  await Users.updateOne({ email: EMAILS.U2 }, { $set: { lastActivityAt: new Date(now - 31 * 60 * 1000) } });
  console.log(`S1 ${EMAILS.U2}: last activity set to 31 minutes ago (the open U2 browser session is now inactive)`);

  // HOLD-F5: a 10-minute Pending Payment hold on F5 by U7 (seat taken while the hold lasts)
  const Flights = model(app, 'Flight');
  const FB = model(app, 'FlightBooking');
  const f5 = await Flights.findOne({ flightNumber: 'NA501' });
  const u7 = await Users.findOne({ email: EMAILS.U7 });
  if (!f5 || !u7) throw new Error('Run npm run seed:eval first (F5 or U7 is missing)');
  // remove an older hold from a previous run and give its seat back
  const old = await FB.find({ user: u7._id, 'segments.flight': f5._id, status: 'PENDING_PAYMENT' });
  for (const b of old) {
    await FB.deleteOne({ _id: b._id });
    await Flights.updateOne({ _id: f5._id, 'cabins.cabinClass': 'Economy' }, { $inc: { 'cabins.$.availableSeats': 1 } });
  }
  const price = f5.cabins.find((c: any) => c.cabinClass === 'Economy').price;
  await FB.create({
    _id: new Types.ObjectId(), user: u7._id, segments: [{ flight: f5._id, cabinClass: 'Economy', unitPrice: price }],
    passengers: [{ fullName: u7.name, dateOfBirth: new Date('1994-02-20'), passportNumber: 'A55512345', type: 'ADULT', extraBags: 0, extraBagWeightKg: 0 }],
    seats: 1, totalPrice: price, currency: 'EGP', status: 'PENDING_PAYMENT', holdExpiresAt: new Date(now + 10 * 60 * 1000),
  });
  await Flights.updateOne({ _id: f5._id, 'cabins.cabinClass': 'Economy' }, { $inc: { 'cabins.$.availableSeats': -1 } });
  console.log(`HOLD-F5: U7 hold on NA501 until ${new Date(now + 10 * 60 * 1000).toLocaleTimeString()}`);

  await app.close();
}

prepare()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('prepare:slot failed:', err);
    process.exit(1);
  });

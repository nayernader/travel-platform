// Final evaluation seed: creates every row of the TA's Seed List, relative to the evaluation date D.
//   npm run seed:eval -- 2026-12-16
// It first REMOVES all non-reference data of the evaluation database (users, bookings, posts...),
// so running it again is also the reset (npm run reset:eval -- 2026-12-16 does the same).
// Confirmed bookings are paid with real Stripe test PaymentIntents (card pm_card_visa).
import { NestFactory } from '@nestjs/core';
import { getConnectionToken } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { DateTime } from 'luxon';
import { Connection, Types } from 'mongoose';
import { join } from 'path';
import Stripe from 'stripe';
import { AppModule } from '../../app.module';
import { Role } from '../../common/enums/role.enum';
import { AIRPORTS, ATTRACTIONS, CITIES, COUNTRIES } from '../data/reference-data';
import {
  DAY_MS, EMAILS, EVAL_PASSWORD, assertEvalDatabase, day, dayStr, local, model, readEvalDate,
} from './eval-common';

const CURRENCY = 'EGP';
const oid = () => new Types.ObjectId();
const ZONE: Record<string, string> = Object.fromEntries(AIRPORTS.map((a) => [a._id, a.timezone]));

// Every collection the evaluation data lives in (reference data is kept)
const DATA_MODELS = [
  'User', 'Airline', 'Flight', 'FlightBooking', 'SeatClaim', 'Hotel', 'Room', 'RoomNight',
  'HotelBooking', 'Review', 'Payment', 'Refund', 'PolicyAcceptance', 'Itinerary', 'Post', 'Comment',
  'Report', 'AuditLog', 'Notification', 'ExchangeRate', 'Favourite',
];

const ref = (prefix: string) => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = `${prefix}-`;
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
};

export async function runEvalSeed(D: string) {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['error', 'warn'] });
  const conn = app.get<Connection>(getConnectionToken());
  const dbName = conn.db!.databaseName;
  assertEvalDatabase(dbName);
  console.log(`\nEvaluation seed for D = ${D} on database "${dbName}"\n`);

  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || !key.startsWith('sk_test_')) throw new Error('STRIPE_SECRET_KEY must be a Stripe TEST key (sk_test_...)');
  const stripe = new Stripe(key);

  const M = (n: string) => model(app, n);
  // Sets createdAt/updatedAt directly (Mongoose timestamps would overwrite them on create)
  const backdate = (name: string, _id: unknown, at: Date) =>
    M(name).collection.updateOne({ _id } as any, { $set: { createdAt: at, updatedAt: at } });
  const now = new Date();

  // ---------------------------------------------------------------- 0. wipe + reference data
  for (const name of DATA_MODELS) await M(name).deleteMany({});
  for (const [name, docs] of [
    ['Country', COUNTRIES], ['City', CITIES], ['Airport', AIRPORTS], ['Attraction', ATTRACTIONS],
  ] as const) {
    await M(name).bulkWrite(
      (docs as readonly { _id: string }[]).map(({ _id, ...rest }) => ({
        updateOne: { filter: { _id }, update: { $set: rest }, upsert: true },
      })),
    );
  }
  console.log('REF   reference data: countries, cities (with Luxor), airports (with LXR), attractions');

  // Images: copied into uploads/seed so the backend serves them at /uploads/seed/...
  const assets = join(process.cwd(), 'seed-assets');
  const uploads = join(process.cwd(), 'uploads', 'seed');
  mkdirSync(uploads, { recursive: true });
  const img = (file: string) => {
    copyFileSync(join(assets, 'images', file), join(uploads, file));
    return `/uploads/seed/${file}`;
  };
  // big.jpg (> 5 MB) for the upload-limit test: a valid JPEG padded after its end marker
  const big = join(assets, 'test-files', 'big.jpg');
  if (!existsSync(big)) {
    writeFileSync(big, Buffer.concat([readFileSync(join(assets, 'test-files', 'valid.jpg')), Buffer.alloc(5.5 * 1024 * 1024)]));
  }

  // ---------------------------------------------------------------- 1. accounts
  const hash = await bcrypt.hash(EVAL_PASSWORD, 10);
  const Users = M('User');
  const mkUser = (name: string, email: string, extra: Record<string, unknown> = {}) =>
    Users.create({
      name, email, passwordHash: hash, role: Role.USER, preferredCurrency: CURRENCY,
      consentAcceptedAt: now, emailVerified: true, lastActivityAt: now, ...extra,
    });

  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env');
  const A1 = await Users.create({
    name: 'Platform Admin', email: adminEmail, passwordHash: await bcrypt.hash(adminPassword, 10),
    role: Role.ADMIN, preferredCurrency: CURRENCY, consentAcceptedAt: now, emailVerified: true,
  });
  const U1 = await mkUser('Nour Main', EMAILS.U1);
  const U2 = await mkUser('Omar Second', EMAILS.U2);
  const U3 = await mkUser('Salma Suspended', EMAILS.U3, { status: 'suspended' });
  const U4 = await mkUser('Karim Locked', EMAILS.U4, {
    failedLoginAttempts: 0, lockUntil: new Date(Date.now() + 15 * 60 * 1000),
  });
  const U5 = await mkUser('Laila Disposable', EMAILS.U5);
  const U6 = await mkUser('Youssef Suspension', EMAILS.U6);
  const U7 = await mkUser('Mariam Reset', EMAILS.U7);
  // Extra travellers: authors of the Luxor search posts, reviewers and likers (not in the Seed List)
  const extra = [];
  for (let i = 1; i <= 8; i++) extra.push(await mkUser(`Traveller ${i}`, `traveller${i}@travel-eval.com`));
  console.log('A1-U7 accounts (+8 extra travellers for reviews, posts and likes)');

  // ---------------------------------------------------------------- 2. airlines + moderators
  const tiers = [
    { daysBefore: 7, refundPercent: 100 },
    { daysBefore: 3, refundPercent: 50 },
    { daysBefore: 1, refundPercent: 20 },
  ];
  const Airlines = M('Airline');
  const AL1 = await Airlines.create({
    name: 'Nile Air', code: 'NA', description: 'Domestic and regional flights from Cairo.', logoUrl: img('al1-logo.png'),
    isActive: true, cancellationPolicy: tiers, baggagePolicy: { pricePerExtraBag: 200, maxExtraBags: 2 },
  });
  const AL2 = await Airlines.create({
    name: 'Desert Wings', code: 'DW', logoUrl: img('al2-logo.png'), isActive: true, cancellationPolicy: tiers,
    baggagePolicy: { pricePerExtraBag: 250, maxExtraBags: 2 },
  });
  const AL4 = await Airlines.create({
    name: 'Red Sea Airways', code: 'RS', logoUrl: img('al4-logo.png'), isActive: true, cancellationPolicy: tiers,
    baggagePolicy: { pricePerExtraBag: 150, maxExtraBags: 1 },
  });
  const M1 = await mkUser('Nile Air Moderator', EMAILS.M1, { role: Role.AIRLINE_MODERATOR, providerId: AL1._id });
  const M2 = await mkUser('Desert Wings Moderator', EMAILS.M2, { role: Role.AIRLINE_MODERATOR, providerId: AL2._id });
  const M5 = await mkUser('Red Sea Moderator', EMAILS.M5, { role: Role.AIRLINE_MODERATOR, providerId: AL4._id });

  // ---------------------------------------------------------------- 3. flights
  const Flights = M('Flight');
  const cabin = (cabinClass: string, totalSeats: number, price: number, freeBags: number, kg: number, available = totalSeats) =>
    ({ cabinClass, totalSeats, availableSeats: available, price, freeBags, maxBagWeightKg: kg });
  const std = () => [cabin('Economy', 40, 1000, 1, 23), cabin('Business', 10, 2000, 2, 32)];
  const mkFlight = async (airline: any, flightNumber: string, from: string, to: string, n: number,
    dep: string, durationMin: number, cabins: any[], status = 'SCHEDULED') => {
    const d = local(D, n, dep, ZONE[from]);
    const a = d.plus({ minutes: durationMin }).setZone(ZONE[to]);
    return Flights.create({
      airline: airline._id, flightNumber, departureAirport: from, arrivalAirport: to,
      departureTimeUtc: d.toUTC().toJSDate(), arrivalTimeUtc: a.toUTC().toJSDate(),
      departureDate: d.toFormat('yyyy-LL-dd'), status, cabins,
    });
  };
  const F1 = await mkFlight(AL1, 'NA101', 'CAI', 'LXR', 5, '08:00', 65, std());
  const F2 = await mkFlight(AL1, 'NA102', 'LXR', 'CAI', 9, '18:00', 65, std());
  const F3 = await mkFlight(AL1, 'NA301', 'CAI', 'DXB', 12, '10:00', 210, [cabin('Economy', 1, 1500, 1, 23)]);
  const F4 = await mkFlight(AL1, 'NA401', 'CAI', 'LHR', 5, '09:00', 330, std());
  const F4b = await mkFlight(AL1, 'NA403', 'CAI', 'LHR', 6, '09:00', 330, std()); // BON-CHG alternative
  const F5 = await mkFlight(AL1, 'NA501', 'CAI', 'CDG', 10, '11:00', 300, std());
  const F6 = await mkFlight(AL1, 'NA601', 'CAI', 'FRA', -10, '07:00', 270, std(), 'DEPARTED');
  const F7 = await mkFlight(AL1, 'NA701', 'CAI', 'HND', 14, '22:00', 760, std());
  const F8 = await mkFlight(AL2, 'DW801', 'DXB', 'RUH', 6, '13:00', 120, std());
  const F9 = await mkFlight(AL4, 'RS901', 'CAI', 'RUH', 7, '15:00', 140, std());
  const F10 = await mkFlight(AL2, 'DW110', 'DXB', 'CAI', 5, '06:00', 215, std());
  const F11 = await mkFlight(AL2, 'DW111', 'CAI', 'DXB', 8, '20:00', 210, std());
  console.log('AL1, AL2, AL4 airlines with moderators M1, M2, M5; flights F1-F11 (+ NA403 for the change-booking bonus)');

  // ---------------------------------------------------------------- 4. payments helper (real Stripe)
  const Payments = M('Payment');
  const Policies = M('PolicyAcceptance');
  const payments: string[] = [];
  async function pay(user: any, bookingType: 'flight' | 'hotel', bookingId: Types.ObjectId, amount: number) {
    const intent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: CURRENCY.toLowerCase(),
      payment_method: 'pm_card_visa',
      confirm: true,
      automatic_payment_methods: { enabled: true, allow_redirects: 'never' },
      metadata: { bookingType, bookingId: String(bookingId), purpose: 'INITIAL_BOOKING', source: 'evaluation-seed' },
    });
    if (intent.status !== 'succeeded') throw new Error(`Stripe payment for ${bookingType} ${bookingId} is ${intent.status}`);
    await Payments.create({
      user: user._id, bookingType, bookingId, stripePaymentIntentId: intent.id, amount,
      currency: CURRENCY, status: 'SUCCEEDED', purpose: 'INITIAL_BOOKING',
    });
    await Policies.create({ user: user._id, bookingType, bookingId, acceptedAt: new Date() });
    payments.push(intent.id);
    return intent.id;
  }
  async function expiredIntent(user: any, bookingType: 'flight' | 'hotel', bookingId: Types.ObjectId, amount: number) {
    const intent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100), currency: CURRENCY.toLowerCase(),
      automatic_payment_methods: { enabled: true, allow_redirects: 'never' },
      metadata: { bookingType, bookingId: String(bookingId), purpose: 'INITIAL_BOOKING', source: 'evaluation-seed' },
    });
    await stripe.paymentIntents.cancel(intent.id);
    await Payments.create({
      user: user._id, bookingType, bookingId, stripePaymentIntentId: intent.id, amount,
      currency: CURRENCY, status: 'CANCELED', purpose: 'INITIAL_BOOKING', failureMessage: 'Hold expired',
    });
  }
  async function refund(user: any, bookingType: 'flight' | 'hotel', bookingId: Types.ObjectId, intentId: string, amount: number) {
    const r = await stripe.refunds.create({ payment_intent: intentId, amount: Math.round(amount * 100) });
    await M('Refund').create({
      user: user._id, bookingType, bookingId, amount, currency: CURRENCY, stripeRefundId: r.id,
      status: r.status === 'succeeded' ? 'REFUNDED' : 'PENDING', purpose: 'CANCELLATION',
    });
  }

  // ---------------------------------------------------------------- 5. flight bookings
  const FB = M('FlightBooking');
  const passenger = (fullName: string, passportNumber: string) =>
    ({ fullName, dateOfBirth: new Date('1995-04-12'), passportNumber, type: 'ADULT', extraBags: 0, extraBagWeightKg: 0 });
  const takeSeat = (flight: any, cabinClass = 'Economy', n = 1) =>
    Flights.updateOne({ _id: flight._id, 'cabins.cabinClass': cabinClass }, { $inc: { 'cabins.$.availableSeats': -n } });

  async function flightBooking(user: any, flight: any, status: string, opts: {
    cabinClass?: string; price?: number; createdAt?: Date; cancelledAt?: Date; refundPercent?: number; pay?: boolean;
  } = {}) {
    const cabinClass = opts.cabinClass ?? 'Economy';
    const price = opts.price ?? 1000;
    const _id = oid();
    const doc: any = {
      _id, user: user._id, segments: [{ flight: flight._id, cabinClass, unitPrice: price }],
      passengers: [passenger(user.name, `A${Math.floor(10000000 + Math.random() * 89999999)}`)],
      seats: 1, totalPrice: price, currency: CURRENCY, status,
    };
    let intentId: string | undefined;
    if (opts.pay !== false && status !== 'EXPIRED') {
      intentId = await pay(user, 'flight', _id, price);
      doc.paymentId = intentId;
      doc.reference = ref('FB');
    }
    if (status === 'CANCELLED') {
      doc.cancelledBy = 'USER'; doc.refundPercent = opts.refundPercent ?? 100; doc.cancelledAt = opts.cancelledAt ?? now;
    }
    if (status === 'EXPIRED') doc.holdExpiresAt = new Date(Date.now() - 60 * 60 * 1000);
    await FB.create(doc);
    if (status === 'CONFIRMED' || status === 'COMPLETED') await takeSeat(flight, cabinClass);
    return { _id, intentId, reference: doc.reference as string | undefined };
  }

  const FB1 = await flightBooking(U1, F4, 'CONFIRMED');
  const FB2 = await flightBooking(U1, F1, 'CANCELLED', { cancelledAt: new Date(Date.now() - 2 * DAY_MS) });
  await refund(U1, 'flight', FB2._id, FB2.intentId!, 1000); // STR: an earlier refund visible in Stripe
  const FB3 = await flightBooking(U2, F4, 'CONFIRMED'); // fallback: 1 adult Economy, 1,000
  const FB4 = await flightBooking(U6, F9, 'CONFIRMED');
  const FB5 = await flightBooking(U2, F5, 'CONFIRMED');
  const FB6 = await flightBooking(U1, F6, 'COMPLETED');
  const FB7 = await flightBooking(U2, F1, 'EXPIRED', { pay: false });
  await expiredIntent(U2, 'flight', FB7._id, 1000);
  console.log('FB1-FB7 flight bookings (real Stripe payments, FB2 refunded, FB7 expired with a cancelled PaymentIntent)');

  // ---------------------------------------------------------------- 6. hotels, rooms, moderators
  const Hotels = M('Hotel');
  const Rooms = M('Room');
  const H1 = await Hotels.create({
    name: 'Nile View Hotel', address: '12 Corniche El Nil, Garden City', city: 'cairo', country: 'EG',
    description: 'A riverside hotel in central Cairo with views of the Nile.',
    photos: [img('hotel-h1-1.jpg'), img('hotel-h1-2.jpg'), img('hotel-h1-3.jpg')], starClass: 4,
    amenities: ['WiFi', 'Pool', 'Gym', 'Breakfast', 'Spa'], checkInTime: '14:00', checkOutTime: '12:00',
    cancellationPolicy: tiers, isActive: true,
  });
  const H2 = await Hotels.create({
    name: 'Garden City Inn', address: '5 Kasr El Ainy Street', city: 'cairo', country: 'EG',
    description: 'A small, quiet hotel close to downtown.', photos: [img('hotel-h2-1.jpg')], starClass: 3,
    amenities: ['WiFi', 'Breakfast'], checkInTime: '14:00', checkOutTime: '12:00', cancellationPolicy: tiers, isActive: true,
  });
  const H4 = await Hotels.create({
    name: 'Luxor Temple Lodge', address: '3 Corniche El Nil, Luxor', city: 'luxor', country: 'EG',
    description: 'Walking distance from Luxor Temple.', photos: [img('hotel-h4-1.jpg')], starClass: 3,
    amenities: ['WiFi', 'Pool'], checkInTime: '14:00', checkOutTime: '12:00', cancellationPolicy: tiers, isActive: true,
  });
  const M3 = await mkUser('Nile View Moderator', EMAILS.M3, { role: Role.HOTEL_MODERATOR, providerId: H1._id });
  const M4 = await mkUser('Garden City Moderator', EMAILS.M4, { role: Role.HOTEL_MODERATOR, providerId: H2._id });

  const range = (a: number, b: number) => ({ start: day(D, a), end: day(D, b) });
  const mkRoom = (hotel: any, roomNumber: string, pricePerNight: number, extra: Record<string, unknown> = {}) =>
    Rooms.create({
      hotel: hotel._id, roomNumber, type: 'Double', beds: 1, maxOccupancy: 2, pricePerNight, isActive: true,
      availableRanges: [range(1, 31)], blockedRanges: [], ...extra,
    });
  const R1 = await mkRoom(H1, '101', 1000);
  const R2 = await mkRoom(H1, '102', 1500);
  const R3 = await mkRoom(H1, '103', 1200);
  const R4 = await mkRoom(H1, '104', 1100);
  await mkRoom(H1, '105', 1300, { blockedRanges: [range(5, 9)] }); // R5: blocked D+5 to D+8
  await mkRoom(H1, '106', 2000); // R6: never reserved, deletable
  const R7 = await mkRoom(H1, '107', 2000); // R7: has a past reservation (HB1)
  const R8 = await mkRoom(H1, '108', 900);
  await mkRoom(H2, '201', 800, { availableRanges: [range(1, 31)] });
  await mkRoom(H2, '202', 800, { availableRanges: [range(1, 31)] });
  await mkRoom(H4, 'L1', 1100, { availableRanges: [range(1, 31)] });
  await mkRoom(H4, 'L2', 1400, { availableRanges: [range(1, 31)] });

  // ---------------------------------------------------------------- 7. hotel bookings
  const HB = M('HotelBooking');
  const Nights = M('RoomNight');
  async function hotelBooking(user: any, hotel: any, room: any, from: Date, to: Date, status: string, opts: {
    pay?: boolean; cancelledAt?: Date; refundPercent?: number;
  } = {}) {
    const nights = Math.round((to.getTime() - from.getTime()) / DAY_MS);
    const totalPrice = nights * room.pricePerNight;
    const _id = oid();
    const doc: any = {
      _id, user: user._id, hotel: hotel._id, rooms: [{ room: room._id, pricePerNight: room.pricePerNight, adults: 2, childAges: [] }],
      checkIn: from, checkOut: to, nights, totalPrice, currency: CURRENCY, status,
    };
    let intentId: string | undefined;
    if (opts.pay !== false && status !== 'EXPIRED') {
      intentId = await pay(user, 'hotel', _id, totalPrice);
      doc.paymentId = intentId;
      doc.reference = ref('HB');
    }
    if (status === 'CANCELLED') {
      doc.cancelledBy = 'USER'; doc.refundPercent = opts.refundPercent ?? 100; doc.cancelledAt = opts.cancelledAt ?? now;
    }
    if (status === 'EXPIRED') doc.holdExpiresAt = new Date(Date.now() - 60 * 60 * 1000);
    await HB.create(doc);
    if (status === 'CONFIRMED' || status === 'COMPLETED') {
      const docs = [];
      for (let d = new Date(from); d < to; d = new Date(d.getTime() + DAY_MS)) docs.push({ room: room._id, date: d, booking: _id });
      await Nights.insertMany(docs);
    }
    return { _id, intentId, totalPrice };
  }

  // Completed stays for the reviews (R7, past dates, a different user each) - RV1
  const Reviews = M('Review');
  const reviewers = [U2, U3, U5, U6, U7, ...extra.slice(0, 6)];
  const ratings = [5, 4, 5, 3, 4, 5, 4, 2, 5, 4, 3];
  const comments = [
    'Lovely view of the Nile and very friendly staff.', 'Clean rooms, good breakfast.', 'Perfect location for walking around downtown.',
    'Nice hotel but the pool was busy.', 'Comfortable beds and quiet at night.', 'Best stay of our Cairo trip!',
    'Great spa, a bit pricey.', 'The room was smaller than expected.', 'Excellent service from check-in to check-out.',
    'Good value for money.', 'Average breakfast, great view.',
  ];
  const reviewIds: Types.ObjectId[] = [];
  for (let i = 0; i < reviewers.length; i++) {
    const out = day(D, -20 - i * 8);
    const inn = new Date(out.getTime() - 2 * DAY_MS);
    const b = await hotelBooking(reviewers[i], H1, R7, inn, out, 'COMPLETED');
    const r = await Reviews.create({
      user: reviewers[i]._id, hotel: H1._id, booking: b._id, rating: ratings[i], comment: comments[i], hidden: false,
    });
    await backdate('Review', r._id, new Date(out.getTime() + DAY_MS));
    await backdate('HotelBooking', b._id, new Date(inn.getTime() - 14 * DAY_MS));
    reviewIds.push(r._id);
  }
  const avg = ratings.reduce((s, r) => s + r, 0) / ratings.length;
  await Hotels.updateOne({ _id: H1._id }, { ratingAverage: Math.round(avg * 10) / 10, ratingCount: ratings.length });

  const HB1 = await hotelBooking(U1, H1, R7, day(D, -6), day(D, -4), 'COMPLETED'); // no review yet
  const HB2 = await hotelBooking(U1, H1, R1, day(D, 20), day(D, 22), 'CONFIRMED'); // protected
  const HB3 = await hotelBooking(U2, H1, R3, day(D, 12), day(D, 14), 'EXPIRED', { pay: false });
  await expiredIntent(U2, 'hotel', HB3._id, HB3.totalPrice);
  const HB4 = await hotelBooking(U2, H1, R8, day(D, 5), day(D, 6), 'CONFIRMED'); // 900, fallback
  const HB5 = await hotelBooking(U2, H1, R4, day(D, 6), day(D, 7), 'CONFIRMED'); // conflict
  const HB6 = await hotelBooking(U1, H2, { _id: (await Rooms.findOne({ hotel: H2._id }))!._id, pricePerNight: 800 },
    day(D, 25), day(D, 26), 'CANCELLED', { cancelledAt: new Date(Date.now() - DAY_MS) });
  await refund(U1, 'hotel', HB6._id, HB6.intentId!, HB6.totalPrice);
  console.log('H1, H2, H4 hotels with moderators M3, M4; rooms R1-R8; HB1-HB6; 11 reviews on H1 (RV1)');

  // ---------------------------------------------------------------- 8. itineraries
  const Itin = M('Itinerary');
  const act = (name: string, cost?: number, costCurrency = CURRENCY, images: string[] = [], time?: string) =>
    ({ _id: oid(), name, description: `${name} - planned visit.`, time, cost, costCurrency, images: images.map((url) => ({ _id: oid(), url })) });
  const mkDay = (dayNumber: number, city: string, activities: any[] = [], budgetEntries: any[] = [], transports: any[] = [], notes?: string) =>
    ({ _id: oid(), dayNumber, city, notes, activities, budgetEntries, transports });
  const budget = (category: string, amount: number, currency = CURRENCY, note?: string) => ({ _id: oid(), category, amount, currency, note });

  const I1 = await Itin.create({
    user: U1._id, title: 'Egypt Highlights', countries: ['EG'], startDate: day(D, 5), visibility: 'PRIVATE',
    days: [
      mkDay(1, 'cairo', [act('Egyptian Museum', 500, CURRENCY, [], '10:00')], [], [], 'Arrive and explore downtown.'),
      mkDay(2, 'cairo', [act('Giza Pyramids and Sphinx', 700, CURRENCY, [], '08:00')], [], [], 'Early start for the pyramids.'),
      mkDay(3, 'luxor', [act('Karnak Temple', 600, CURRENCY, [], '09:00')], [], [], 'Fly to Luxor in the morning.'),
      mkDay(4, 'luxor', [act('Valley of the Kings', 800, CURRENCY, [], '07:30')], [], [], 'West bank tour.'),
    ],
  });
  const I2 = await Itin.create({
    user: U1._id, title: 'Nile Dreams: Cairo to Luxor', countries: ['EG'], startDate: day(D, 15), visibility: 'PUBLIC',
    days: [
      mkDay(1, 'cairo', [act('Felucca ride on the Nile', 300, CURRENCY, [img('activity-1.jpg')])], [budget('food', 400), budget('accommodation', 1800)]),
      mkDay(2, 'cairo', [act('Khan El Khalili bazaar', 200, CURRENCY, [img('activity-2.jpg')])], [budget('food', 350), budget('transport', 150)]),
      mkDay(3, 'luxor', [act('Luxor Temple at night', 400, CURRENCY, [img('activity-3.jpg')])], [budget('food', 300)],
        [{ _id: oid(), mode: 'Train', fromCity: 'cairo', toCity: 'luxor', amount: 900, currency: CURRENCY }]),
      mkDay(4, 'luxor', [act('Hot air balloon', 2500)], [budget('food', 300)]),
      mkDay(5, 'luxor', [act('Nile cruise lunch', 600)], [budget('food', 250)]),
    ],
  });
  const cycle = ['cairo', 'luxor', 'dubai', 'riyadh', 'paris', 'frankfurt', 'london', 'new_york', 'tokyo'];
  const sixty = Array.from({ length: 60 }, (_, i) => mkDay(i + 1, cycle[Math.floor(i / 7) % cycle.length], [act(`Day ${i + 1} sightseeing`)]));
  const I3 = await Itin.create({
    user: U1._id, title: 'Sixty Days Around the World', countries: ['EG', 'AE', 'SA', 'FR', 'DE', 'GB', 'US', 'JP'],
    startDate: day(D, 30), visibility: 'PUBLIC', days: sixty,
  });
  const I3c = await Itin.create({
    user: U2._id, title: 'Sixty Days Around the World', countries: I3.countries, startDate: day(D, 30), visibility: 'PRIVATE',
    originalAuthor: U1._id, days: sixty.map((d) => ({ ...d, _id: oid(), activities: d.activities.map((a: any) => ({ ...a, _id: oid() })) })),
  });
  const I4 = await Itin.create({
    user: U1._id, title: 'Budget Trip to Luxor', countries: ['EG'], startDate: day(D, 40), visibility: 'PRIVATE',
    days: [
      mkDay(1, 'cairo', [act('Karnak sound and light show', 700)], [budget('food', 500), budget('accommodation', 2000), budget('transport', 300)],
        [{ _id: oid(), mode: 'Flight', fromCity: 'cairo', toCity: 'luxor', amount: 1000, currency: CURRENCY }]),
    ],
  }); // total 500 + 2000 + 300 + 700 + 1000 = 4,500 EGP
  const I5 = await Itin.create({
    user: U1._id, title: 'Mixed Currency Weekend', countries: ['EG'], startDate: day(D, 50), visibility: 'PRIVATE',
    days: [mkDay(1, 'cairo', [act('Desert safari', 50, 'USD')], [budget('food', 1000)])],
  });
  const I6 = await Itin.create({
    user: U5._id, title: 'Weekend in Dubai', countries: ['AE'], startDate: day(D, 20), visibility: 'PUBLIC',
    days: [mkDay(1, 'dubai', [act('Burj Khalifa Observation Deck', 600)]), mkDay(2, 'dubai', [act('Desert dunes', 900)])],
  });
  const I7 = await Itin.create({
    user: U2._id, title: 'Riyadh City Break', countries: ['SA'], startDate: day(D, 25), visibility: 'PUBLIC',
    days: [mkDay(1, 'riyadh', [act('Kingdom Centre Sky Bridge', 300)]), mkDay(2, 'riyadh', [act('Diriyah walk', 0)])],
  });
  console.log('I1-I7 itineraries (I3 has exactly 60 days, I3c is U2\'s clone, I4 totals 4,500 EGP, I5 mixes EGP and USD)');

  // ---------------------------------------------------------------- 9. FX rates cached for today (FX1)
  await M('ExchangeRate').create({
    base: CURRENCY,
    rates: { EGP: 1, USD: 0.0204, EUR: 0.0188, GBP: 0.0161, AED: 0.0749, SAR: 0.0765, JPY: 3.14 },
    rateDate: new Date().toISOString().slice(0, 10), fetchedAt: new Date(),
  });

  // ---------------------------------------------------------------- 10. blog
  const Posts = M('Post');
  const Comments = M('Comment');
  const body = (topic: string) =>
    `${topic}\n\nWe spent a wonderful time exploring the sights, trying local food and meeting friendly people. ` +
    'Here are our tips: go early in the morning, carry water, and book tickets online when you can.';
  const P1 = await Posts.create({ author: U1._id, title: 'My Aswan plans (draft)', body: body('Planning a trip south.'),
    tags: ['aswan', 'planning'], images: [img('post-1.jpg')], status: 'DRAFT' });
  const P2 = await Posts.create({ author: U1._id, title: 'Sailing the Nile in five days', body: body('A felucca and a cruise on the Nile.'),
    tags: ['egypt', 'nile'], images: [img('post-2.jpg'), img('post-3.jpg')], status: 'PUBLISHED', likes: [U2._id] });
  const P3 = await Posts.create({ author: U2._id, title: 'First time in Dubai', body: body('Skyscrapers and souks.'),
    tags: ['dubai'], images: [img('post-4.jpg')], status: 'PUBLISHED' });
  const C1 = await Comments.create({ post: P2._id, author: U2._id, text: 'Great tips, thanks for sharing!' });
  const C2 = await Comments.create({ post: P2._id, author: U6._id, text: 'This is spam, visit my page for cheap tickets!!!' });
  const C3 = await Comments.create({ post: P2._id, author: U7._id, text: 'Buy followers here: totally-not-spam.example' });
  await Comments.create({ post: P2._id, author: U5._id, text: 'We did the same trip last year, loved it.' });
  await Posts.updateOne({ _id: P2._id }, { commentCount: 4 });

  // P4-P14: 11 published "Luxor" posts by different users, distinct scores (likes + comments),
  // P13 and P14 have the same score but different dates
  const authors = [U2, U3, U5, U6, U7, ...extra.slice(0, 6)];
  const scores = [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 3];
  const pool = [U1, U2, U3, U5, U6, U7, ...extra];
  const searchPosts: any[] = [];
  for (let i = 0; i < 11; i++) {
    const author = authors[i];
    const score = scores[i];
    const others = pool.filter((u) => String(u._id) !== String(author._id));
    const nLikes = Math.ceil(score / 2);
    const nComments = score - nLikes;
    const created = new Date(Date.now() - (30 - i * 2) * DAY_MS);
    const p = await Posts.create({
      author: author._id, title: `Luxor diary ${i + 4}: ${['temples', 'balloons', 'west bank', 'markets', 'Nile sunset', 'museums', 'food', 'tombs', 'felucca', 'night walk', 'hidden gems'][i]}`,
      body: body(`Our days in Luxor, part ${i + 4}.`), tags: ['luxor', 'egypt'], images: [], status: 'PUBLISHED',
      likes: others.slice(0, nLikes).map((u) => u._id), commentCount: nComments,
    });
    await backdate('Post', p._id, created);
    for (let c = 0; c < nComments; c++) {
      await Comments.create({ post: p._id, author: others[(nLikes + c) % others.length]._id, text: `Luxor is amazing (${c + 1})` });
    }
    searchPosts.push(p);
  }
  const [P4, P5, P6] = searchPosts;
  const P15 = await Posts.create({ author: U5._id, title: 'Packing light for Egypt', body: body('What to bring.'),
    tags: ['egypt', 'tips'], images: [], status: 'PUBLISHED' });
  console.log('P1-P15 posts, comments C1-C3, like L1 (P4-P14 are the Luxor search set)');

  // ---------------------------------------------------------------- 11. reports, audit log, notifications, favourites
  const Reports = M('Report');
  await Reports.create({ reporter: U2._id, targetType: 'post', targetId: P5._id, reason: 'Misleading prices in this post.' });
  await Reports.create({ reporter: U7._id, targetType: 'comment', targetId: C2._id, reason: 'This comment is spam.' });
  await Reports.create({ reporter: U6._id, targetType: 'review', targetId: reviewIds[7], reason: 'Offensive review language.' });
  await Reports.create({ reporter: U1._id, targetType: 'itinerary', targetId: I7._id, reason: 'Copied content from another site.' });

  const Audit = M('AuditLog');
  for (const [i, m] of [M1, M2, M3, M4, M5].entries()) {
    const log = await Audit.create({
      actorId: A1._id, action: 'MODERATOR_CREATED', targetType: 'user', targetId: String(m._id),
      details: { email: m.email, role: m.role, providerId: String(m.providerId) },
    });
    await Audit.collection.updateOne({ _id: log._id }, { $set: { createdAt: new Date(Date.now() - (10 - i) * DAY_MS) } });
  }
  const susp = await Audit.create({ actorId: A1._id, action: 'USER_SUSPENDED', targetType: 'user', targetId: String(U3._id),
    details: { email: U3.email } });
  await Audit.collection.updateOne({ _id: susp._id }, { $set: { createdAt: new Date(Date.now() - 3 * DAY_MS) } });

  const Notes = M('Notification');
  await Notes.create({ userId: U1._id, type: 'BOOKING_CONFIRMED', read: false,
    message: `Your flight booking ${FB1.reference} is confirmed: NA401 CAI -> LHR. Total paid: 1000 ${CURRENCY}.`, data: { bookingId: String(FB1._id) } });
  await Notes.create({ userId: U1._id, type: 'REFUND_PROCESSED', read: false,
    message: `Your flight booking ${FB2.reference} was cancelled. Refund: 1000 ${CURRENCY} (100%).`, data: { bookingId: String(FB2._id) } });
  await Notes.create({ userId: U1._id, type: 'FLIGHT_SCHEDULE_CHANGED', read: false,
    message: 'The schedule of flight NA401 (CAI -> LHR) changed. Please check your booking.', data: { bookingId: String(FB1._id) } });

  await M('Favourite').create({ user: U1._id, type: 'hotel', item: H1._id });

  // ---------------------------------------------------------------- summary
  const f7dep = DateTime.fromJSDate(F7.departureTimeUtc);
  const f7arr = DateTime.fromJSDate(F7.arrivalTimeUtc);
  console.log('\n================ SUMMARY FOR THE EVALUATOR ================');
  console.log(`D = ${D}.  All amounts in ${CURRENCY}.  Password of every seeded account: ${EVAL_PASSWORD} (admin: ADMIN_PASSWORD)`);
  console.table([
    ['A1', 'admin', adminEmail], ['U1', 'traveler (main)', EMAILS.U1], ['U2', 'traveler (second)', EMAILS.U2],
    ['U3', 'suspended', EMAILS.U3], ['U4', 'locked (re-apply)', EMAILS.U4], ['U5', 'disposable', EMAILS.U5],
    ['U6', 'for suspension', EMAILS.U6], ['U7', 'for admin reset', EMAILS.U7], ['M1', 'airline mod AL1 Nile Air', EMAILS.M1],
    ['M2', 'airline mod AL2 Desert Wings', EMAILS.M2], ['M3', 'hotel mod H1 Nile View', EMAILS.M3],
    ['M4', 'hotel mod H2 Garden City', EMAILS.M4], ['M5', 'airline mod AL4 Red Sea', EMAILS.M5],
  ].map(([id, role, email]) => ({ id, role, email })));
  console.log(`F1 NA101 CAI->LXR ${dayStr(D, 5)} 08:00 Cairo | F2 NA102 LXR->CAI ${dayStr(D, 9)} 18:00 | F3 NA301 CAI->DXB ${dayStr(D, 12)} (1 seat)`);
  console.log(`F4 NA401 CAI->LHR ${dayStr(D, 5)} | F5 NA501 CAI->CDG ${dayStr(D, 10)} | F6 NA601 CAI->FRA ${dayStr(D, -10)} (departed)`);
  console.log(`F7 NA701 CAI->HND: departs ${f7dep.setZone('Africa/Cairo').toFormat('yyyy-LL-dd HH:mm')} Cairo = ${f7dep.toUTC().toFormat('yyyy-LL-dd HH:mm')} UTC; ` +
    `arrives ${f7arr.setZone('Asia/Tokyo').toFormat('yyyy-LL-dd HH:mm')} Tokyo = ${f7arr.toUTC().toFormat('yyyy-LL-dd HH:mm')} UTC`);
  console.log(`F8 DW801 DXB->RUH | F9 RS901 CAI->RUH ${dayStr(D, 7)} | F10 DW110 DXB->CAI ${dayStr(D, 5)} | F11 DW111 CAI->DXB ${dayStr(D, 8)} | change-booking alternative NA403 CAI->LHR ${dayStr(D, 6)}`);
  console.log(`EMPTY search: CAI -> JFK on ${dayStr(D, 3)} (there are no flights to JFK at all)`);
  console.log(`References: FB1 ${FB1.reference}, FB3 ${FB3.reference}, FB4 ${FB4.reference}, FB5 ${FB5.reference}`);
  console.log(`Stripe: ${payments.length} real test payments, 2 refunds, 2 cancelled PaymentIntents`);
  console.log('Then run, right before the slot: npm run prepare:slot');
  console.log('=============================================================\n');

  void [R2, HB1, HB2, HB4, HB5, I1, I2, I3c, I4, I5, I6, P1, P3, P4, P6, P15, C1, C3, F2, F3, F4b, F8, F10, F11, M1, M2, M4, U4];
  await app.close();
}

if (require.main === module) {
  runEvalSeed(readEvalDate())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Evaluation seed failed:', err);
      process.exit(1);
    });
}

import '../src/config/env.js';
import mongoose, { Types } from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from '../src/models/User.js';
import { Activity } from '../src/models/Activity.js';
import { Goal } from '../src/models/Goal.js';
import { getWeekBounds, addDays } from '../src/utils/dates.js';
import { recomputeHighlights } from '../src/utils/highlight.js';
import { computeProgress } from '../src/utils/progress.js';
import { SPORTS, type SportType } from '../src/types/index.js';
import { generateRoute } from '../src/utils/route.js';
import { UPLOADS_DIR } from '../src/utils/uploads.js';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const AVATAR_COLORS = ['#FC4C02', '#2563EB', '#15803D', '#9333EA', '#BE185D'];

interface SeedActivity {
  type: SportType;
  title: string;
  distanceKm: number;
  durationMin: number;
  date: Date;
  notes?: string;
  // File in server/seed/photos, copied into uploads and attached as the activity photo.
  photo?: string;
}

async function main(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    console.error('Refusing to seed: NODE_ENV is production.');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/stridesync_dev');
  const dbName = mongoose.connection.name;
  if (!dbName.endsWith('_dev')) {
    console.error(`Refusing to seed: connected database "${dbName}" does not end with "_dev".`);
    await mongoose.disconnect();
    process.exit(1);
  }

  const now = new Date();
  const { start: weekStart } = getWeekBounds(now);
  const elapsedMs = now.getTime() - weekStart.getTime();

  // Current-week activity at a fixed fraction of the time elapsed so far: always in the past.
  const thisWeek = (fraction: number): Date => new Date(weekStart.getTime() + fraction * elapsedMs);
  // Past-week activity: weeksAgo >= 1, day 0 = Monday.
  const past = (weeksAgo: number, day: number, hour: number, minute = 0): Date => {
    const d = addDays(weekStart, -7 * weeksAgo + day);
    d.setHours(hour, minute, 0, 0);
    return d;
  };

  await Promise.all([User.deleteMany({}), Activity.deleteMany({}), Goal.deleteMany({})]);
  for (const file of fs.readdirSync(UPLOADS_DIR)) {
    if (file !== '.gitkeep') fs.rmSync(path.join(UPLOADS_DIR, file), { force: true });
  }

  const passwordHash = await bcrypt.hash('password123', 10);
  const people = ['Priya Sharma', 'Rahul Verma', 'Ananya Iyer', 'Arjun Mehta', 'Meera Nair'];
  const users = await User.insertMany(
    people.map((name, i) => ({
      name,
      email: `${name.split(' ')[0].toLowerCase()}@demo.com`,
      passwordHash,
      avatarColor: AVATAR_COLORS[i],
    }))
  );
  const [priya, rahul, ananya, arjun, meera] = users;

  await User.updateOne({ _id: priya._id }, { following: [rahul._id, ananya._id, arjun._id] });
  for (const u of [rahul, ananya, arjun, meera]) {
    await User.updateOne({ _id: u._id }, { following: [priya._id] });
  }

  const run = (km: number, min: number, date: Date, title: string, notes = ''): SeedActivity => ({
    type: 'run', distanceKm: km, durationMin: min, date, title, notes,
  });

  // Priya: weekly run totals (oldest to newest) 14, 18, 21, 16, 15, 22, 20; this week 12.
  // Longest run 7.5 km; fastest pace 6 km in 32 min = 5:20 /km.
  const priyaActivities: SeedActivity[] = [
    run(5, 31, past(7, 1, 6, 30), 'Morning Run'),
    run(4, 26, past(7, 3, 6, 45), 'Recovery Jog'),
    run(5, 32, past(7, 6, 7), 'Sunday Run'),
    run(6, 38, past(6, 0, 6, 30), 'Morning Run'),
    run(5, 31, past(6, 2, 18, 30), 'Evening Run'),
    run(7, 45, past(6, 5, 7), 'Weekend Long Run'),
    run(7, 44, past(5, 1, 6, 30), 'Morning Run'),
    run(7, 45, past(5, 3, 18, 45), 'Evening Run'),
    run(7, 43, past(5, 6, 6, 30), 'Sunday Run'),
    run(6, 32, past(4, 1, 6, 15), 'Tempo Run', 'Felt fast today, new pace PB.'),
    run(5, 30, past(4, 3, 18, 30), 'Evening Run'),
    run(5, 31, past(4, 5, 7), 'Easy Run'),
    run(4, 25, past(3, 0, 6, 30), 'Recovery Jog'),
    run(5, 31, past(3, 2, 18, 30), 'Evening Run'),
    run(6, 38, past(3, 6, 7), 'Sunday Run'),
    run(7.5, 48, past(2, 6, 6, 30), 'Sunday Long Run', 'Longest run so far!'),
    run(7, 44, past(2, 1, 6, 30), 'Morning Run'),
    run(4, 24, past(2, 3, 18, 30), 'Interval Session'),
    run(3.5, 23, past(2, 4, 7), 'Recovery Jog'),
    run(7, 43, past(1, 1, 6, 30), 'Morning Run'),
    run(6, 36, past(1, 3, 18, 30), 'Evening Run'),
    run(7, 44, past(1, 6, 7), 'Sunday Run'),
    { type: 'ride', distanceKm: 35, durationMin: 95, date: past(4, 6, 6), title: 'Sunday Ride' },
    { type: 'ride', distanceKm: 48, durationMin: 120, date: past(3, 5, 6), title: 'Saturday Ride' },
    { type: 'ride', distanceKm: 52, durationMin: 125, date: past(2, 5, 6), title: 'Sunday Long Ride' },
    { type: 'ride', distanceKm: 40, durationMin: 100, date: past(1, 5, 6), title: 'Saturday Ride' },
    { type: 'walk', distanceKm: 2.4, durationMin: 30, date: past(1, 2, 13), title: 'Lunch Walk' },
    run(5, 32, thisWeek(0.25), 'Morning Run'),
    { type: 'ride', distanceKm: 22, durationMin: 58, date: thisWeek(0.55), title: 'Evening Ride' },
    run(7, 45, thisWeek(0.8), 'Steady Run', 'Legs felt good, kept it conversational.'),
  ];

  const others: Array<[Types.ObjectId, SeedActivity[]]> = [
    [rahul._id, [
      run(10, 55, past(3, 1, 6), 'Morning Run'),
      run(8, 44, past(3, 4, 6), 'Tempo Run'),
      run(12, 66, past(2, 2, 6), 'Tempo Run'),
      run(15, 86, past(2, 6, 6), 'Long Run'),
      run(10, 54, past(1, 1, 6), 'Morning Run'),
      run(6, 36, past(1, 4, 6), 'Recovery Jog'),
      { type: 'ride', distanceKm: 1.6, durationMin: 7, date: thisWeek(0.15), title: 'Commute to Office' },
      run(21.1, 118, thisWeek(0.7), 'Half Marathon — Lodhi Garden', 'First half marathon done! Humid but worth it.'),
      { type: 'walk', distanceKm: 1.1, durationMin: 14, date: thisWeek(0.9), title: 'Evening Stroll' },
    ]],
    [ananya._id, [
      { type: 'ride', distanceKm: 30, durationMin: 80, date: past(3, 5, 6), title: 'Morning Ride' },
      { type: 'ride', distanceKm: 45, durationMin: 115, date: past(2, 5, 6), title: 'Saturday Ride' },
      { type: 'swim', distanceKm: 1.5, durationMin: 40, date: past(1, 2, 7), title: 'Pool Session' },
      { type: 'ride', distanceKm: 60, durationMin: 165, date: past(1, 6, 6), title: 'Sunday Long Ride', notes: 'Nandi Hills loop, great weather.', photo: 'road-cyclists.jpg' },
      { type: 'ride', distanceKm: 1.2, durationMin: 5, date: thisWeek(0.1), title: 'Commute Ride' },
      { type: 'ride', distanceKm: 1.8, durationMin: 7, date: thisWeek(0.45), title: 'Commute Ride' },
      { type: 'ride', distanceKm: 25, durationMin: 65, date: thisWeek(0.6), title: 'Morning Ride' },
    ]],
    [arjun._id, [
      { type: 'hike', distanceKm: 9.2, durationMin: 190, date: past(2, 6, 7), title: 'Sinhagad Fort Hike' },
      { type: 'walk', distanceKm: 1.2, durationMin: 16, date: past(1, 2, 13), title: 'Lunch Walk' },
      run(5, 33, past(1, 4, 6, 30), 'Morning Run'),
      { type: 'walk', distanceKm: 0.8, durationMin: 12, date: thisWeek(0.35), title: 'Lunch Walk' },
      { type: 'walk', distanceKm: 3.5, durationMin: 42, date: thisWeek(0.5), title: 'Evening Walk' },
    ]],
    [meera._id, [
      run(8, 46, past(2, 3, 6), 'Morning Run'),
      { ...run(10, 58, past(1, 6, 6), 'Sunday Long Run', 'Drills with the run club first, then 10 easy.'), photo: 'group-training.jpg' },
      run(5, 29, thisWeek(0.4), 'Morning Run'),
      { type: 'walk', distanceKm: 1.4, durationMin: 18, date: thisWeek(0.65), title: 'Lunch Walk' },
    ]],
  ];

  const docs = [
    ...priyaActivities.map((a) => ({ ...a, userId: priya._id })),
    ...others.flatMap(([userId, list]) => list.map((a) => ({ ...a, userId }))),
  ];
  const photoDir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'photos');
  await Activity.insertMany(
    docs.map(({ photo, ...d }, i) => {
      let photoUrl: string | null = null;
      if (photo) {
        const name = `seed-${i}-${photo}`;
        fs.copyFileSync(path.join(photoDir, photo), path.join(UPLOADS_DIR, name));
        photoUrl = `/uploads/${name}`;
      }
      return { ...d, photoUrl, route: generateRoute(i + 1, d.type) };
    })
  );

  // Kudos: each user Priya follows gives kudos to her two most recent activities.
  const priyaRecent = await Activity.find({ userId: priya._id }).sort({ date: -1 }).limit(2).select('_id');
  await Activity.updateMany(
    { _id: { $in: priyaRecent.map((a) => a._id) } },
    { $set: { kudos: [rahul._id, ananya._id, arjun._id] } }
  );
  await Activity.updateOne(
    { userId: rahul._id, distanceKm: 21.1 },
    { $set: { kudos: [ananya._id, arjun._id, meera._id] } }
  );
  await Activity.updateOne(
    { userId: ananya._id, distanceKm: 60 },
    { $set: { kudos: [priya._id, rahul._id] } }
  );

  // Goals in creation order: Run is primary (oldest active).
  await Goal.create({ userId: priya._id, type: 'run', targetKm: 20 });
  await Goal.create({ userId: priya._id, type: 'ride', targetKm: 50 });

  for (const u of users) {
    for (const type of SPORTS) await recomputeHighlights(u._id, type);
  }

  const progress = await computeProgress(String(priya._id));
  console.log(`Seeded ${users.length} users and ${docs.length} activities into "${dbName}".`);
  console.log('Demo login: priya@demo.com / password123 (all users share password123)');
  for (const g of progress.goals) {
    console.log(`  ${g.type} goal: ${g.doneKm.toFixed(1)} / ${g.targetKm} km (${g.percent}%), streak ${g.streak}, history ${g.history.map((h) => h.km).join(', ')}`);
  }

  await mongoose.disconnect();
}

main().catch(async (err: unknown) => {
  console.error('Seed failed:', err);
  await mongoose.disconnect();
  process.exit(1);
});

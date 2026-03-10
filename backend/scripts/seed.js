/**
 * Seed MongoDB with demo users and sample data.
 * Run: node scripts/seed.js   (from backend folder, with MONGO_URI in .env)
 *
 * Demo accounts (password for all): Demo123!
 * - client@flexzone.demo  (Client)
 * - coach@flexzone.demo  (Coach)
 * - admin@flexzone.demo  (Admin)
 */
import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import WorkoutPlan from '../models/WorkoutPlan.js';
import Notification from '../models/Notification.js';
import ProgressReport from '../models/ProgressReport.js';

const MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/flexzone';
const DEMO_PASSWORD = 'Demo123!';

async function run() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');

  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const users = [
    { name: 'Demo Client', email: 'client@flexzone.demo', passwordHash: hash, role: 'client', weight: 75, height: 175, fitnessGoal: 'muscle_gain' },
    { name: 'Demo Coach', email: 'coach@flexzone.demo', passwordHash: hash, role: 'coach' },
    { name: 'Demo Admin', email: 'admin@flexzone.demo', passwordHash: hash, role: 'admin' }
  ];

  const created = [];
  for (const u of users) {
    const existing = await User.findOne({ email: u.email });
    if (existing) {
      console.log('User exists:', u.email);
      created.push(existing);
    } else {
      const user = await User.create(u);
      console.log('Created user:', user.email, '(', user.role, ')');
      created.push(user);
    }
  }

  const clientUser = created.find((u) => u.role === 'client');
  const coachUser = created.find((u) => u.role === 'coach');

  if (clientUser && coachUser) {
    const planExists = await WorkoutPlan.findOne({ clientId: clientUser._id }).limit(1);
    if (!planExists) {
      await WorkoutPlan.create({
        clientId: clientUser._id,
        coachId: coachUser._id,
        clientName: clientUser.name,
        status: 'approved',
        aiGeneratedContent: {
          exercises: [
            { name: 'Bench Press', sets: 4, reps: '8-10', intensity: 'medium' },
            { name: 'Squats', sets: 4, reps: '10', intensity: 'medium' },
            { name: 'Deadlift', sets: 3, reps: '6-8', intensity: 'high' }
          ],
          dietPlan: { calories: 2200, protein: 150, carbs: 250, fats: 70 }
        },
        coachAdjustments: 'Demo plan — start with light weight.'
      });
      console.log('Created demo workout plan for', clientUser.email);
    }

    const notifExists = await Notification.findOne({ userId: coachUser._id }).limit(1);
    if (!notifExists) {
      await Notification.create({
        userId: coachUser._id,
        title: 'خطة جديدة للمراجعة',
        message: `خطة جديدة لـ ${clientUser.name} بانتظار المراجعة.`,
        isRead: false
      });
      console.log('Created demo notification for coach');
    }

    const progressExists = await ProgressReport.findOne({ clientId: clientUser._id }).limit(1);
    if (!progressExists) {
      await ProgressReport.create({
        clientId: clientUser._id,
        weight: 74,
        muscleMass: 38,
        bodyFatPercentage: 18,
        notes: 'Demo progress entry'
      });
      console.log('Created demo progress report for client');
    }
  }

  const userCount = await User.countDocuments();
  const planCount = await WorkoutPlan.countDocuments();
  const notifCount = await Notification.countDocuments();
  console.log('\n--- Database now ---');
  console.log('Users:', userCount, '| Plans:', planCount, '| Notifications:', notifCount);
  console.log('\nLogin with: client@flexzone.demo / coach@flexzone.demo / admin@flexzone.demo');
  console.log('Password:', DEMO_PASSWORD);
  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

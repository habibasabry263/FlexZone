import mongoose from 'mongoose';

/**
 * ATTENDANCE — ERD. TimeIn, TimeOut for sessions/gym check-ins.
 * Used for attendance analysis and gym busy-hours reports.
 */
const AttendanceSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  gymId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  timeIn: { type: Date, required: true },
  timeOut: { type: Date },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Attendance', AttendanceSchema);

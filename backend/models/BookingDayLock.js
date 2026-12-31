import mongoose from "mongoose";

const bookingDayLockSchema = new mongoose.Schema({
  provider: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  dateKey: { type: String, required: true, match: /^\\d{4}-\\d{2}-\\d{2}$/ },
  token: { type: String, required: true },
  leaseUntil: { type: Date, required: true },
}, { timestamps: true });

bookingDayLockSchema.index({ provider: 1, dateKey: 1 }, { unique: true });
bookingDayLockSchema.index({ leaseUntil: 1 }, { expireAfterSeconds: 86400 });

export default mongoose.models.BookingDayLock ||
  mongoose.model("BookingDayLock", bookingDayLockSchema);

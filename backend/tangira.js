import "dotenv/config";
import mongoose from "mongoose";
import Withdrawal from "./models/Withdrawal.js";

await mongoose.connect(process.env.MONGO_URI);

// Test A: write only `destination`
const wA = await Withdrawal.create({
  userId: new mongoose.Types.ObjectId(),
  amount: 10000,
  currency: "rwf",
  method: "bank_transfer",
  destination: {
    accountHolderName: "Alice",
    accountNumber: "000123456789",
    bankName: "BOK",
  },
});
console.log("A - destination.accountNumber:", wA.destination.accountNumber);   // "000123456789"
console.log("A - payoutSnapshot.accountNumber:", wA.payoutSnapshot.accountNumber); // ✅ also "000123456789" (auto-copied)
console.log("A - destinationComplete:", wA.destinationComplete());   // true
console.log("A - payoutSnapshotComplete:", wA.payoutSnapshotComplete()); // true

// Test B: write only `payoutSnapshot` (the newer controller style)
const wB = await Withdrawal.create({
  userId: new mongoose.Types.ObjectId(),
  amount: 20000,
  currency: "rwf",
  method: "bank_transfer",
  payoutSnapshot: {
    accountHolderName: "Bob",
    accountNumber: "000987654321",
    bankName: "I&M",
  },
});
console.log("B - destination.accountNumber:", wB.destination.accountNumber);   // ✅ "000987654321" (auto-copied)
console.log("B - payoutSnapshot.accountNumber:", wB.payoutSnapshot.accountNumber); // "000987654321"

await mongoose.disconnect();
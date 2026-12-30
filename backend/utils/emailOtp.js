// import bcrypt from 'bcryptjs';
// import crypto from 'crypto';
// import EmailOtp from '../models/EmailOtp.js';
// import { sendOtpNotification } from './bookingNotifications.js';
// import { normalize } from 'path';

// const OTP_TTL_MINUTES = 10;
// const MAX_ATTEMPTS = 5;
// const OTP_TTL_MS = 10 * 60 * 1000;

// const normalizedEmail = (email = '') => email.toLowerCase().trim();

// const createCode = () => crypto.randomInt(100000, 1000000).toString();

// export const requestEmailOtp = async ({ email, purpose }) => {
//     const normalizedEmailVal = normalizedEmail(email);
//     if (!normalizedEmailVal) {
//         throw new Error('Email is required');
//     }

//     const code = createCode();
//     const codeHash = await bcrypt.hash(code, 10);
//     const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

//     await EmailOtp.deleteMany({ email: normalizedEmailVal, purpose, consumeAt: null });
//     await EmailOtp.create({
//         email: normalizedEmailVal,
//         purpose,
//         codeHash,
//         expiresAt,
//     });

//     await sendOtpNotification({ email: normalizedEmailVal, code, purpose });

//     return {
//         sent: true,
//         email: normalizedEmailVal,
//         expiresInMinutes: OTP_TTL_MINUTES,
//     };
// };

// export const verifyEmailOtp = async ({ email, purpose, code, consume = false }) => {
//     const normalizedEmailVal = normalizedEmail(email);
//     if (!normalizedEmailVal || !code) {
//         return { verified: false, reason: 'Email and OTP are required' };
//     }

//     const record = await EmailOtp.findOne({
//         email: normalizedEmailVal,
//         purpose,
//         consumeAt: null,
//         expireAt: { $gt: new Date() },
//     }).sort({ createdAt: -1 });

//     if (!record) {
//         return { verified: false, reason: 'OTP expired or not found' };
//     }

//     if (record.attempts >= MAX_ATTEMPTS) {
//         return { verified: false, reason: 'Too many OTP attempts. Requested a new code.' };
//     }

//     const isMatch = await bcrypt.compare(String(code).trim(), record.codeHash);
//     if (!isMatch) {
//         record.attempts += 1;
//         await record.save();
//         return { verified: false, reason: 'Invalid OTP' };
//     }

//     if (consume) {
//         record.consumeAt = new Date();
//         await record.save();
//     }

//     return { verified: true, email: normalizedEmailVal };
// };
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import EmailOtp from '../models/EmailOtp.js';
import { sendOtpNotification } from './bookingNotifications.js';
import { normalize } from 'path';

const OTP_TTL_MINUTES = 10;
const MAX_ATTEMPTS = 5;
const OTP_TTL_MS = 10 * 60 * 1000;

const normalizedEmail = (email = '') => email.toLowerCase().trim();

const createCode = () => crypto.randomInt(100000, 1000000).toString();

export const requestEmailOtp = async ({ email, purpose }) => {
    const normalizedEmailVal = normalizedEmail(email);
    if (!normalizedEmailVal) {
        throw new Error('Email is required');
    }

    const code = createCode();
    const codeHash = await bcrypt.hash(code, 10);
    const expireAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

    await EmailOtp.deleteMany({ email: normalizedEmailVal, purpose, consumeAt: null });
    await EmailOtp.create({
        email: normalizedEmailVal,
        purpose,
        codeHash,
        expireAt,
    });

    await sendOtpNotification({ email: normalizedEmailVal, code, purpose });

    return {
        sent: true,
        email: normalizedEmailVal,
        expiresInMinutes: OTP_TTL_MINUTES,
    };
};

export const verifyEmailOtp = async ({ email, purpose, code, consume = false }) => {
    const normalizedEmailVal = normalizedEmail(email);
    if (!normalizedEmailVal || !code) {
        return { verified: false, reason: 'Email and OTP are required' };
    }

    const record = await EmailOtp.findOne({
        email: normalizedEmailVal,
        purpose,
        consumeAt: null,
        expireAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!record) {
        return { verified: false, reason: 'OTP expired or not found' };
    }

    if (record.attempts >= MAX_ATTEMPTS) {
        return { verified: false, reason: 'Too many OTP attempts. Requested a new code.' };
    }

    const isMatch = await bcrypt.compare(String(code).trim(), record.codeHash);
    if (!isMatch) {
        record.attempts += 1;
        await record.save();
        return { verified: false, reason: 'Invalid OTP' };
    }

    if (consume) {
        record.consumeAt = new Date();
        await record.save();
    }

    return { verified: true, email: normalizedEmailVal };
};
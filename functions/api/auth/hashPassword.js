// functions/api/auth/hashPassword.js

import bcrypt from 'bcryptjs';

// Hash a password with bcrypt
export async function hashPassword(password) {
    // 10 salt rounds is a good default
    return await bcrypt.hash(password, 10);
}

// Compare a password to a hash
export async function verifyPassword(password, hash) {
    return await bcrypt.compare(password, hash);
}
export function validatePassword(pw) {
    if (pw.length < 8) return "Password must be at least 8 characters.";
    if (!/[A-Za-z]/.test(pw)) return "Password must contain at least one letter.";
    if (!/[0-9]/.test(pw)) return "Password must contain at least one number.";
    return "";
}

export function getPasswordStrength(password) {
    if (!password) return { label: '', color: '' };
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[a-z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    if (score <= 2) return { label: 'Weak', color: 'bg-red-500' };
    if (score === 3) return { label: 'Medium', color: 'bg-yellow-500' };
    if (score >= 4) return { label: 'Strong', color: 'bg-green-600' };
    return { label: '', color: '' };
}

export function validateEmail(email) {
    // Simple email regex
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
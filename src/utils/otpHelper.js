// Generate 6-digit OTP
export const generateOTP = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

// Validate OTP
export const validateOTP = (storedOTP, otpExpiry, providedOTP) => {
    if (!storedOTP || !otpExpiry) {
        return { valid: false, message: 'OTP not found' };
    }

    if (new Date() > new Date(otpExpiry)) {
        return { valid: false, message: 'OTP has expired' };
    }

    if (storedOTP !== providedOTP) {
        return { valid: false, message: 'Invalid OTP' };
    }

    return { valid: true, message: 'OTP verified successfully' };
};

// Calculate OTP expiry (default 10 minutes)
export const getOTPExpiry = (minutes = 10) => {
    return new Date(Date.now() + minutes * 60 * 1000);
};

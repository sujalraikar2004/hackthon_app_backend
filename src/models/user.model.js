import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Name is required'],
            trim: true,
            index: true
        },
        email: {
            type: String,
            required: [true, 'Email is required'],
            unique: true,
            lowercase: true,
            trim: true,
            index: true
        },
        password: {
            type: String,
            required: [true, 'Password is required'],
            minlength: [6, 'Password must be at least 6 characters']
        },
        avatarUrl: {
            type: String,
            default: 'https://api.dicebear.com/7.x/avataaars/svg?seed=default'
        },
        role: {
            type: String,
            enum: ['student', 'mentor'],
            default: 'student'
        },
        emailVerified: {
            type: Boolean,
            default: false
        },
        otp: {
            type: String
        },
        otpExpiry: {
            type: Date
        },
        refreshToken: {
            type: String
        }
    },
    { timestamps: true }
);

// Hash password before saving
userSchema.pre('save', async function () {
    if (!this.isModified('password')) return;
    this.password = await bcrypt.hash(this.password, 10);
});

// Compare password method
userSchema.methods.isPasswordCorrect = async function (password) {
    return await bcrypt.compare(password, this.password);
};

// Generate access token
userSchema.methods.generateAccessToken = function () {
    return jwt.sign(
        {
            _id: this._id,
            email: this.email,
            name: this.name,
            role: this.role
        },
        process.env.ACCESS_TOKEN_SECRET,
        { expiresIn: process.env.ACCESS_TOKEN_EXPIRY || '1d' }
    );
};

// Generate refresh token
userSchema.methods.generateRefreshToken = function () {
    return jwt.sign(
        {
            _id: this._id
        },
        process.env.REFRESH_TOKEN_SECRET,
        { expiresIn: process.env.REFRESH_TOKEN_EXPIRY || '10d' }
    );
};

// Generate OTP
userSchema.methods.generateOTP = function () {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    this.otp = otp;
    this.otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    return otp;
};

// Verify OTP
userSchema.methods.verifyOTP = function (enteredOTP) {
    if (!this.otp || !this.otpExpiry) {
        return false;
    }
    if (new Date() > this.otpExpiry) {
        return false; // OTP expired
    }
    return this.otp === enteredOTP;
};

// Clear OTP
userSchema.methods.clearOTP = function () {
    this.otp = undefined;
    this.otpExpiry = undefined;
};

export const User = mongoose.model('User', userSchema);

import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { User } from '../models/user.model.js';
import { uploadOnCloudinary } from '../utils/cloudinary.js';
import { sendVerificationEmail, sendPasswordResetEmail } from '../utils/emailService.js';

// Helper function to generate tokens
const generateAccessAndRefreshTokens = async (userId) => {
    try {
        const user = await User.findById(userId);
        const accessToken = user.generateAccessToken();
        const refreshToken = user.generateRefreshToken();

        user.refreshToken = refreshToken;
        await user.save({ validateBeforeSave: false });

        return { accessToken, refreshToken };
    } catch (error) {
        throw new ApiError(500, 'Something went wrong while generating tokens');
    }
};

// Register user with avatar
const registerUser = asyncHandler(async (req, res) => {
    const { name, email, password, role } = req.body;
    const avatarLocalPath = req.file?.path;

    // Validation
    if ([name, email, password].some((field) => field?.trim() === '')) {
        throw new ApiError(400, 'Name, email, and password are required');
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
        throw new ApiError(409, 'User with this email already exists');
    }

    // Upload avatar to Cloudinary if provided
    let avatarUrl = 'https://api.dicebear.com/7.x/avataaars/svg?seed=default';
    if (avatarLocalPath) {
        const avatar = await uploadOnCloudinary(avatarLocalPath);
        if (avatar) {
            avatarUrl = avatar.url;
        }
    }

    // Create user
    const user = await User.create({
        name,
        email: email.toLowerCase(),
        password,
        role: role || 'student',
        avatarUrl,
        emailVerified: false
    });

    // Generate OTP
    const otp = user.generateOTP();
    await user.save({ validateBeforeSave: false });

    // Send verification email
    const emailResult = await sendVerificationEmail(email, otp, name);

    if (!emailResult.success) {
        console.error('Failed to send verification email:', emailResult.error);
    }

    // Get created user without sensitive data
    const createdUser = await User.findById(user._id).select('-password -refreshToken -otp -otpExpiry');

    return res
        .status(201)
        .json(
            new ApiResponse(
                201,
                { user: createdUser },
                'User registered successfully. Please check your email for verification OTP.'
            )
        );
});

// Verify email with OTP
const verifyEmail = asyncHandler(async (req, res) => {
    const { email, otp } = req.body;

    if (!email || !otp) {
        throw new ApiError(400, 'Email and OTP are required');
    }

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    if (user.emailVerified) {
        throw new ApiError(400, 'Email is already verified');
    }

    const isValid = user.verifyOTP(otp);

    if (!isValid) {
        throw new ApiError(400, 'Invalid or expired OTP');
    }

    user.emailVerified = true;
    user.clearOTP();
    await user.save({ validateBeforeSave: false });

    return res
        .status(200)
        .json(new ApiResponse(200, {}, 'Email verified successfully. You can now login.'));
});

// Resend verification OTP
const resendVerificationOTP = asyncHandler(async (req, res) => {
    const { email } = req.body;

    if (!email) {
        throw new ApiError(400, 'Email is required');
    }

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    if (user.emailVerified) {
        throw new ApiError(400, 'Email is already verified');
    }

    // Generate new OTP
    const otp = user.generateOTP();
    await user.save({ validateBeforeSave: false });

    // Send verification email
    const emailResult = await sendVerificationEmail(email, otp, user.name);

    if (!emailResult.success) {
        throw new ApiError(500, 'Failed to send verification email');
    }

    return res
        .status(200)
        .json(new ApiResponse(200, {}, 'Verification OTP sent to your email'));
});

// Login user
const loginUser = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        throw new ApiError(400, 'Email and password are required');
    }

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    // Check if email is verified
    if (!user.emailVerified) {
        throw new ApiError(403, 'Please verify your email before logging in');
    }

    const isPasswordValid = await user.isPasswordCorrect(password);

    if (!isPasswordValid) {
        throw new ApiError(401, 'Invalid credentials');
    }

    const { accessToken, refreshToken } = await generateAccessAndRefreshTokens(user._id);

    const loggedInUser = await User.findById(user._id).select('-password -refreshToken -otp -otpExpiry');

    const options = {
        httpOnly: true,
        secure: true
    };

    return res
        .status(200)
        .cookie('accessToken', accessToken, options)
        .cookie('refreshToken', refreshToken, options)
        .json(
            new ApiResponse(
                200,
                { user: loggedInUser, accessToken, refreshToken },
                'User logged in successfully'
            )
        );
});

// Forgot password - send OTP
const forgotPassword = asyncHandler(async (req, res) => {
    const { email } = req.body;

    if (!email) {
        throw new ApiError(400, 'Email is required');
    }

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
        // Don't reveal if user exists or not for security
        return res
            .status(200)
            .json(new ApiResponse(200, {}, 'If the email exists, a password reset OTP has been sent'));
    }

    // Generate OTP
    const otp = user.generateOTP();
    await user.save({ validateBeforeSave: false });

    // Send password reset email
    const emailResult = await sendPasswordResetEmail(email, otp, user.name);

    if (!emailResult.success) {
        throw new ApiError(500, 'Failed to send password reset email');
    }

    return res
        .status(200)
        .json(new ApiResponse(200, {}, 'Password reset OTP sent to your email'));
});

// Reset password with OTP
const resetPassword = asyncHandler(async (req, res) => {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
        throw new ApiError(400, 'Email, OTP, and new password are required');
    }

    if (newPassword.length < 6) {
        throw new ApiError(400, 'Password must be at least 6 characters');
    }

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
        throw new ApiError(404, 'User not found');
    }

    const isValid = user.verifyOTP(otp);

    if (!isValid) {
        throw new ApiError(400, 'Invalid or expired OTP');
    }

    // Update password
    user.password = newPassword;
    user.clearOTP();
    await user.save();

    return res
        .status(200)
        .json(new ApiResponse(200, {}, 'Password reset successfully. You can now login with your new password.'));
});

// Logout user
const logoutUser = asyncHandler(async (req, res) => {
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $unset: { refreshToken: 1 }
        },
        { new: true }
    );

    const options = {
        httpOnly: true,
        secure: true
    };

    return res
        .status(200)
        .clearCookie('accessToken', options)
        .clearCookie('refreshToken', options)
        .json(new ApiResponse(200, {}, 'User logged out successfully'));
});

// Get current user
const getCurrentUser = asyncHandler(async (req, res) => {
    return res
        .status(200)
        .json(new ApiResponse(200, req.user, 'User fetched successfully'));
});

// Update user profile
const updateUserProfile = asyncHandler(async (req, res) => {
    const { name, email } = req.body;

    if (!name && !email) {
        throw new ApiError(400, 'At least one field is required');
    }

    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email.toLowerCase();

    const user = await User.findByIdAndUpdate(
        req.user._id,
        { $set: updateData },
        { new: true }
    ).select('-password -refreshToken -otp -otpExpiry');

    return res
        .status(200)
        .json(new ApiResponse(200, user, 'Profile updated successfully'));
});

// Upload avatar (for updating avatar later)
const uploadAvatar = asyncHandler(async (req, res) => {
    const avatarLocalPath = req.file?.path;

    if (!avatarLocalPath) {
        throw new ApiError(400, 'Avatar file is required');
    }

    const avatar = await uploadOnCloudinary(avatarLocalPath);

    if (!avatar) {
        throw new ApiError(400, 'Error uploading avatar');
    }

    const user = await User.findByIdAndUpdate(
        req.user._id,
        { $set: { avatarUrl: avatar.url } },
        { new: true }
    ).select('-password -refreshToken -otp -otpExpiry');

    return res
        .status(200)
        .json(new ApiResponse(200, user, 'Avatar uploaded successfully'));
});

export {
    registerUser,
    verifyEmail,
    resendVerificationOTP,
    loginUser,
    forgotPassword,
    resetPassword,
    logoutUser,
    getCurrentUser,
    updateUserProfile,
    uploadAvatar
};

import { Router } from 'express';
import {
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
} from '../controllers/user.controller.js';
import { verifyJWT } from '../middlewares/auth.middleware.js';
import { upload } from '../middlewares/multer.middleware.js';

const router = Router();

// Public routes
router.route('/register').post(upload.single('avatar'), registerUser);
router.route('/verify-email').post(verifyEmail);
router.route('/resend-verification').post(resendVerificationOTP);
router.route('/login').post(loginUser);
router.route('/forgot-password').post(forgotPassword);
router.route('/reset-password').post(resetPassword);

// Protected routes
router.route('/logout').post(verifyJWT, logoutUser);
router.route('/profile').get(verifyJWT, getCurrentUser);
router.route('/profile').patch(verifyJWT, updateUserProfile);
router.route('/avatar').post(verifyJWT, upload.single('avatar'), uploadAvatar);

export default router;

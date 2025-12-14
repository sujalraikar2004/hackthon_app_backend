import { Router } from 'express';
import {
    createNotification,
    getUserNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification
} from '../controllers/notification.controller.js';
import { verifyJWT } from '../middlewares/auth.middleware.js';

const router = Router();

// All routes are protected
router.use(verifyJWT);

router.route('/').post(createNotification);
router.route('/').get(getUserNotifications);
router.route('/:notificationId/read').patch(markAsRead);
router.route('/read-all').patch(markAllAsRead);
router.route('/:notificationId').delete(deleteNotification);

export default router;

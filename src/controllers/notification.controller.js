import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { Notification } from '../models/notification.model.js';

// Create notification
const createNotification = asyncHandler(async (req, res) => {
    const { userId, type, title, message, teamId, taskId } = req.body;

    if (!userId || !type || !title || !message) {
        throw new ApiError(400, 'User ID, type, title, and message are required');
    }

    const notification = await Notification.create({
        userId,
        type,
        title,
        message,
        teamId: teamId || null,
        taskId: taskId || null
    });

    return res
        .status(201)
        .json(new ApiResponse(201, notification, 'Notification created successfully'));
});

// Get user notifications
const getUserNotifications = asyncHandler(async (req, res) => {
    const { limit = 50 } = req.query;

    const notifications = await Notification.find({ userId: req.user._id })
        .sort({ createdAt: -1 })
        .limit(parseInt(limit));

    return res
        .status(200)
        .json(new ApiResponse(200, notifications, 'Notifications fetched successfully'));
});

// Mark notification as read
const markAsRead = asyncHandler(async (req, res) => {
    const { notificationId } = req.params;

    const notification = await Notification.findOneAndUpdate(
        { _id: notificationId, userId: req.user._id },
        { $set: { read: true } },
        { new: true }
    );

    if (!notification) {
        throw new ApiError(404, 'Notification not found');
    }

    return res
        .status(200)
        .json(new ApiResponse(200, notification, 'Notification marked as read'));
});

// Mark all notifications as read
const markAllAsRead = asyncHandler(async (req, res) => {
    await Notification.updateMany(
        { userId: req.user._id, read: false },
        { $set: { read: true } }
    );

    return res
        .status(200)
        .json(new ApiResponse(200, {}, 'All notifications marked as read'));
});

// Delete notification
const deleteNotification = asyncHandler(async (req, res) => {
    const { notificationId } = req.params;

    const notification = await Notification.findOneAndDelete({
        _id: notificationId,
        userId: req.user._id
    });

    if (!notification) {
        throw new ApiError(404, 'Notification not found');
    }

    return res
        .status(200)
        .json(new ApiResponse(200, {}, 'Notification deleted successfully'));
});

export {
    createNotification,
    getUserNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification
};

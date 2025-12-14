import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true
        },
        type: {
            type: String,
            enum: ['announcement', 'mention', 'reminder', 'update'],
            required: true
        },
        title: {
            type: String,
            required: [true, 'Title is required'],
            trim: true
        },
        message: {
            type: String,
            required: [true, 'Message is required'],
            trim: true
        },
        read: {
            type: Boolean,
            default: false,
            index: true
        },
        teamId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Team'
        },
        taskId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Task'
        }
    },
    { timestamps: true }
);

// Compound index for efficient queries
notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);

import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
    {
        teamId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Team',
            required: true,
            index: true
        },
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true
        },
        type: {
            type: String,
            enum: ['task_created', 'task_moved', 'file_uploaded', 'member_joined', 'progress_submitted'],
            required: true
        },
        message: {
            type: String,
            required: true,
            trim: true
        },
        metadata: {
            type: mongoose.Schema.Types.Mixed,
            default: {}
        }
    },
    { timestamps: true }
);

// Compound index for efficient team activity queries
activitySchema.index({ teamId: 1, createdAt: -1 });

export const Activity = mongoose.model('Activity', activitySchema);

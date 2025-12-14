import mongoose from 'mongoose';

const progressLogSchema = new mongoose.Schema(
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
        date: {
            type: String,
            required: true // Format: YYYY-MM-DD
        },
        summaryText: {
            type: String,
            required: [true, 'Summary is required'],
            trim: true
        },
        tasksCompleted: [{
            type: String,
            trim: true
        }],
        blockers: {
            type: String,
            default: ''
        }
    },
    { timestamps: true }
);

// Compound index for efficient queries
progressLogSchema.index({ teamId: 1, createdAt: -1 });
progressLogSchema.index({ userId: 1, date: -1 });

export const ProgressLog = mongoose.model('ProgressLog', progressLogSchema);

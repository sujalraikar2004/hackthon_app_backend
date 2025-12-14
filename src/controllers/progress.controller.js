import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { ProgressLog } from '../models/progressLog.model.js';
import { Team } from '../models/team.model.js';
import { Activity } from '../models/activity.model.js';

// Submit progress
const submitProgress = asyncHandler(async (req, res) => {
    const { teamId, summaryText, tasksCompleted, blockers } = req.body;

    if (!teamId || !summaryText?.trim()) {
        throw new ApiError(400, 'Team ID and summary are required');
    }

    const date = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

    const progressLog = await ProgressLog.create({
        teamId,
        userId: req.user._id,
        date,
        summaryText,
        tasksCompleted: tasksCompleted || [],
        blockers: blockers || ''
    });

    // Create activity
    await Activity.create({
        teamId,
        userId: req.user._id,
        type: 'progress_submitted',
        message: `submitted daily progress`
    });

    const populatedLog = await ProgressLog.findById(progressLog._id)
        .populate('userId', 'name email avatarUrl');

    return res
        .status(201)
        .json(new ApiResponse(201, populatedLog, 'Progress submitted successfully'));
});

// Get progress history
const getProgressHistory = asyncHandler(async (req, res) => {
    const { teamId } = req.params;

    const progressLogs = await ProgressLog.find({ teamId })
        .populate('userId', 'name email avatarUrl')
        .sort({ createdAt: -1 });

    return res
        .status(200)
        .json(new ApiResponse(200, progressLogs, 'Progress history fetched successfully'));
});

// Update team progress percentage
const updateTeamProgress = asyncHandler(async (req, res) => {
    const { teamId } = req.params;
    const { progress } = req.body;

    if (progress === undefined || progress < 0 || progress > 100) {
        throw new ApiError(400, 'Progress must be between 0 and 100');
    }

    const team = await Team.findByIdAndUpdate(
        teamId,
        { $set: { progress: Math.round(progress) } },
        { new: true }
    ).populate('members.userId', 'name email avatarUrl');

    if (!team) {
        throw new ApiError(404, 'Team not found');
    }

    return res
        .status(200)
        .json(new ApiResponse(200, team, 'Team progress updated successfully'));
});

export {
    submitProgress,
    getProgressHistory,
    updateTeamProgress
};

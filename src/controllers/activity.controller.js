import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { Activity } from '../models/activity.model.js';

// Get team activities
const getTeamActivities = asyncHandler(async (req, res) => {
    const { teamId } = req.params;
    const { limit = 50 } = req.query;

    const activities = await Activity.find({ teamId })
        .populate('userId', 'name email avatarUrl')
        .sort({ createdAt: -1 })
        .limit(parseInt(limit));

    return res
        .status(200)
        .json(new ApiResponse(200, activities, 'Team activities fetched successfully'));
});

// Create activity (helper function for other controllers)
const createActivity = asyncHandler(async (req, res) => {
    const { teamId, type, message, metadata } = req.body;

    if (!teamId || !type || !message) {
        throw new ApiError(400, 'Team ID, type, and message are required');
    }

    const activity = await Activity.create({
        teamId,
        userId: req.user._id,
        type,
        message,
        metadata: metadata || {}
    });

    const populatedActivity = await Activity.findById(activity._id)
        .populate('userId', 'name email avatarUrl');

    return res
        .status(201)
        .json(new ApiResponse(201, populatedActivity, 'Activity created successfully'));
});

export {
    getTeamActivities,
    createActivity
};

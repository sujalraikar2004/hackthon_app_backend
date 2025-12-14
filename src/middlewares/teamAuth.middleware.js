import { Team } from '../models/team.model.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// Verify user is a member of the team
export const verifyTeamMember = asyncHandler(async (req, res, next) => {
    const teamId = req.params.teamId || req.body.teamId;

    if (!teamId) {
        throw new ApiError(400, 'Team ID is required');
    }

    const team = await Team.findById(teamId);

    if (!team) {
        throw new ApiError(404, 'Team not found');
    }

    const isMember = team.members.some(
        member => member.userId.toString() === req.user._id.toString()
    );

    if (!isMember) {
        throw new ApiError(403, 'You are not a member of this team');
    }

    req.team = team;
    next();
});

// Verify user is a team leader
export const verifyTeamLeader = asyncHandler(async (req, res, next) => {
    const teamId = req.params.teamId || req.body.teamId;

    if (!teamId) {
        throw new ApiError(400, 'Team ID is required');
    }

    const team = await Team.findById(teamId);

    if (!team) {
        throw new ApiError(404, 'Team not found');
    }

    const member = team.members.find(
        member => member.userId.toString() === req.user._id.toString()
    );

    if (!member || member.role !== 'leader') {
        throw new ApiError(403, 'You must be a team leader to perform this action');
    }

    req.team = team;
    next();
});

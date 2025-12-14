import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { Team } from '../models/team.model.js';
import { Activity } from '../models/activity.model.js';
import { generateTeamCode } from '../utils/generateTeamCode.js';

// Create team
const createTeam = asyncHandler(async (req, res) => {
    const { name, description, logoUrl } = req.body;

    if (!name?.trim()) {
        throw new ApiError(400, 'Team name is required');
    }

    // Generate unique team code
    const code = await generateTeamCode();

    // Create team with user as leader
    const team = await Team.create({
        name,
        code,
        description: description || '',
        logoUrl: logoUrl || `https://api.dicebear.com/7.x/shapes/svg?seed=${name}`,
        members: [{
            userId: req.user._id,
            role: 'leader'
        }],
        progress: 0
    });

    // Create activity
    await Activity.create({
        teamId: team._id,
        userId: req.user._id,
        type: 'member_joined',
        message: `created the team`
    });

    const populatedTeam = await Team.findById(team._id).populate('members.userId', 'name email avatarUrl role');

    return res
        .status(201)
        .json(new ApiResponse(201, populatedTeam, 'Team created successfully'));
});

// Join team
const joinTeam = asyncHandler(async (req, res) => {
    const { code } = req.body;

    if (!code?.trim()) {
        throw new ApiError(400, 'Team code is required');
    }

    const team = await Team.findOne({ code: code.toUpperCase() });

    if (!team) {
        throw new ApiError(404, 'Invalid team code');
    }

    // Check if user is already a member
    const isMember = team.members.some(
        member => member.userId.toString() === req.user._id.toString()
    );

    if (isMember) {
        throw new ApiError(400, 'You are already a member of this team');
    }

    // Add user to team
    team.members.push({
        userId: req.user._id,
        role: 'member'
    });

    await team.save();

    // Create activity
    await Activity.create({
        teamId: team._id,
        userId: req.user._id,
        type: 'member_joined',
        message: `joined the team`
    });

    const populatedTeam = await Team.findById(team._id).populate('members.userId', 'name email avatarUrl role');

    return res
        .status(200)
        .json(new ApiResponse(200, populatedTeam, 'Joined team successfully'));
});

// Get user teams
const getUserTeams = asyncHandler(async (req, res) => {
    const teams = await Team.find({
        'members.userId': req.user._id
    }).populate('members.userId', 'name email avatarUrl role');

    return res
        .status(200)
        .json(new ApiResponse(200, teams, 'Teams fetched successfully'));
});

// Get team details
const getTeamDetails = asyncHandler(async (req, res) => {
    const { teamId } = req.params;

    const team = await Team.findById(teamId).populate('members.userId', 'name email avatarUrl role');

    if (!team) {
        throw new ApiError(404, 'Team not found');
    }

    return res
        .status(200)
        .json(new ApiResponse(200, team, 'Team details fetched successfully'));
});

// Get team members
const getTeamMembers = asyncHandler(async (req, res) => {
    const { teamId } = req.params;

    const team = await Team.findById(teamId).populate('members.userId', 'name email avatarUrl role');

    if (!team) {
        throw new ApiError(404, 'Team not found');
    }

    return res
        .status(200)
        .json(new ApiResponse(200, team.members, 'Team members fetched successfully'));
});

// Update team
const updateTeam = asyncHandler(async (req, res) => {
    const { teamId } = req.params;
    const { name, description, logoUrl, progress } = req.body;

    const updateData = {};
    if (name) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (logoUrl) updateData.logoUrl = logoUrl;
    if (progress !== undefined) {
        updateData.progress = Math.min(Math.max(progress, 0), 100);
    }

    const team = await Team.findByIdAndUpdate(
        teamId,
        { $set: updateData },
        { new: true }
    ).populate('members.userId', 'name email avatarUrl role');

    if (!team) {
        throw new ApiError(404, 'Team not found');
    }

    return res
        .status(200)
        .json(new ApiResponse(200, team, 'Team updated successfully'));
});

// Leave team
const leaveTeam = asyncHandler(async (req, res) => {
    const { teamId } = req.params;

    const team = await Team.findById(teamId);

    if (!team) {
        throw new ApiError(404, 'Team not found');
    }

    // Check if user is a member
    const memberIndex = team.members.findIndex(
        member => member.userId.toString() === req.user._id.toString()
    );

    if (memberIndex === -1) {
        throw new ApiError(400, 'You are not a member of this team');
    }

    // Check if user is the only leader
    const leaders = team.members.filter(member => member.role === 'leader');
    if (leaders.length === 1 && leaders[0].userId.toString() === req.user._id.toString()) {
        throw new ApiError(400, 'Cannot leave team as the only leader. Transfer leadership first.');
    }

    // Remove user from team
    team.members.splice(memberIndex, 1);
    await team.save();

    return res
        .status(200)
        .json(new ApiResponse(200, {}, 'Left team successfully'));
});

export {
    createTeam,
    joinTeam,
    getUserTeams,
    getTeamDetails,
    getTeamMembers,
    updateTeam,
    leaveTeam
};

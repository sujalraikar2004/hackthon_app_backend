import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { Task } from '../models/task.model.js';
import { Activity } from '../models/activity.model.js';

// Create task
const createTask = asyncHandler(async (req, res) => {
    const { teamId, title, description, status, priority, assignees, dueDate } = req.body;

    if (!teamId || !title?.trim()) {
        throw new ApiError(400, 'Team ID and title are required');
    }

    const task = await Task.create({
        teamId,
        title,
        description: description || '',
        status: status || 'todo',
        priority: priority || 'medium',
        assignees: assignees || [],
        dueDate: dueDate || null,
        checkList: [],
        attachments: []
    });

    // Create activity
    await Activity.create({
        teamId,
        userId: req.user._id,
        type: 'task_created',
        message: `created task "${title}"`
    });

    const populatedTask = await Task.findById(task._id).populate('assignees', 'name email avatarUrl');

    return res
        .status(201)
        .json(new ApiResponse(201, populatedTask, 'Task created successfully'));
});

// Get tasks by team
const getTasksByTeam = asyncHandler(async (req, res) => {
    const { teamId } = req.params;

    const tasks = await Task.find({ teamId })
        .populate('assignees', 'name email avatarUrl')
        .sort({ createdAt: -1 });

    return res
        .status(200)
        .json(new ApiResponse(200, tasks, 'Tasks fetched successfully'));
});

// Get task by ID
const getTaskById = asyncHandler(async (req, res) => {
    const { taskId } = req.params;

    const task = await Task.findById(taskId).populate('assignees', 'name email avatarUrl');

    if (!task) {
        throw new ApiError(404, 'Task not found');
    }

    return res
        .status(200)
        .json(new ApiResponse(200, task, 'Task fetched successfully'));
});

// Update task
const updateTask = asyncHandler(async (req, res) => {
    const { taskId } = req.params;
    const { title, description, priority, dueDate, checkList, attachments } = req.body;

    const updateData = {};
    if (title) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (priority) updateData.priority = priority;
    if (dueDate !== undefined) updateData.dueDate = dueDate;
    if (checkList) updateData.checkList = checkList;
    if (attachments) updateData.attachments = attachments;

    const task = await Task.findByIdAndUpdate(
        taskId,
        { $set: updateData },
        { new: true }
    ).populate('assignees', 'name email avatarUrl');

    if (!task) {
        throw new ApiError(404, 'Task not found');
    }

    return res
        .status(200)
        .json(new ApiResponse(200, task, 'Task updated successfully'));
});

// Move task (change status)
const moveTask = asyncHandler(async (req, res) => {
    const { taskId } = req.params;
    const { status } = req.body;

    if (!status || !['todo', 'inprogress', 'done'].includes(status)) {
        throw new ApiError(400, 'Valid status is required (todo, inprogress, done)');
    }

    const task = await Task.findById(taskId);

    if (!task) {
        throw new ApiError(404, 'Task not found');
    }

    const oldStatus = task.status;
    task.status = status;
    await task.save();

    // Create activity
    await Activity.create({
        teamId: task.teamId,
        userId: req.user._id,
        type: 'task_moved',
        message: `moved task "${task.title}" from ${oldStatus} to ${status}`
    });

    const populatedTask = await Task.findById(task._id).populate('assignees', 'name email avatarUrl');

    return res
        .status(200)
        .json(new ApiResponse(200, populatedTask, 'Task status updated successfully'));
});

// Delete task
const deleteTask = asyncHandler(async (req, res) => {
    const { taskId } = req.params;

    const task = await Task.findByIdAndDelete(taskId);

    if (!task) {
        throw new ApiError(404, 'Task not found');
    }

    return res
        .status(200)
        .json(new ApiResponse(200, {}, 'Task deleted successfully'));
});

// Assign user to task
const assignUser = asyncHandler(async (req, res) => {
    const { taskId } = req.params;
    const { userId } = req.body;

    if (!userId) {
        throw new ApiError(400, 'User ID is required');
    }

    const task = await Task.findById(taskId);

    if (!task) {
        throw new ApiError(404, 'Task not found');
    }

    // Check if user is already assigned
    if (task.assignees.includes(userId)) {
        throw new ApiError(400, 'User is already assigned to this task');
    }

    task.assignees.push(userId);
    await task.save();

    const populatedTask = await Task.findById(task._id).populate('assignees', 'name email avatarUrl');

    return res
        .status(200)
        .json(new ApiResponse(200, populatedTask, 'User assigned successfully'));
});

// Unassign user from task
const unassignUser = asyncHandler(async (req, res) => {
    const { taskId, userId } = req.params;

    const task = await Task.findById(taskId);

    if (!task) {
        throw new ApiError(404, 'Task not found');
    }

    task.assignees = task.assignees.filter(id => id.toString() !== userId);
    await task.save();

    const populatedTask = await Task.findById(task._id).populate('assignees', 'name email avatarUrl');

    return res
        .status(200)
        .json(new ApiResponse(200, populatedTask, 'User unassigned successfully'));
});

export {
    createTask,
    getTasksByTeam,
    getTaskById,
    updateTask,
    moveTask,
    deleteTask,
    assignUser,
    unassignUser
};

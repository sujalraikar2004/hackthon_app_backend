import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { Activity } from '../models/activity.model.js';
import { uploadOnCloudinary, deleteFromCloudinary } from '../utils/cloudinary.js';

// Upload file
const uploadFile = asyncHandler(async (req, res) => {
    const { teamId } = req.body;
    const fileLocalPath = req.file?.path;

    if (!teamId) {
        throw new ApiError(400, 'Team ID is required');
    }

    if (!fileLocalPath) {
        throw new ApiError(400, 'File is required');
    }

    const uploadedFile = await uploadOnCloudinary(fileLocalPath);

    if (!uploadedFile) {
        throw new ApiError(400, 'Error uploading file');
    }

    // Create activity with file metadata
    const activity = await Activity.create({
        teamId,
        userId: req.user._id,
        type: 'file_uploaded',
        message: `uploaded file "${req.file.originalname}"`,
        metadata: {
            fileUrl: uploadedFile.url,
            fileName: req.file.originalname,
            fileSize: req.file.size,
            mimeType: req.file.mimetype,
            publicId: uploadedFile.public_id
        }
    });

    const populatedActivity = await Activity.findById(activity._id)
        .populate('userId', 'name email avatarUrl');

    return res
        .status(201)
        .json(new ApiResponse(201, populatedActivity, 'File uploaded successfully'));
});

// Get team files
const getTeamFiles = asyncHandler(async (req, res) => {
    const { teamId } = req.params;

    const fileActivities = await Activity.find({
        teamId,
        type: 'file_uploaded'
    })
        .populate('userId', 'name email avatarUrl')
        .sort({ createdAt: -1 });

    return res
        .status(200)
        .json(new ApiResponse(200, fileActivities, 'Team files fetched successfully'));
});

// Delete file
const deleteFile = asyncHandler(async (req, res) => {
    const { fileId } = req.params;

    const activity = await Activity.findById(fileId);

    if (!activity || activity.type !== 'file_uploaded') {
        throw new ApiError(404, 'File not found');
    }

    // Delete from Cloudinary
    if (activity.metadata?.publicId) {
        await deleteFromCloudinary(activity.metadata.publicId);
    }

    // Delete activity
    await Activity.findByIdAndDelete(fileId);

    return res
        .status(200)
        .json(new ApiResponse(200, {}, 'File deleted successfully'));
});

export {
    uploadFile,
    getTeamFiles,
    deleteFile
};

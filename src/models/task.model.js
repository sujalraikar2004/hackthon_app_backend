import mongoose from 'mongoose';

const checkListItemSchema = new mongoose.Schema({
    text: {
        type: String,
        required: true
    },
    completed: {
        type: Boolean,
        default: false
    }
}, { _id: true });

const attachmentSchema = new mongoose.Schema({
    url: {
        type: String,
        required: true
    },
    name: {
        type: String,
        required: true
    },
    mimeType: {
        type: String,
        required: true
    },
    size: {
        type: Number,
        required: true
    },
    thumbnailUrl: {
        type: String
    }
}, { _id: true });

const taskSchema = new mongoose.Schema(
    {
        teamId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Team',
            required: true,
            index: true
        },
        title: {
            type: String,
            required: [true, 'Task title is required'],
            trim: true
        },
        description: {
            type: String,
            default: ''
        },
        status: {
            type: String,
            enum: ['todo', 'inprogress', 'done'],
            default: 'todo',
            index: true
        },
        priority: {
            type: String,
            enum: ['low', 'medium', 'high'],
            default: 'medium'
        },
        assignees: [{
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User'
        }],
        dueDate: {
            type: Date
        },
        checkList: [checkListItemSchema],
        attachments: [attachmentSchema]
    },
    { timestamps: true }
);

// Compound index for efficient team task queries
taskSchema.index({ teamId: 1, status: 1 });
taskSchema.index({ teamId: 1, createdAt: -1 });

export const Task = mongoose.model('Task', taskSchema);

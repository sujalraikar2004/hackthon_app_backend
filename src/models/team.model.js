import mongoose from 'mongoose';

const teamMemberSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    role: {
        type: String,
        enum: ['leader', 'member'],
        default: 'member'
    }
}, { _id: false });

const teamSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Team name is required'],
            trim: true,
            index: true
        },
        code: {
            type: String,
            required: true,
            unique: true,
            uppercase: true,
            length: 8,
            index: true
        },
        description: {
            type: String,
            default: ''
        },
        logoUrl: {
            type: String,
            default: 'https://api.dicebear.com/7.x/shapes/svg?seed=team'
        },
        members: [teamMemberSchema],
        progress: {
            type: Number,
            default: 0,
            min: 0,
            max: 100
        }
    },
    { timestamps: true }
);

// Index for faster team code lookups
teamSchema.index({ code: 1 });

export const Team = mongoose.model('Team', teamSchema);

import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';

const app = express();

app.use(cors({
    credentials: true,
    origin: process.env.CORS_ORIGIN || '*',
}));

app.use(express.json({
    limit: "16kb"
}));

app.use(express.urlencoded({
    extended: true,
    limit: "16kb"
}));

app.use(express.static("public"));

app.use(cookieParser());

// Import routes
import userRoutes from './routes/user.route.js';
import teamRoutes from './routes/team.route.js';
import taskRoutes from './routes/task.route.js';
import progressRoutes from './routes/progress.route.js';
import notificationRoutes from './routes/notification.route.js';
import uploadRoutes from './routes/upload.route.js';
import activityRoutes from './routes/activity.route.js';

// Use routes
app.use('/api/v1/user', userRoutes);
app.use('/api/v1/team', teamRoutes);
app.use('/api/v1/task', taskRoutes);
app.use('/api/v1/progress', progressRoutes);
app.use('/api/v1/notification', notificationRoutes);
app.use('/api/v1/upload', uploadRoutes);
app.use('/api/v1/activity', activityRoutes);

// Health check route
app.get('/api/v1/health', (req, res) => {
    res.status(200).json({ status: 'OK', message: 'Server is running' });
});

// Handle multer errors
app.use((err, req, res, next) => {
    if (err.name === 'MulterError') {
        // Multer-specific errors
        let message = 'File upload error';
        if (err.code === 'LIMIT_FILE_SIZE') {
            message = 'File size is too large. Maximum size is 16MB';
        } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
            message = 'Unexpected file field';
        }

        return res.status(400).json({
            success: false,
            statusCode: 400,
            message,
            errors: [err.message]
        });
    }
    // Pass to next error handler
    next(err);
});

// General error handling middleware
app.use((err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    const message = err.message || 'Internal Server Error';

    console.error('Error:', err);

    return res.status(statusCode).json({
        success: false,
        statusCode,
        message,
        errors: err.errors || [],
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
});

export default app;


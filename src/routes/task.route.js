import { Router } from 'express';
import {
    createTask,
    getTasksByTeam,
    getTaskById,
    updateTask,
    moveTask,
    deleteTask,
    assignUser,
    unassignUser
} from '../controllers/task.controller.js';
import { verifyJWT } from '../middlewares/auth.middleware.js';
import { verifyTeamMember } from '../middlewares/teamAuth.middleware.js';

const router = Router();

// All routes are protected
router.use(verifyJWT);

router.route('/').post(createTask);
router.route('/team/:teamId').get(verifyTeamMember, getTasksByTeam);
router.route('/:taskId').get(getTaskById);
router.route('/:taskId').patch(updateTask);
router.route('/:taskId/status').patch(moveTask);
router.route('/:taskId').delete(deleteTask);
router.route('/:taskId/assign').post(assignUser);
router.route('/:taskId/assign/:userId').delete(unassignUser);

export default router;

import { Router } from 'express';
import {
    submitProgress,
    getProgressHistory,
    updateTeamProgress
} from '../controllers/progress.controller.js';
import { verifyJWT } from '../middlewares/auth.middleware.js';
import { verifyTeamMember } from '../middlewares/teamAuth.middleware.js';

const router = Router();

// All routes are protected
router.use(verifyJWT);

router.route('/').post(submitProgress);
router.route('/team/:teamId').get(verifyTeamMember, getProgressHistory);
router.route('/team/:teamId/progress').patch(verifyTeamMember, updateTeamProgress);

export default router;

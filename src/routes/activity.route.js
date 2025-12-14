import { Router } from 'express';
import {
    getTeamActivities,
    createActivity
} from '../controllers/activity.controller.js';
import { verifyJWT } from '../middlewares/auth.middleware.js';
import { verifyTeamMember } from '../middlewares/teamAuth.middleware.js';

const router = Router();

// All routes are protected
router.use(verifyJWT);

router.route('/team/:teamId').get(verifyTeamMember, getTeamActivities);
router.route('/').post(createActivity);

export default router;

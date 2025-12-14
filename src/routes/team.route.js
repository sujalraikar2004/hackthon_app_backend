import { Router } from 'express';
import {
    createTeam,
    joinTeam,
    getUserTeams,
    getTeamDetails,
    getTeamMembers,
    updateTeam,
    leaveTeam
} from '../controllers/team.controller.js';
import { verifyJWT } from '../middlewares/auth.middleware.js';
import { verifyTeamMember, verifyTeamLeader } from '../middlewares/teamAuth.middleware.js';

const router = Router();

// All routes are protected
router.use(verifyJWT);

router.route('/create').post(createTeam);
router.route('/join').post(joinTeam);
router.route('/').get(getUserTeams);
router.route('/:teamId').get(verifyTeamMember, getTeamDetails);
router.route('/:teamId/members').get(verifyTeamMember, getTeamMembers);
router.route('/:teamId').patch(verifyTeamLeader, updateTeam);
router.route('/:teamId/leave').delete(verifyTeamMember, leaveTeam);

export default router;

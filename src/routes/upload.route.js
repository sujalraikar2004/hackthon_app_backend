import { Router } from 'express';
import {
    uploadFile,
    getTeamFiles,
    deleteFile
} from '../controllers/upload.controller.js';
import { verifyJWT } from '../middlewares/auth.middleware.js';
import { verifyTeamMember } from '../middlewares/teamAuth.middleware.js';
import { upload } from '../middlewares/multer.middleware.js';

const router = Router();

// All routes are protected
router.use(verifyJWT);

router.route('/').post(upload.single('file'), uploadFile);
router.route('/team/:teamId').get(verifyTeamMember, getTeamFiles);
router.route('/:fileId').delete(deleteFile);

export default router;

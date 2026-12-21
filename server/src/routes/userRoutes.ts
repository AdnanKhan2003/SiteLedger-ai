import express from 'express';
import { getWorkers, getWorkerById, updateWorker, deleteWorker } from '../controllers/userController';
import { authenticateToken } from '../middleware/auth';
import { authorizeRoles } from '../middleware/authPermission';

const router = express.Router();

router.use(authenticateToken);

router.get('/workers', getWorkers);
router.get('/workers/:id', authorizeRoles('admin'), getWorkerById);
router.put('/workers/:id', authorizeRoles('admin'), updateWorker);
router.delete('/workers/:id', authorizeRoles('admin'), deleteWorker);

export default router;

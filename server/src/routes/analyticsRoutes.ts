import express from 'express';
import { getDashboardStats, getCostBreakdown, getProjectProfitability } from '../controllers/analyticsController';
import { authenticateToken } from '../middleware/auth';
import { authorizeRoles } from '../middleware/authPermission';

const router = express.Router();

router.use(authenticateToken);
router.use(authorizeRoles('admin'));

router.get('/stats', getDashboardStats);
router.get('/costs', getCostBreakdown);
router.get('/profitability', getProjectProfitability);

export default router;

import { Router } from 'express';
import { getWeekStats } from '../controllers/activityController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/week', protect, getWeekStats);

export default router;

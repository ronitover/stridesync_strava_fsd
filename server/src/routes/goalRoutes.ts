import { Router } from 'express';
import { getGoals, createGoal, updateGoal, deleteGoal, getProgress } from '../controllers/goalController.js';
import { protect } from '../middleware/auth.js';
import { validateGoal, validateObjectId } from '../middleware/validate.js';

const router = Router();

router.use(protect);
router.get('/', getGoals);
router.post('/', validateGoal(false), createGoal);
router.get('/progress', getProgress);
router.put('/:id', validateObjectId, validateGoal(true), updateGoal);
router.delete('/:id', validateObjectId, deleteGoal);

export default router;

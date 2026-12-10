import { Router } from 'express';
import { toggleFollow, getSuggestions } from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';
import { validateObjectId } from '../middleware/validate.js';

const router = Router();

router.use(protect);
router.get('/suggestions', getSuggestions);
router.post('/:id/follow', validateObjectId, toggleFollow);

export default router;

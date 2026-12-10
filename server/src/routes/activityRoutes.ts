import { Router } from 'express';
import {
  getMyActivities,
  getActivity,
  createActivity,
  updateActivity,
  deleteActivity,
  toggleKudos,
  requireOwner,
  setPhoto,
} from '../controllers/activityController.js';
import { protect } from '../middleware/auth.js';
import { validateActivity, validateObjectId } from '../middleware/validate.js';
import { uploadPhoto } from '../middleware/upload.js';

const router = Router();

router.use(protect);
router.get('/me', getMyActivities);
router.post('/', validateActivity, createActivity);
router.get('/:id', validateObjectId, getActivity);
router.put('/:id', validateObjectId, validateActivity, updateActivity);
router.delete('/:id', validateObjectId, deleteActivity);
router.post('/:id/kudos', validateObjectId, toggleKudos);
router.post('/:id/photo', validateObjectId, requireOwner, uploadPhoto, setPhoto);

export default router;

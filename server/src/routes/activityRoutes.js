import { Router } from 'express';
import { ActivityLog } from '../models/ActivityLog.js';
import { requireAuth } from '../middleware/auth.js';
import { requireProjectMember } from '../middleware/projectAccess.js';

const router = Router({ mergeParams: true });

router.use(requireAuth, requireProjectMember);

// List recent activity for a project
router.get('/', async (req, res, next) => {
  try {
    const activities = await ActivityLog.find({ projectId: req.project._id })
      .populate('actorId', 'name email')
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ activities });
  } catch (err) {
    next(err);
  }
});

export default router;

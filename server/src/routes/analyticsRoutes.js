import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { requireProjectMember } from '../middleware/projectAccess.js';
import { buildProjectSummary } from '../utils/projectSummary.js';

const router = Router({ mergeParams: true });

router.use(requireAuth, requireProjectMember);

// Get contribution stats and risk counts for a project
router.get('/', async (req, res, next) => {
  try {
    const summary = await buildProjectSummary(req.project);
    res.json(summary);
  } catch (err) {
    next(err);
  }
});

export default router;

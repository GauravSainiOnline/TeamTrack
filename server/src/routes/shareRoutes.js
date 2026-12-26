import { Router } from 'express';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { createError } from '../middleware/errorHandler.js';
import { buildProjectSummary } from '../utils/projectSummary.js';

const router = Router();

// Public read-only project view for professors/evaluators (no login needed)
router.get('/:token', async (req, res, next) => {
  try {
    const project = await Project.findOne({
      shareToken: req.params.token,
      shareEnabled: true,
    });

    if (!project) {
      return next(createError(404, 'Share link not found or disabled'));
    }

    const summary = await buildProjectSummary(project);
    const [tasks, activities] = await Promise.all([
      Task.find({ projectId: project._id })
        .populate('assigneeId', 'name')
        .select('title status priority dueDate isBlocked blockedReason assigneeId')
        .sort({ status: 1, position: 1 }),
      ActivityLog.find({ projectId: project._id })
        .populate('actorId', 'name')
        .select('summary createdAt actorId')
        .sort({ createdAt: -1 })
        .limit(20),
    ]);

    res.json({
      project: {
        title: project.title,
        courseCode: project.courseCode,
        description: project.description,
        dueDate: project.dueDate,
      },
      summary: {
        counts: summary.counts,
        completionPercent: summary.completionPercent,
        members: summary.members.map(({ email, ...rest }) => rest),
      },
      tasks,
      activities,
    });
  } catch (err) {
    next(err);
  }
});

export default router;

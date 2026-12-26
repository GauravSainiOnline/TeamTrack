import { Router } from 'express';
import mongoose from 'mongoose';
import { Comment } from '../models/Comment.js';
import { Task } from '../models/Task.js';
import { requireAuth } from '../middleware/auth.js';
import { requireProjectMember } from '../middleware/projectAccess.js';
import { createError } from '../middleware/errorHandler.js';
import { logActivity } from '../utils/logActivity.js';

const router = Router({ mergeParams: true });

router.use(requireAuth, requireProjectMember);

// List comments for a task
router.get('/', async (req, res, next) => {
  try {
    const { taskId } = req.params;
    if (!mongoose.isValidObjectId(taskId)) {
      return next(createError(400, 'Invalid task id'));
    }

    const comments = await Comment.find({
      projectId: req.project._id,
      taskId,
    })
      .populate('authorId', 'name email')
      .sort({ createdAt: 1 });

    res.json({ comments });
  } catch (err) {
    next(err);
  }
});

// Add a comment to a task
router.post('/', async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const { body } = req.body;

    if (!mongoose.isValidObjectId(taskId)) {
      return next(createError(400, 'Invalid task id'));
    }
    if (!body || !body.trim()) {
      return next(createError(400, 'Comment text is required'));
    }

    const task = await Task.findOne({ _id: taskId, projectId: req.project._id });
    if (!task) {
      return next(createError(404, 'Task not found'));
    }

    const comment = await Comment.create({
      projectId: req.project._id,
      taskId: task._id,
      authorId: req.user._id,
      body: body.trim(),
    });

    await logActivity({
      projectId: req.project._id,
      taskId: task._id,
      actorId: req.user._id,
      action: 'comment_added',
      summary: `${req.user.name} commented on "${task.title}"`,
    });

    await comment.populate('authorId', 'name email');
    res.status(201).json({ comment });
  } catch (err) {
    next(err);
  }
});

export default router;

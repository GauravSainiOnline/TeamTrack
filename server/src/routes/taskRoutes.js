import { Router } from 'express';
import mongoose from 'mongoose';
import { Task } from '../models/Task.js';
import { Comment } from '../models/Comment.js';
import { requireAuth } from '../middleware/auth.js';
import { requireProjectMember } from '../middleware/projectAccess.js';
import { createError } from '../middleware/errorHandler.js';
import { logActivity } from '../utils/logActivity.js';

const router = Router({ mergeParams: true });

router.use(requireAuth, requireProjectMember);

// List all tasks for a project (sorted by column & position)
router.get('/', async (req, res, next) => {
  try {
    const tasks = await Task.find({ projectId: req.project._id })
      .populate('assigneeId', 'name email')
      .populate('createdBy', 'name email')
      .sort({ position: 1, createdAt: 1 });

    res.json({ tasks });
  } catch (err) {
    next(err);
  }
});

// Create a task
router.post('/', async (req, res, next) => {
  try {
    const {
      title,
      description = '',
      status = 'todo',
      priority = 'medium',
      assigneeId = null,
      dueDate = null,
    } = req.body;

    if (!title || !title.trim()) {
      return next(createError(400, 'Task title is required'));
    }

    if (assigneeId) {
      const isMember = req.project.members.some(
        (m) => m.userId.toString() === assigneeId.toString()
      );
      if (!isMember) {
        return next(createError(400, 'Assignee must be a member of this project'));
      }
    }

    const lastTask = await Task.findOne({ projectId: req.project._id, status })
      .sort({ position: -1 })
      .select('position');
    const position = lastTask ? lastTask.position + 1000 : 1000;

    const task = await Task.create({
      projectId: req.project._id,
      title: title.trim(),
      description: description.trim(),
      status,
      priority,
      position,
      assigneeId: assigneeId || null,
      createdBy: req.user._id,
      dueDate: dueDate || null,
      completedAt: status === 'done' ? new Date() : null,
    });

    await logActivity({
      projectId: req.project._id,
      taskId: task._id,
      actorId: req.user._id,
      action: 'task_created',
      summary: `${req.user.name} created task "${task.title}"`,
    });

    await task.populate('assigneeId', 'name email');
    await task.populate('createdBy', 'name email');
    res.status(201).json({ task });
  } catch (err) {
    next(err);
  }
});

// Update task details (including blocker toggle)
router.patch('/:taskId', async (req, res, next) => {
  try {
    const { taskId } = req.params;
    if (!mongoose.isValidObjectId(taskId)) {
      return next(createError(400, 'Invalid task id'));
    }

    const task = await Task.findOne({ _id: taskId, projectId: req.project._id });
    if (!task) {
      return next(createError(404, 'Task not found'));
    }

    const { title, description, priority, assigneeId, dueDate, isBlocked, blockedReason } = req.body;
    const wasBlocked = task.isBlocked;

    if (title !== undefined) {
      if (!title.trim()) {
        return next(createError(400, 'Task title cannot be empty'));
      }
      task.title = title.trim();
    }
    if (description !== undefined) task.description = description.trim();
    if (priority !== undefined) task.priority = priority;
    if (dueDate !== undefined) task.dueDate = dueDate || null;

    if (assigneeId !== undefined) {
      if (assigneeId) {
        const isMember = req.project.members.some(
          (m) => m.userId.toString() === assigneeId.toString()
        );
        if (!isMember) {
          return next(createError(400, 'Assignee must be a member of this project'));
        }
      }
      task.assigneeId = assigneeId || null;
    }

    if (isBlocked !== undefined) {
      task.isBlocked = Boolean(isBlocked);
      if (!task.isBlocked) {
        task.blockedReason = '';
      }
    }
    if (blockedReason !== undefined && task.isBlocked) {
      task.blockedReason = blockedReason.trim();
    }

    await task.save();

    if (isBlocked !== undefined && wasBlocked !== task.isBlocked) {
      await logActivity({
        projectId: req.project._id,
        taskId: task._id,
        actorId: req.user._id,
        action: task.isBlocked ? 'task_blocked' : 'task_unblocked',
        summary: task.isBlocked
          ? `${req.user.name} marked "${task.title}" as blocked`
          : `${req.user.name} unblocked "${task.title}"`,
      });
    } else {
      await logActivity({
        projectId: req.project._id,
        taskId: task._id,
        actorId: req.user._id,
        action: 'task_updated',
        summary: `${req.user.name} updated "${task.title}"`,
      });
    }

    await task.populate('assigneeId', 'name email');
    await task.populate('createdBy', 'name email');
    res.json({ task });
  } catch (err) {
    next(err);
  }
});

// Move a task across columns and/or change its position
router.patch('/:taskId/move', async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const { status, position } = req.body;
    const validStatuses = ['todo', 'in_progress', 'review', 'done'];

    if (!mongoose.isValidObjectId(taskId)) {
      return next(createError(400, 'Invalid task id'));
    }

    if (!validStatuses.includes(status)) {
      return next(createError(400, 'Invalid status'));
    }

    const task = await Task.findOne({ _id: taskId, projectId: req.project._id });
    if (!task) {
      return next(createError(404, 'Task not found'));
    }

    const oldStatus = task.status;
    task.status = status;

    if (typeof position === 'number' && Number.isFinite(position)) {
      task.position = position;
    }

    if (status === 'done' && oldStatus !== 'done') {
      task.completedAt = new Date();
    } else if (status !== 'done' && oldStatus === 'done') {
      task.completedAt = null;
    }

    await task.save();

    if (oldStatus !== status) {
      await logActivity({
        projectId: req.project._id,
        taskId: task._id,
        actorId: req.user._id,
        action: 'task_moved',
        summary: `${req.user.name} moved "${task.title}" from ${oldStatus.replace('_', ' ')} to ${status.replace('_', ' ')}`,
      });
    }

    await task.populate('assigneeId', 'name email');
    await task.populate('createdBy', 'name email');
    res.json({ task });
  } catch (err) {
    next(err);
  }
});

// Delete a task (owner or task creator)
router.delete('/:taskId', async (req, res, next) => {
  try {
    const { taskId } = req.params;
    if (!mongoose.isValidObjectId(taskId)) {
      return next(createError(400, 'Invalid task id'));
    }

    const task = await Task.findOne({ _id: taskId, projectId: req.project._id });
    if (!task) {
      return next(createError(404, 'Task not found'));
    }

    const isCreator = task.createdBy.toString() === req.user._id.toString();
    if (req.memberRole !== 'owner' && !isCreator) {
      return next(createError(403, 'Only the project owner or task creator can delete this task'));
    }

    await Comment.deleteMany({ taskId: task._id });
    await Task.findByIdAndDelete(task._id);

    await logActivity({
      projectId: req.project._id,
      actorId: req.user._id,
      action: 'task_deleted',
      summary: `${req.user.name} deleted task "${task.title}"`,
    });

    res.json({ message: 'Task deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;

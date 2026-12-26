import crypto from 'node:crypto';
import { Router } from 'express';
import { Project } from '../models/Project.js';
import { User } from '../models/User.js';
import { Task } from '../models/Task.js';
import { Comment } from '../models/Comment.js';
import { ActivityLog } from '../models/ActivityLog.js';
import { requireAuth } from '../middleware/auth.js';
import { requireProjectMember, requireProjectOwner } from '../middleware/projectAccess.js';
import { createError } from '../middleware/errorHandler.js';
import { logActivity } from '../utils/logActivity.js';

const router = Router();

router.use(requireAuth);

// List all projects the current user belongs to
router.get('/', async (req, res, next) => {
  try {
    const projects = await Project.find({ 'members.userId': req.user._id })
      .populate('members.userId', 'name email')
      .sort({ updatedAt: -1 });

    res.json({ projects });
  } catch (err) {
    next(err);
  }
});

// Create a new project (creator becomes owner)
router.post('/', async (req, res, next) => {
  try {
    const { title, courseCode = '', description = '', dueDate = null } = req.body;

    if (!title || !title.trim()) {
      return next(createError(400, 'Project title is required'));
    }

    const project = await Project.create({
      title: title.trim(),
      courseCode: courseCode.trim(),
      description: description.trim(),
      dueDate: dueDate || null,
      ownerId: req.user._id,
      members: [{ userId: req.user._id, role: 'owner' }],
    });

    await logActivity({
      projectId: project._id,
      actorId: req.user._id,
      action: 'project_created',
      summary: `${req.user.name} created project "${project.title}"`,
    });

    await project.populate('members.userId', 'name email');
    res.status(201).json({ project });
  } catch (err) {
    next(err);
  }
});

// Get one project
router.get('/:projectId', requireProjectMember, async (req, res, next) => {
  try {
    await req.project.populate('members.userId', 'name email');
    res.json({ project: req.project, role: req.memberRole });
  } catch (err) {
    next(err);
  }
});

// Update project details (owner only)
router.patch('/:projectId', requireProjectMember, requireProjectOwner, async (req, res, next) => {
  try {
    const { title, courseCode, description, dueDate } = req.body;

    if (title !== undefined) {
      if (!title.trim()) {
        return next(createError(400, 'Project title cannot be empty'));
      }
      req.project.title = title.trim();
    }
    if (courseCode !== undefined) req.project.courseCode = courseCode.trim();
    if (description !== undefined) req.project.description = description.trim();
    if (dueDate !== undefined) req.project.dueDate = dueDate || null;

    await req.project.save();
    await req.project.populate('members.userId', 'name email');

    res.json({ project: req.project });
  } catch (err) {
    next(err);
  }
});

// Delete project and its related records (owner only)
router.delete('/:projectId', requireProjectMember, requireProjectOwner, async (req, res, next) => {
  try {
    const projectId = req.project._id;

    await Comment.deleteMany({ projectId });
    await Task.deleteMany({ projectId });
    await ActivityLog.deleteMany({ projectId });
    await Project.findByIdAndDelete(projectId);

    res.json({ message: 'Project deleted' });
  } catch (err) {
    next(err);
  }
});

// Add a member by email (owner only)
router.post(
  '/:projectId/members',
  requireProjectMember,
  requireProjectOwner,
  async (req, res, next) => {
    try {
      const { email } = req.body;
      if (!email || !email.trim()) {
        return next(createError(400, 'Member email is required'));
      }

      const user = await User.findOne({ email: email.trim().toLowerCase() }).select('name email');
      if (!user) {
        return next(createError(404, 'No registered user found with that email'));
      }

      const alreadyMember = req.project.members.some(
        (m) => m.userId.toString() === user._id.toString()
      );
      if (alreadyMember) {
        return next(createError(409, 'User is already in this project'));
      }

      req.project.members.push({ userId: user._id, role: 'member' });
      await req.project.save();

      await logActivity({
        projectId: req.project._id,
        actorId: req.user._id,
        action: 'member_added',
        summary: `${req.user.name} added ${user.name} to the project`,
      });

      await req.project.populate('members.userId', 'name email');
      res.status(201).json({ project: req.project });
    } catch (err) {
      next(err);
    }
  }
);

// Remove a member (owner only, cannot remove owner)
router.delete(
  '/:projectId/members/:userId',
  requireProjectMember,
  requireProjectOwner,
  async (req, res, next) => {
    try {
      const { userId } = req.params;

      if (userId === req.project.ownerId.toString()) {
        return next(createError(400, 'Cannot remove the project owner'));
      }

      const exists = req.project.members.some((m) => m.userId.toString() === userId);
      if (!exists) {
        return next(createError(404, 'Member not found in this project'));
      }

      req.project.members = req.project.members.filter(
        (m) => m.userId.toString() !== userId
      );
      await req.project.save();

      // Unassign removed member's tasks so they aren't left pointing at a non-member
      await Task.updateMany(
        { projectId: req.project._id, assigneeId: userId },
        { assigneeId: null }
      );

      await logActivity({
        projectId: req.project._id,
        actorId: req.user._id,
        action: 'member_removed',
        summary: `${req.user.name} removed a member from the project`,
      });

      await req.project.populate('members.userId', 'name email');
      res.json({ project: req.project });
    } catch (err) {
      next(err);
    }
  }
);

// Enable, disable, or regenerate the read-only professor share link (owner only)
router.patch(
  '/:projectId/share',
  requireProjectMember,
  requireProjectOwner,
  async (req, res, next) => {
    try {
      const { enabled, regenerate } = req.body;

      if (regenerate || (!req.project.shareToken && enabled)) {
        req.project.shareToken = crypto.randomBytes(16).toString('hex');
      }

      if (enabled !== undefined) {
        req.project.shareEnabled = Boolean(enabled);
      }

      await req.project.save();

      await logActivity({
        projectId: req.project._id,
        actorId: req.user._id,
        action: 'share_updated',
        summary: req.project.shareEnabled
          ? `${req.user.name} enabled the read-only share link`
          : `${req.user.name} disabled the read-only share link`,
      });

      res.json({
        shareEnabled: req.project.shareEnabled,
        shareToken: req.project.shareToken || null,
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;

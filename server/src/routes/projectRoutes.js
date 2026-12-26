import { Router } from 'express';
import { Project } from '../models/Project.js';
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

export default router;

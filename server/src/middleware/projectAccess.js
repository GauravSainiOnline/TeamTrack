import mongoose from 'mongoose';
import { Project } from '../models/Project.js';
import { createError } from './errorHandler.js';

export async function requireProjectMember(req, res, next) {
  try {
    const { projectId } = req.params;

    if (!mongoose.isValidObjectId(projectId)) {
      return next(createError(400, 'Invalid project id'));
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return next(createError(404, 'Project not found'));
    }

    const member = project.members.find(
      (m) => m.userId.toString() === req.user._id.toString()
    );

    if (!member) {
      return next(createError(403, 'You are not a member of this project'));
    }

    req.project = project;
    req.memberRole = member.role;
    next();
  } catch (err) {
    next(err);
  }
}

export function requireProjectOwner(req, res, next) {
  if (req.memberRole !== 'owner') {
    return next(createError(403, 'Only the project owner can do this'));
  }
  next();
}

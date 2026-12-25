import mongoose from 'mongoose';

const activityLogSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
    },
    taskId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    action: {
      type: String,
      enum: [
        'project_created',
        'member_added',
        'member_removed',
        'task_created',
        'task_updated',
        'task_moved',
        'task_deleted',
        'task_blocked',
        'task_unblocked',
        'comment_added',
        'share_updated',
      ],
      required: true,
    },
    summary: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { timestamps: true }
);

activityLogSchema.index({ projectId: 1, createdAt: -1 });

export const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);

import { ActivityLog } from '../models/ActivityLog.js';

export async function logActivity({ projectId, taskId = null, actorId, action, summary }) {
  try {
    await ActivityLog.create({
      projectId,
      taskId,
      actorId,
      action,
      summary,
    });
  } catch (err) {
    console.error('Failed to write activity log:', err.message);
  }
}

import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from './config/db.js';
import { User } from './models/User.js';
import { Project } from './models/Project.js';
import { Task } from './models/Task.js';
import { Comment } from './models/Comment.js';
import { ActivityLog } from './models/ActivityLog.js';

const DEMO_PASSWORD = 'password123';

async function getOrCreateUser(name, email, passwordHash) {
  let user = await User.findOne({ email });
  if (!user) {
    user = await User.create({ name, email, passwordHash });
  }
  return user;
}

async function seed() {
  await connectDB();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const aarav = await getOrCreateUser('Aarav Sharma', 'aarav@demo.edu', passwordHash);
  const priya = await getOrCreateUser('Priya Verma', 'priya@demo.edu', passwordHash);
  const rohan = await getOrCreateUser('Rohan Patel', 'rohan@demo.edu', passwordHash);

  const demoTitle = 'Smart Attendance System (Demo)';
  const existingProject = await Project.findOne({ title: demoTitle });
  if (existingProject) {
    console.log('Demo project already exists. Skipping seed.');
    await disconnectDB();
    return;
  }

  const now = new Date();
  const daysFromNow = (days) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000);

  const project = await Project.create({
    title: demoTitle,
    courseCode: 'CS304',
    description: 'QR-based classroom attendance tracker built with MERN for the semester mini-project.',
    dueDate: daysFromNow(10),
    ownerId: aarav._id,
    members: [
      { userId: aarav._id, role: 'owner' },
      { userId: priya._id, role: 'member' },
      { userId: rohan._id, role: 'member' },
    ],
    shareToken: crypto.randomBytes(16).toString('hex'),
    shareEnabled: true,
  });

  const tasks = await Task.insertMany([
    {
      projectId: project._id,
      title: 'Finalize MongoDB schema & ER diagram',
      description: 'Agree on collections for students, sessions, and attendance logs.',
      status: 'done',
      priority: 'high',
      position: 1000,
      assigneeId: aarav._id,
      createdBy: aarav._id,
      dueDate: daysFromNow(-4),
      completedAt: daysFromNow(-5),
    },
    {
      projectId: project._id,
      title: 'Build login and role-based JWT auth',
      description: 'Support teacher and student logins.',
      status: 'done',
      priority: 'high',
      position: 2000,
      assigneeId: priya._id,
      createdBy: aarav._id,
      dueDate: daysFromNow(-2),
      completedAt: daysFromNow(-2),
    },
    {
      projectId: project._id,
      title: 'QR code generator for active lectures',
      description: 'Auto-refresh QR token every 30 seconds.',
      status: 'in_progress',
      priority: 'high',
      position: 1000,
      assigneeId: aarav._id,
      createdBy: aarav._id,
      dueDate: daysFromNow(2),
    },
    {
      projectId: project._id,
      title: 'Student mobile scanner page',
      description: 'Waiting on HTTPS test setup for mobile camera permission.',
      status: 'in_progress',
      priority: 'medium',
      position: 2000,
      assigneeId: rohan._id,
      createdBy: priya._id,
      dueDate: daysFromNow(-1),
      isBlocked: true,
      blockedReason: 'Camera API requires HTTPS on mobile browsers',
    },
    {
      projectId: project._id,
      title: 'CSV attendance export API',
      description: 'Let faculty download monthly attendance sheet.',
      status: 'review',
      priority: 'medium',
      position: 1000,
      assigneeId: priya._id,
      createdBy: priya._id,
      dueDate: daysFromNow(4),
    },
    {
      projectId: project._id,
      title: 'Prepare final demo slides & report',
      description: 'Include architecture diagram and contribution table screenshot.',
      status: 'todo',
      priority: 'low',
      position: 1000,
      assigneeId: rohan._id,
      createdBy: aarav._id,
      dueDate: daysFromNow(8),
    },
  ]);

  await Comment.create({
    projectId: project._id,
    taskId: tasks[3]._id,
    authorId: rohan._id,
    body: 'Testing ngrok HTTPS tunnel tonight so camera scanning works on phones.',
  });

  await ActivityLog.insertMany([
    {
      projectId: project._id,
      actorId: aarav._id,
      action: 'project_created',
      summary: `Aarav Sharma created project "${demoTitle}"`,
    },
    {
      projectId: project._id,
      actorId: aarav._id,
      action: 'member_added',
      summary: 'Aarav Sharma added Priya Verma to the project',
    },
    {
      projectId: project._id,
      actorId: aarav._id,
      action: 'member_added',
      summary: 'Aarav Sharma added Rohan Patel to the project',
    },
    {
      projectId: project._id,
      taskId: tasks[0]._id,
      actorId: aarav._id,
      action: 'task_moved',
      summary: 'Aarav Sharma moved "Finalize MongoDB schema & ER diagram" from review to done',
    },
    {
      projectId: project._id,
      taskId: tasks[1]._id,
      actorId: priya._id,
      action: 'task_moved',
      summary: 'Priya Verma moved "Build login and role-based JWT auth" from in progress to done',
    },
    {
      projectId: project._id,
      taskId: tasks[3]._id,
      actorId: rohan._id,
      action: 'task_blocked',
      summary: 'Rohan Patel marked "Student mobile scanner page" as blocked',
    },
    {
      projectId: project._id,
      taskId: tasks[3]._id,
      actorId: rohan._id,
      action: 'comment_added',
      summary: 'Rohan Patel commented on "Student mobile scanner page"',
    },
  ]);

  console.log('Seed complete!');
  console.log('Demo accounts (password for all: password123):');
  console.log('  - aarav@demo.edu (Owner)');
  console.log('  - priya@demo.edu (Member)');
  console.log('  - rohan@demo.edu (Member)');
  console.log(`Public share path: /share/${project.shareToken}`);

  await disconnectDB();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await disconnectDB();
  process.exit(1);
});

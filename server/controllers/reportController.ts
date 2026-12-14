import type { Request, Response } from 'express';
import { readTasks } from '../services/jsonStore.ts';

function isOverdue(dueDate: string | null, status: string): boolean {
  if (!dueDate || status === 'completed') {
    return false;
  }
  const today = new Date().toISOString().slice(0, 10);
  return dueDate < today;
}

/**
 * GET /reports/completed
 * Tamamlanan görev sayısı ve listesi
 */
export async function getCompletedReport(_req: Request, res: Response): Promise<void> {
  const tasks = await readTasks();
  const completedTasks = tasks
    .filter((task) => task.status === 'completed')
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  const completionRate = tasks.length > 0 ? Math.round((completedTasks.length / tasks.length) * 100) : 0;

  res.status(200).json({
    success: true,
    count: completedTasks.length,
    totalTasks: tasks.length,
    completionRate,
    data: completedTasks,
  });
}

/**
 * GET /reports/pending
 * Tamamlanmamış (beklemede + devam eden) görev sayısı ve listesi
 */
export async function getPendingReport(_req: Request, res: Response): Promise<void> {
  const tasks = await readTasks();
  const pendingOnly = tasks.filter((task) => task.status === 'pending');
  const inProgressOnly = tasks.filter((task) => task.status === 'in_progress');
  const openTasks = [...inProgressOnly, ...pendingOnly].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  );

  res.status(200).json({
    success: true,
    count: openTasks.length,
    waitingCount: pendingOnly.length,
    inProgressCount: inProgressOnly.length,
    data: openTasks,
  });
}

/**
 * GET /reports/summary
 * Genel sistem özeti ve durum, öncelik, kişi, proje kırılımları
 */
export async function getSummaryReport(_req: Request, res: Response): Promise<void> {
  const tasks = await readTasks();
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === 'completed').length;
  const inProgress = tasks.filter((t) => t.status === 'in_progress').length;
  const pending = tasks.filter((t) => t.status === 'pending').length;
  const overdue = tasks.filter((t) => isOverdue(t.dueDate, t.status)).length;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  const byPriority = {
    high: tasks.filter((t) => t.priority === 'high').length,
    medium: tasks.filter((t) => t.priority === 'medium').length,
    low: tasks.filter((t) => t.priority === 'low').length,
  };

  const assigneeMap = new Map<
    string,
    { assignee: string; total: number; completed: number; inProgress: number; pending: number }
  >();
  for (const task of tasks) {
    const key = task.assignee.trim();
    const row = assigneeMap.get(key) ?? {
      assignee: key,
      total: 0,
      completed: 0,
      inProgress: 0,
      pending: 0,
    };
    row.total += 1;
    if (task.status === 'completed') row.completed += 1;
    else if (task.status === 'in_progress') row.inProgress += 1;
    else row.pending += 1;
    assigneeMap.set(key, row);
  }

  const projectMap = new Map<string, { project: string; total: number; completed: number; open: number }>();
  for (const task of tasks) {
    const key = task.project.trim() || 'Genel';
    const row = projectMap.get(key) ?? { project: key, total: 0, completed: 0, open: 0 };
    row.total += 1;
    if (task.status === 'completed') row.completed += 1;
    else row.open += 1;
    projectMap.set(key, row);
  }

  const byAssignee = Array.from(assigneeMap.values()).sort(
    (a, b) => b.total - a.total || a.assignee.localeCompare(b.assignee, 'tr-TR')
  );
  const byProject = Array.from(projectMap.values()).sort(
    (a, b) => b.total - a.total || a.project.localeCompare(b.project, 'tr-TR')
  );

  const recentTasks = [...tasks]
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, 5);

  res.status(200).json({
    success: true,
    generatedAt: new Date().toISOString(),
    data: {
      total,
      completed,
      inProgress,
      pending,
      overdue,
      completionRate,
      byStatus: {
        pending,
        in_progress: inProgress,
        completed,
      },
      byPriority,
      byAssignee,
      byProject,
      recentTasks,
    },
  });
}

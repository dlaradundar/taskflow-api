import type { Request, Response } from 'express';
import {
  generateNextTaskId,
  mutateTasks,
  readTasks,
} from '../services/jsonStore.ts';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from '../types.ts';

const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  low: 1,
  medium: 2,
  high: 3,
};

function getQueryString(value: unknown): string | undefined {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
  }
  return undefined;
}

function normalizeTr(value: string): string {
  return value.toLocaleLowerCase('tr-TR').trim();
}

function applySorting(tasks: Task[], sortParam?: string, orderParam?: string): Task[] {
  let field = sortParam ?? 'createdAt';
  let direction: 'asc' | 'desc' = orderParam === 'asc' ? 'asc' : 'desc';

  if (field.startsWith('-')) {
    field = field.slice(1);
    direction = 'desc';
  } else if (field.startsWith('+')) {
    field = field.slice(1);
    direction = 'asc';
  } else if (sortParam && !orderParam) {
    direction = field === 'title' ? 'asc' : 'desc';
  }

  const multiplier = direction === 'asc' ? 1 : -1;

  return [...tasks].sort((a, b) => {
    switch (field) {
      case 'title':
        return a.title.localeCompare(b.title, 'tr-TR') * multiplier;
      case 'priority':
        return (PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority]) * multiplier;
      case 'dueDate': {
        const aTime = a.dueDate ? Date.parse(a.dueDate) : Number.MAX_SAFE_INTEGER;
        const bTime = b.dueDate ? Date.parse(b.dueDate) : Number.MAX_SAFE_INTEGER;
        return (aTime - bTime) * multiplier;
      }
      case 'updatedAt':
        return (Date.parse(a.updatedAt) - Date.parse(b.updatedAt)) * multiplier;
      case 'createdAt':
      default:
        return (Date.parse(a.createdAt) - Date.parse(b.createdAt)) * multiplier;
    }
  });
}

function applyPagination(tasks: Task[], pageParam?: string, limitParam?: string) {
  const total = tasks.length;
  if (!pageParam && !limitParam) {
    return {
      items: tasks,
      pagination: {
        page: 1,
        limit: total || 10,
        total,
        totalPages: Math.max(1, total > 0 ? 1 : 1),
        hasNext: false,
        hasPrev: false,
      },
    };
  }

  const parsedPage = Number.parseInt(pageParam ?? '1', 10);
  const parsedLimit = Number.parseInt(limitParam ?? '10', 10);
  const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
  const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 100) : 10;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;

  return {
    items: tasks.slice(start, start + limit),
    pagination: {
      page: safePage,
      limit,
      total,
      totalPages,
      hasNext: safePage < totalPages,
      hasPrev: safePage > 1,
    },
  };
}

function extractFacets(tasks: Task[]) {
  const assignees = Array.from(new Set(tasks.map((t) => t.assignee))).sort((a, b) =>
    a.localeCompare(b, 'tr-TR')
  );
  const projects = Array.from(new Set(tasks.map((t) => t.project))).sort((a, b) =>
    a.localeCompare(b, 'tr-TR')
  );
  return { assignees, projects };
}

/**
 * GET /tasks
 * Desteklenen sorgular: status, priority, project, assignee, search, sort, order, page, limit
 */
export async function getAllTasks(req: Request, res: Response): Promise<void> {
  const allTasks = await readTasks();
  const status = getQueryString(req.query.status)?.toLowerCase();
  const priority = getQueryString(req.query.priority)?.toLowerCase();
  const project = getQueryString(req.query.project);
  const assignee = getQueryString(req.query.assignee);
  const search = getQueryString(req.query.search);
  const sort = getQueryString(req.query.sort);
  const order = getQueryString(req.query.order)?.toLowerCase();
  const page = getQueryString(req.query.page);
  const limit = getQueryString(req.query.limit);

  if (status && !TASK_STATUSES.includes(status as TaskStatus)) {
    res.status(400).json({
      success: false,
      message: `Geçersiz status filtresi: "${status}". Geçerli değerler: ${TASK_STATUSES.join(', ')}.`,
    });
    return;
  }

  if (priority && !TASK_PRIORITIES.includes(priority as TaskPriority)) {
    res.status(400).json({
      success: false,
      message: `Geçersiz priority filtresi: "${priority}". Geçerli değerler: ${TASK_PRIORITIES.join(', ')}.`,
    });
    return;
  }

  let filtered = allTasks;

  if (status) {
    filtered = filtered.filter((task) => task.status === status);
  }
  if (priority) {
    filtered = filtered.filter((task) => task.priority === priority);
  }
  if (project) {
    const target = normalizeTr(project);
    filtered = filtered.filter((task) => normalizeTr(task.project) === target);
  }
  if (assignee) {
    const target = normalizeTr(assignee);
    filtered = filtered.filter((task) => normalizeTr(task.assignee).includes(target));
  }
  if (search) {
    const q = normalizeTr(search);
    filtered = filtered.filter(
      (task) =>
        normalizeTr(task.id).includes(q) ||
        normalizeTr(task.title).includes(q) ||
        normalizeTr(task.description).includes(q) ||
        normalizeTr(task.assignee).includes(q) ||
        normalizeTr(task.project).includes(q)
    );
  }

  const sorted = applySorting(filtered, sort, order);
  const { items, pagination } = applyPagination(sorted, page, limit);

  res.status(200).json({
    success: true,
    count: items.length,
    total: sorted.length,
    pagination,
    facets: extractFacets(allTasks),
    data: items,
  });
}

/**
 * GET /tasks/search?keyword=backend
 */
export async function searchTasks(req: Request, res: Response): Promise<void> {
  const keyword = getQueryString(req.query.keyword);
  if (!keyword) {
    res.status(400).json({
      success: false,
      message: 'Arama yapmak için "keyword" sorgu parametresi zorunludur (örn. /tasks/search?keyword=backend).',
    });
    return;
  }

  const allTasks = await readTasks();
  const q = normalizeTr(keyword);

  const status = getQueryString(req.query.status)?.toLowerCase();
  const priority = getQueryString(req.query.priority)?.toLowerCase();
  const project = getQueryString(req.query.project);
  const assignee = getQueryString(req.query.assignee);

  let matched = allTasks.filter(
    (task) =>
      normalizeTr(task.id).includes(q) ||
      normalizeTr(task.title).includes(q) ||
      normalizeTr(task.description).includes(q) ||
      normalizeTr(task.assignee).includes(q) ||
      normalizeTr(task.project).includes(q)
  );

  if (status && TASK_STATUSES.includes(status as TaskStatus)) {
    matched = matched.filter((task) => task.status === status);
  }
  if (priority && TASK_PRIORITIES.includes(priority as TaskPriority)) {
    matched = matched.filter((task) => task.priority === priority);
  }
  if (project) {
    const targetProject = normalizeTr(project);
    matched = matched.filter((task) => normalizeTr(task.project) === targetProject);
  }
  if (assignee) {
    const targetAssignee = normalizeTr(assignee);
    matched = matched.filter((task) => normalizeTr(task.assignee).includes(targetAssignee));
  }

  const sorted = applySorting(
    matched,
    getQueryString(req.query.sort),
    getQueryString(req.query.order)?.toLowerCase()
  );
  const { items, pagination } = applyPagination(
    sorted,
    getQueryString(req.query.page),
    getQueryString(req.query.limit)
  );

  res.status(200).json({
    success: true,
    keyword,
    count: items.length,
    total: sorted.length,
    pagination,
    facets: extractFacets(allTasks),
    data: items,
  });
}

/**
 * GET /tasks/assignee/:name
 */
export async function getTasksByAssignee(req: Request, res: Response): Promise<void> {
  const name = decodeURIComponent(req.params.name ?? '').trim();
  if (!name) {
    res.status(400).json({
      success: false,
      message: 'Çalışan adı belirtilmelidir.',
    });
    return;
  }

  const allTasks = await readTasks();
  const target = normalizeTr(name);
  const matched = allTasks.filter((task) => normalizeTr(task.assignee).includes(target));
  const sorted = applySorting(
    matched,
    getQueryString(req.query.sort),
    getQueryString(req.query.order)?.toLowerCase()
  );

  res.status(200).json({
    success: true,
    assignee: name,
    count: sorted.length,
    total: sorted.length,
    data: sorted,
  });
}

/**
 * GET /tasks/:id
 */
export async function getTaskById(req: Request, res: Response): Promise<void> {
  const id = (req.params.id ?? '').trim().toLowerCase();
  const tasks = await readTasks();
  const found = tasks.find((task) => task.id.toLowerCase() === id);

  if (!found) {
    res.status(404).json({
      success: false,
      message: `"${req.params.id}" kimliğine sahip görev bulunamadı.`,
    });
    return;
  }

  res.status(200).json({
    success: true,
    data: found,
  });
}

/**
 * POST /tasks
 */
export async function createTask(req: Request, res: Response): Promise<void> {
  const now = new Date().toISOString();
  const body = req.body as Record<string, unknown>;

  const created = await mutateTasks((tasks) => {
    const projectRaw = typeof body.project === 'string' ? body.project.trim() : '';
    const dueDateRaw = typeof body.dueDate === 'string' ? body.dueDate.trim() : '';
    const statusRaw =
      typeof body.status === 'string' ? (body.status.trim().toLowerCase() as TaskStatus) : 'pending';

    const newTask: Task = {
      id: generateNextTaskId(tasks),
      title: (body.title as string).trim(),
      description: (body.description as string).trim(),
      status: statusRaw,
      priority: (body.priority as string).trim().toLowerCase() as TaskPriority,
      assignee: (body.assignee as string).trim(),
      project: projectRaw.length > 0 ? projectRaw : 'Genel',
      dueDate: dueDateRaw.length > 0 ? dueDateRaw : null,
      createdAt: now,
      updatedAt: now,
    };

    return {
      tasks: [newTask, ...tasks],
      result: newTask,
    };
  });

  res.status(201).json({
    success: true,
    message: 'Görev başarıyla oluşturuldu.',
    data: created,
  });
}

/**
 * PUT /tasks/:id
 */
export async function replaceTask(req: Request, res: Response): Promise<void> {
  const targetId = (req.params.id ?? '').trim().toLowerCase();
  const body = req.body as Record<string, unknown>;

  const updated = await mutateTasks((tasks) => {
    const index = tasks.findIndex((task) => task.id.toLowerCase() === targetId);
    if (index === -1) {
      return { tasks, result: null };
    }

    const existing = tasks[index];
    const projectRaw = typeof body.project === 'string' ? body.project.trim() : '';
    const dueDateRaw = typeof body.dueDate === 'string' ? body.dueDate.trim() : '';

    const nextTask: Task = {
      id: existing.id,
      title: (body.title as string).trim(),
      description: (body.description as string).trim(),
      status:
        typeof body.status === 'string'
          ? (body.status.trim().toLowerCase() as TaskStatus)
          : existing.status,
      priority: (body.priority as string).trim().toLowerCase() as TaskPriority,
      assignee: (body.assignee as string).trim(),
      project: projectRaw.length > 0 ? projectRaw : existing.project || 'Genel',
      dueDate:
        Object.prototype.hasOwnProperty.call(body, 'dueDate')
          ? dueDateRaw.length > 0
            ? dueDateRaw
            : null
          : existing.dueDate,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };

    const nextTasks = [...tasks];
    nextTasks[index] = nextTask;
    return { tasks: nextTasks, result: nextTask };
  });

  if (!updated) {
    res.status(404).json({
      success: false,
      message: `"${req.params.id}" kimliğine sahip görev bulunamadı.`,
    });
    return;
  }

  res.status(200).json({
    success: true,
    message: 'Görev başarıyla güncellendi.',
    data: updated,
  });
}

/**
 * PATCH /tasks/:id
 */
export async function patchTask(req: Request, res: Response): Promise<void> {
  const targetId = (req.params.id ?? '').trim().toLowerCase();
  const body = req.body as Record<string, unknown>;

  const updated = await mutateTasks((tasks) => {
    const index = tasks.findIndex((task) => task.id.toLowerCase() === targetId);
    if (index === -1) {
      return { tasks, result: null };
    }

    const existing = tasks[index];
    const has = (key: string) => Object.prototype.hasOwnProperty.call(body, key);
    const projectRaw = typeof body.project === 'string' ? body.project.trim() : '';
    const dueDateRaw = typeof body.dueDate === 'string' ? body.dueDate.trim() : '';

    const nextTask: Task = {
      ...existing,
      title: has('title') ? (body.title as string).trim() : existing.title,
      description: has('description') ? (body.description as string).trim() : existing.description,
      status: has('status') && body.status !== undefined
        ? (body.status as string).trim().toLowerCase() as TaskStatus
        : existing.status,
      priority: has('priority')
        ? (body.priority as string).trim().toLowerCase() as TaskPriority
        : existing.priority,
      assignee: has('assignee') ? (body.assignee as string).trim() : existing.assignee,
      project: has('project') ? (projectRaw.length > 0 ? projectRaw : 'Genel') : existing.project,
      dueDate: has('dueDate') ? (dueDateRaw.length > 0 ? dueDateRaw : null) : existing.dueDate,
      updatedAt: new Date().toISOString(),
    };

    const nextTasks = [...tasks];
    nextTasks[index] = nextTask;
    return { tasks: nextTasks, result: nextTask };
  });

  if (!updated) {
    res.status(404).json({
      success: false,
      message: `"${req.params.id}" kimliğine sahip görev bulunamadı.`,
    });
    return;
  }

  res.status(200).json({
    success: true,
    message: 'Görev kısmi olarak güncellendi.',
    data: updated,
  });
}

/**
 * DELETE /tasks/:id
 */
export async function deleteTask(req: Request, res: Response): Promise<void> {
  const targetId = (req.params.id ?? '').trim().toLowerCase();

  const deleted = await mutateTasks((tasks) => {
    const index = tasks.findIndex((task) => task.id.toLowerCase() === targetId);
    if (index === -1) {
      return { tasks, result: null };
    }
    const removed = tasks[index];
    const remaining = tasks.filter((_, i) => i !== index);
    return { tasks: remaining, result: removed };
  });

  if (!deleted) {
    res.status(404).json({
      success: false,
      message: `"${req.params.id}" kimliğine sahip görev bulunamadı.`,
    });
    return;
  }

  res.status(200).json({
    success: true,
    message: `"${deleted.id}" kimliğine sahip görev silindi.`,
    data: deleted,
  });
}

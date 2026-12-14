import { Router } from 'express';
import {
  createTask,
  deleteTask,
  getAllTasks,
  getTaskById,
  getTasksByAssignee,
  patchTask,
  replaceTask,
  searchTasks,
} from '../controllers/taskController.ts';
import { validateTask } from '../middlewares/validateTask.ts';

const taskRouter = Router();

// İsteğe bağlı özel yollar :id yakalayıcısından önce tanımlanır
taskRouter.get('/search', searchTasks);
taskRouter.get('/assignee/:name', getTasksByAssignee);

// Zorunlu CRUD uç noktaları
taskRouter.get('/', getAllTasks);
taskRouter.get('/:id', getTaskById);
taskRouter.post('/', validateTask('full'), createTask);
taskRouter.put('/:id', validateTask('full'), replaceTask);
taskRouter.patch('/:id', validateTask('partial'), patchTask);
taskRouter.delete('/:id', deleteTask);

export default taskRouter;

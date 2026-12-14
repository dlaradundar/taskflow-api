import { Router } from 'express';
import {
  getCompletedReport,
  getPendingReport,
  getSummaryReport,
} from '../controllers/reportController.ts';

const reportRouter = Router();

reportRouter.get('/completed', getCompletedReport);
reportRouter.get('/pending', getPendingReport);
reportRouter.get('/summary', getSummaryReport);

export default reportRouter;

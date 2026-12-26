import express from 'express';
import { getProjects } from '../controllers/projects/getProjects.js';
import { createProject } from '../controllers/projects/createProject.js';
import { deleteProject } from '../controllers/projects/deleteProject.js';
import { connectProject } from '../controllers/projects/connectProject.js';
import { requireAuth } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Enforce authentication across all project inventory endpoints
router.use(requireAuth);

router.get('/', getProjects);
router.post('/', createProject);
router.post('/:projectId/connect', connectProject);
router.delete('/:projectId', deleteProject);

export default router;

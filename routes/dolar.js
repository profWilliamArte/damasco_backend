import express from 'express';
import { getLatestDolar } from '../controllers/dolarController.js';

const router = express.Router();

router.get('/', getLatestDolar);

export default router;

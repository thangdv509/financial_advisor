import { Router } from 'express';
import { getNews } from '../services/news.js';

const router = Router();

router.get('/', async (req, res) => {
  const { categories } = req.query;
  res.json(await getNews(categories));
});

export default router;

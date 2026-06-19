import { Router, Response } from 'express';
import { queryOne, queryAll, execute } from '../database';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

// 投稿胶囊
router.post('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { type, content, category } = req.body;

    if (!content || !category) return res.status(400).json({ error: '内容不能为空' });

    const id = uuidv4();
    execute(
      `INSERT INTO user_capsules (id, user_id, type, content, category, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, userId, type || 'submission', content, category, type === 'personal' ? 'draft' : 'submitted']
    );

    const capsule = queryOne('SELECT * FROM user_capsules WHERE id = ?', [id]);
    res.json(capsule);
  } catch (err) {
    res.status(500).json({ error: '投稿失败' });
  }
});

// 我的投稿列表
router.get('/mine', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const capsules = queryAll(
      'SELECT * FROM user_capsules WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );
    res.json(capsules);
  } catch (err) {
    res.status(500).json({ error: '获取投稿失败' });
  }
});

// 投稿统计
router.get('/stats', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;

    const totalSubmitted = queryOne(
      'SELECT COUNT(*) as count FROM user_capsules WHERE user_id = ? AND type = ?',
      [userId, 'submission']
    );
    const adoptedCount = queryOne(
      'SELECT COUNT(*) as count FROM user_capsules WHERE user_id = ? AND status = ?',
      [userId, 'adopted']
    );
    const suggestions = queryAll(
      'SELECT times_completed FROM suggestions WHERE submitted_by_id = ?',
      [userId]
    );
    const totalCompletions = suggestions.reduce((sum: number, s: any) => sum + s.times_completed, 0);

    res.json({
      totalSubmitted: totalSubmitted?.count || 0,
      adoptedCount: adoptedCount?.count || 0,
      totalCompletions,
    });
  } catch (err) {
    res.status(500).json({ error: '获取统计失败' });
  }
});

export default router;

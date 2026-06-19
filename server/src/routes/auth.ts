import { Router, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { queryOne, execute } from '../database';

const router = Router();

function generateToken(userId: string): string {
  return jwt.sign({ userId }, process.env.JWT_SECRET || 'secret', { expiresIn: '30d' });
}

// 手机号登录
router.post('/phone/login', async (req: Request, res: Response) => {
  try {
    const { phone, nickname } = req.body;
    if (!phone) return res.status(400).json({ error: '手机号不能为空' });

    let user = queryOne('SELECT * FROM users WHERE phone = ?', [phone]);
    if (!user) {
      const id = uuidv4();
      execute(
        'INSERT INTO users (id, phone, nickname) VALUES (?, ?, ?)',
        [id, phone, nickname || '胶囊旅人']
      );
      user = queryOne('SELECT * FROM users WHERE id = ?', [id]);
    }
    const token = generateToken(user.id);
    res.json({ token, user: { id: user.id, phone: user.phone, nickname: user.nickname, avatarUrl: user.avatar_url } });
  } catch (err) {
    res.status(500).json({ error: '登录失败' });
  }
});

// 快速体验登录
router.post('/guest', async (_req: Request, res: Response) => {
  try {
    const id = uuidv4();
    const nickname = `胶囊旅人${Math.floor(Math.random() * 10000)}`;
    execute('INSERT INTO users (id, nickname) VALUES (?, ?)', [id, nickname]);
    const token = generateToken(id);
    res.json({ token, user: { id, phone: null, nickname, avatarUrl: null } });
  } catch (err) {
    res.status(500).json({ error: '登录失败' });
  }
});

// 获取当前用户
router.get('/me', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ error: '未登录' });
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret') as { userId: string };
    const user = queryOne('SELECT * FROM users WHERE id = ?', [decoded.userId]);
    if (!user) return res.status(404).json({ error: '用户不存在' });
    res.json({ id: user.id, phone: user.phone, nickname: user.nickname, avatarUrl: user.avatar_url });
  } catch {
    res.status(401).json({ error: '登录已过期' });
  }
});

export default router;

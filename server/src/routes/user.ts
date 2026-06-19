import { Router, Response } from 'express';
import { queryOne, queryAll, execute } from '../database';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

function todayStr(): string {
  const d = new Date();
  return d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0');
}

function dateDiff(d1: string, d2: string): number {
  return Math.round((new Date(d2).getTime() - new Date(d1).getTime()) / (1000 * 60 * 60 * 24));
}

router.get('/profile', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const user = queryOne('SELECT id, phone, nickname, avatar_url, push_window, push_enabled FROM users WHERE id = ?', [req.userId]);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const recordCount = queryOne('SELECT COUNT(*) as count FROM records WHERE user_id = ?', [req.userId]);
    const streak = await getStreak(req.userId!);

    res.json({
      id: user.id, phone: user.phone, nickname: user.nickname,
      avatarUrl: user.avatar_url, pushWindow: user.push_window,
      pushEnabled: !!user.push_enabled,
      recordCount: recordCount?.count || 0,
      currentStreak: streak,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to get profile' });
  }
});

router.put('/push-window', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { pushWindow } = req.body;
    if (!['morning', 'afternoon', 'evening'].includes(pushWindow)) {
      return res.status(400).json({ error: 'Invalid push window' });
    }
    execute('UPDATE users SET push_window = ? WHERE id = ?', [pushWindow, req.userId]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update' });
  }
});

router.put('/profile', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { nickname } = req.body;
    execute('UPDATE users SET nickname = ? WHERE id = ?', [nickname, req.userId]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update' });
  }
});

router.get('/export', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const records = queryAll(
      'SELECT r.*, s.content as s_content, s.category as s_category FROM records r LEFT JOIN suggestions s ON r.suggestion_id = s.id WHERE r.user_id = ? ORDER BY r.date DESC',
      [req.userId]
    );

    const exportData = records.map((r: any) => ({
      date: r.date,
      suggestion: r.s_content || 'Custom',
      category: r.s_category || null,
      text: r.text_content,
      hasImage: !!r.image_url,
      hasVideo: !!r.video_url,
      isMakeup: !!r.is_makeup,
    }));

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename=meaning-capsule-export.json');
    res.json(exportData);
  } catch (err) {
    res.status(500).json({ error: 'Failed to export' });
  }
});

async function getStreak(userId: string): Promise<number> {
  const records = queryAll('SELECT DISTINCT date FROM records WHERE user_id = ? ORDER BY date DESC', [userId]);
  const dates = records.map((r: any) => r.date);
  if (dates.length === 0) return 0;

  const today = todayStr();
  const diff = dateDiff(dates[0], today);
  if (diff > 1) return 0;

  let streak = 1;
  for (let i = 1; i < dates.length; i++) {
    if (dateDiff(dates[i], dates[i - 1]) === 1) streak++;
    else break;
  }
  return streak;
}

export default router;

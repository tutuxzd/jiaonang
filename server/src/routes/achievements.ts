import { Router, Response } from 'express';
import { queryOne, queryAll, execute } from '../database';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

function todayStr(): string {
  const d = new Date();
  return d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0');
}

function dateDiff(d1: string, d2: string): number {
  const a = new Date(d1);
  const b = new Date(d2);
  return Math.round((b.getTime() - a.getTime()) / (1000 * 60 * 60 * 24));
}

router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const achievements = queryAll('SELECT * FROM achievements ORDER BY sort_order ASC');
    const unlocked = queryAll('SELECT achievement_id, unlocked_at FROM user_achievements WHERE user_id = ?', [userId]);
    const unlockedMap = new Map(unlocked.map((u: any) => [u.achievement_id, u.unlocked_at]));

    const result = achievements.map((a: any) => ({
      id: a.id, key: a.key, title: a.title, description: a.description,
      icon: a.icon, triggerType: a.trigger_type,
      unlocked: unlockedMap.has(a.id),
      unlockedAt: unlockedMap.get(a.id) || null,
    }));
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Failed to get achievements' });
  }
});

router.get('/unlocked', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const unlocked = queryAll(
      'SELECT ua.*, a.title, a.description, a.icon FROM user_achievements ua JOIN achievements a ON ua.achievement_id = a.id WHERE ua.user_id = ? ORDER BY ua.unlocked_at DESC',
      [userId]
    );
    res.json(unlocked);
  } catch (err) {
    res.status(500).json({ error: 'Failed to get achievements' });
  }
});

router.post('/check', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const newAchievements = await checkAchievements(userId);
    res.json({ newAchievements });
  } catch (err) {
    res.status(500).json({ error: 'Failed to check achievements' });
  }
});

export async function checkAchievements(userId: string): Promise<string[]> {
  const newKeys: string[] = [];

  const records = queryAll(
    'SELECT r.*, s.category as s_category FROM records r LEFT JOIN suggestions s ON r.suggestion_id = s.id WHERE r.user_id = ? ORDER BY r.date ASC',
    [userId]
  );

  const totalRecords = records.length;
  const today = todayStr();

  let streak = 0;
  let currentStreak = 0;
  const sortedDates = [...new Set(records.map((r: any) => r.date))].sort();

  for (let i = 0; i < sortedDates.length; i++) {
    if (i === 0 || dateDiff(sortedDates[i - 1], sortedDates[i]) === 1) {
      currentStreak++;
    } else {
      currentStreak = 1;
    }
  }
  if (sortedDates.length > 0) {
    const lastDate = sortedDates[sortedDates.length - 1];
    const diff = dateDiff(lastDate, today);
    if (diff <= 1) {
      streak = 1;
      for (let i = sortedDates.length - 2; i >= 0; i--) {
        if (dateDiff(sortedDates[i], sortedDates[i + 1]) === 1) streak++;
        else break;
      }
    }
  }

  const categoryCounts: Record<string, number> = {};
  records.forEach((r: any) => {
    if (r.s_category) {
      categoryCounts[r.s_category] = (categoryCounts[r.s_category] || 0) + 1;
    }
  });

  const achievements = queryAll('SELECT * FROM achievements');

  for (const ach of achievements) {
    const config = JSON.parse(ach.trigger_config);
    const existing = queryOne('SELECT id FROM user_achievements WHERE user_id = ? AND achievement_id = ?', [userId, ach.id]);
    if (existing) continue;

    let triggered = false;
    if (ach.trigger_type === 'streak') {
      triggered = streak >= config.days;
    } else if (ach.trigger_type === 'category_count') {
      triggered = (categoryCounts[config.category] || 0) >= config.count;
    } else if (ach.trigger_type === 'total_records') {
      triggered = totalRecords >= config.count;
    }

    if (triggered) {
      execute('INSERT INTO user_achievements (id, user_id, achievement_id) VALUES (?, ?, ?)', [uuidv4(), userId, ach.id]);
      newKeys.push(ach.key);
    }
  }

  return newKeys;
}

export default router;

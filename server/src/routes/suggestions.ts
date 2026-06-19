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

function simpleHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
}

// Get today's suggestion
router.get('/today', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const today = todayStr();

    const existingRecord = queryOne(
      'SELECT r.*, s.content as suggestion_content, s.category as suggestion_category FROM records r LEFT JOIN suggestions s ON r.suggestion_id = s.id WHERE r.user_id = ? AND r.date = ?',
      [userId, today]
    );

    if (existingRecord) {
      return res.json({
        opened: true,
        completed: true,
        record: {
          id: existingRecord.id,
          date: existingRecord.date,
          textContent: existingRecord.text_content,
          imageUrl: existingRecord.image_url,
          videoUrl: existingRecord.video_url,
          isMakeup: !!existingRecord.is_makeup,
          suggestion: existingRecord.suggestion_id ? {
            id: existingRecord.suggestion_id,
            content: existingRecord.suggestion_content,
            category: existingRecord.suggestion_category,
          } : null,
        },
      });
    }

    const suggestions = queryAll('SELECT * FROM suggestions WHERE is_active = 1 ORDER BY id ASC');

    if (suggestions.length === 0) {
      return res.json({ opened: false, completed: false, error: 'No suggestions' });
    }

    const hash = simpleHash(userId + today);
    const index = hash % suggestions.length;
    const suggestion = suggestions[index];

    res.json({
      opened: false,
      completed: false,
      suggestion: {
        id: suggestion.id,
        content: suggestion.content,
        category: suggestion.category,
        difficulty: suggestion.difficulty,
      },
    });
  } catch (err: any) {
    console.error('Today error:', err);
    res.status(500).json({ error: 'Failed to get suggestion' });
  }
});

// Mark capsule as opened
router.post('/today/open', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const today = todayStr();

    const suggestions = queryAll('SELECT * FROM suggestions WHERE is_active = 1 ORDER BY id ASC');
    if (suggestions.length === 0) return res.status(400).json({ error: 'No suggestions' });

    const hash = simpleHash(userId + today);
    const suggestion = suggestions[hash % suggestions.length];

    execute('UPDATE suggestions SET times_assigned = times_assigned + 1 WHERE id = ?', [suggestion.id]);

    res.json({
      suggestion: {
        id: suggestion.id,
        content: suggestion.content,
        category: suggestion.category,
        difficulty: suggestion.difficulty,
      },
    });
  } catch (err: any) {
    console.error('Open error:', err);
    res.status(500).json({ error: 'Failed to open capsule' });
  }
});

export default router;

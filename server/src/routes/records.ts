import { Router, Response } from 'express';
import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { queryOne, queryAll, execute } from '../database';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

function todayStr(): string {
  const d = new Date();
  return d.getFullYear() + '-' +
    String(d.getMonth() + 1).padStart(2, '0') + '-' +
    String(d.getDate()).padStart(2, '0');
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, path.join(__dirname, '..', '..', 'uploads')),
  filename: (_req, file, cb) => cb(null, uuidv4() + path.extname(file.originalname)),
});
const upload = multer({ storage, limits: { fileSize: 50 * 1024 * 1024 } });

router.post('/', authMiddleware, upload.single('media'), async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { suggestionId, textContent, date, isMakeup, makeupDate } = req.body;

    if (textContent && textContent.length > 300) {
      return res.status(400).json({ error: 'Text too long' });
    }

    const recordDate = date || todayStr();

    const existing = queryOne('SELECT id FROM records WHERE user_id = ? AND date = ?', [userId, recordDate]);
    if (existing) {
      return res.status(400).json({ error: 'Already recorded today' });
    }

    let imageUrl: string | null = null;
    let videoUrl: string | null = null;
    if (req.file) {
      if (req.file.mimetype.startsWith('video/')) {
        videoUrl = '/uploads/' + req.file.filename;
      } else {
        imageUrl = '/uploads/' + req.file.filename;
      }
    }

    const id = uuidv4();
    execute(
      'INSERT INTO records (id, user_id, suggestion_id, date, text_content, image_url, video_url, is_makeup, makeup_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, userId, suggestionId || null, recordDate, textContent || null, imageUrl, videoUrl, isMakeup === 'true' ? 1 : 0, makeupDate || null]
    );

    if (suggestionId) {
      execute('UPDATE suggestions SET times_completed = times_completed + 1 WHERE id = ?', [suggestionId]);
    }

    const record = queryOne(
      'SELECT r.*, s.content as s_content, s.category as s_category FROM records r LEFT JOIN suggestions s ON r.suggestion_id = s.id WHERE r.id = ?',
      [id]
    );

    res.json(formatRecord(record));
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to create record' });
  }
});

router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { category, page = '1', limit = '20' } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    let whereClause = 'WHERE r.user_id = ?';
    const params: any[] = [userId];

    if (category && category !== 'all') {
      whereClause += ' AND s.category = ?';
      params.push(category as string);
    }

    const records = queryAll(
      'SELECT r.*, s.content as s_content, s.category as s_category FROM records r LEFT JOIN suggestions s ON r.suggestion_id = s.id ' + whereClause + ' ORDER BY r.date DESC LIMIT ? OFFSET ?',
      [...params, Number(limit), offset]
    );

    const countRow = queryOne(
      'SELECT COUNT(*) as total FROM records r LEFT JOIN suggestions s ON r.suggestion_id = s.id ' + whereClause,
      params
    );

    res.json({
      records: records.map(formatRecord),
      total: countRow?.total || 0,
      page: Number(page),
      totalPages: Math.ceil((countRow?.total || 0) / Number(limit)),
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to get records' });
  }
});

router.get('/calendar', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { month } = req.query;
    const targetMonth = month || todayStr().slice(0, 7);
    const records = queryAll(
      'SELECT date, is_makeup, text_content, image_url FROM records WHERE user_id = ? AND date LIKE ?',
      [userId, targetMonth + '%']
    );
    res.json(records);
  } catch (err) {
    res.status(500).json({ error: 'Failed to get calendar' });
  }
});

router.get('/photos', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const records = queryAll(
      'SELECT id, date, image_url FROM records WHERE user_id = ? AND image_url IS NOT NULL ORDER BY date DESC',
      [userId]
    );
    res.json(records);
  } catch (err) {
    res.status(500).json({ error: 'Failed to get photos' });
  }
});

router.get('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const record = queryOne(
      'SELECT r.*, s.content as s_content, s.category as s_category FROM records r LEFT JOIN suggestions s ON r.suggestion_id = s.id WHERE r.id = ?',
      [req.params.id]
    );
    if (!record || record.user_id !== req.userId) return res.status(404).json({ error: 'Record not found' });
    res.json(formatRecord(record));
  } catch (err) {
    res.status(500).json({ error: 'Failed to get record' });
  }
});

router.delete('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const record = queryOne('SELECT * FROM records WHERE id = ?', [req.params.id]);
    if (!record || record.user_id !== req.userId) return res.status(404).json({ error: 'Record not found' });
    execute('DELETE FROM records WHERE id = ?', [req.params.id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete' });
  }
});

function formatRecord(r: any) {
  return {
    id: r.id,
    date: r.date,
    textContent: r.text_content,
    imageUrl: r.image_url,
    videoUrl: r.video_url,
    isMakeup: !!r.is_makeup,
    makeupDate: r.makeup_date,
    suggestion: r.suggestion_id ? { id: r.suggestion_id, content: r.s_content, category: r.s_category } : null,
    createdAt: r.created_at,
  };
}

export default router;

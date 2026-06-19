import { Router, Response } from 'express';
import { queryOne, queryAll, execute } from '../database';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { v4 as uuidv4 } from 'uuid';

const router = Router();

function categoryLabel(cat: string): string {
  const map: Record<string, string> = {
    self_care: '关照自我',
    discover_nearby: '发现附近',
    warm_others: '温暖他人',
    useless_beauty: '无用之美',
  };
  return map[cat] || cat;
}

// 获取报告状态
router.get('/status', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const now = new Date();
    const monthPeriod = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const yearPeriod = `${now.getFullYear()}`;

    const monthlyReport = queryOne(
      'SELECT * FROM reports WHERE user_id = ? AND type = ? AND period = ?',
      [userId, 'monthly', monthPeriod]
    );
    const yearlyReport = queryOne(
      'SELECT * FROM reports WHERE user_id = ? AND type = ? AND period = ?',
      [userId, 'yearly', yearPeriod]
    );
    const recordCount = queryOne(
      'SELECT COUNT(*) as count FROM records WHERE user_id = ?', [userId]
    );

    res.json({
      monthlyGenerated: !!monthlyReport,
      yearlyGenerated: !!yearlyReport,
      monthlyReport: monthlyReport || null,
      yearlyReport: yearlyReport || null,
      recordCount: recordCount?.count || 0,
    });
  } catch (err) {
    res.status(500).json({ error: '获取报告状态失败' });
  }
});

// 生成报告
router.post('/generate', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { type, period } = req.body;

    if (!type || !period) return res.status(400).json({ error: '缺少参数' });

    const existing = queryOne(
      'SELECT * FROM reports WHERE user_id = ? AND type = ? AND period = ?',
      [userId, type, period]
    );
    if (existing) return res.json(existing);

    const records = queryAll(
      `SELECT r.*, s.category as s_category
       FROM records r LEFT JOIN suggestions s ON r.suggestion_id = s.id
       WHERE r.user_id = ? AND r.date LIKE ? ORDER BY r.date ASC`,
      [userId, `${period}%`]
    );

    const totalDays = records.length;
    const totalWords = records.reduce((sum: number, r: any) => sum + (r.text_content?.length || 0), 0);
    const categoryStats: Record<string, number> = {};
    records.forEach((r: any) => {
      if (r.s_category) {
        categoryStats[r.s_category] = (categoryStats[r.s_category] || 0) + 1;
      }
    });

    const topCategory = Object.entries(categoryStats).sort((a, b) => b[1] - a[1])[0];

    const data = JSON.stringify({
      totalDays,
      totalWords,
      categoryStats,
      topCategory: topCategory ? { category: topCategory[0], count: topCategory[1] } : null,
      startDate: records[0]?.date || period,
      endDate: records[records.length - 1]?.date || period,
    });

    const timeLabel = type === 'monthly' ? '月' : '年';
    const summaryText = topCategory
      ? `这个${timeLabel}，你最常关注的是「${categoryLabel(topCategory[0])}」，共记录了 ${totalDays} 个瞬间。`
      : `这个${timeLabel}，你记录了 ${totalDays} 个瞬间。`;

    const id = uuidv4();
    execute(
      `INSERT INTO reports (id, user_id, type, period, data, summary_text)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, userId, type, period, data, summaryText]
    );

    const report = queryOne('SELECT * FROM reports WHERE id = ?', [id]);
    res.json(report);
  } catch (err) {
    res.status(500).json({ error: '生成报告失败' });
  }
});

// 获取报告详情
router.get('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const report = queryOne('SELECT * FROM reports WHERE id = ?', [req.params.id]);
    if (!report || report.user_id !== req.userId) return res.status(404).json({ error: '报告不存在' });
    res.json(report);
  } catch (err) {
    res.status(500).json({ error: '获取报告失败' });
  }
});

export default router;

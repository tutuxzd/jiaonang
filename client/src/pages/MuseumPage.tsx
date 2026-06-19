import { useState, useEffect } from 'react';
import { records, achievements, reports } from '../api';
import { Grid3X3, Calendar, List, Award, ChevronLeft, ChevronRight, Trophy } from 'lucide-react';

type MuseumView = 'photos' | 'calendar' | 'timeline';

const categoryMap: Record<string, { label: string }> = {
  self_care: { label: '关照自我' },
  discover_nearby: { label: '发现附近' },
  warm_others: { label: '温暖他人' },
  useless_beauty: { label: '无用之美' },
};

export default function MuseumPage() {
  const [view, setView] = useState<MuseumView>('photos');
  const [photos, setPhotos] = useState<any[]>([]);
  const [timeline, setTimeline] = useState<any[]>([]);
  const [calendarData, setCalendarData] = useState<any[]>([]);
  const [achieveList, setAchieveList] = useState<any[]>([]);
  const [currentMonth, setCurrentMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [photosData, timelineData, achieveData] = await Promise.all([
        records.photos(), records.list({ limit: 50 }), achievements.all(),
      ]);
      setPhotos(photosData);
      setTimeline(timelineData.records);
      setAchieveList(achieveData);
    } catch (err) { console.error(err); }
    finally { setIsLoading(false); }
  };

  const loadCalendar = async (month: string) => {
    try { const data = await records.calendar(month); setCalendarData(data); }
    catch (err) { console.error(err); }
  };

  useEffect(() => { if (view === 'calendar') loadCalendar(currentMonth); }, [view, currentMonth]);

  const prevMonth = () => {
    const [y, m] = currentMonth.split('-').map(Number);
    const d = new Date(y, m - 2, 1);
    setCurrentMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };
  const nextMonth = () => {
    const [y, m] = currentMonth.split('-').map(Number);
    const d = new Date(y, m, 1);
    setCurrentMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  const unlockedCount = achieveList.filter((a: any) => a.unlocked).length;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 rounded-full border-[1.5px] border-[#8E7B6A] border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-full pb-4">
      <header className="sticky top-0 z-10 bg-[#F2F1F6]/85 backdrop-blur-[12px] px-5 pt-5 pb-4 border-b border-[#E5E5EA]/40">
        <h1 className="text-[22px] font-semibold tracking-[-0.3px] text-[#1C1C1E] mb-0.5">人生博物馆</h1>
        <p className="text-[13px] text-[#AEAEB2]">你的每一个瞬间，都在这里发光</p>
      </header>

      <div className="max-w-[390px] mx-auto px-5">
        {/* View switcher */}
        <div className="flex gap-0.5 mt-5 p-0.5 bg-[#E5E5EA]/60 rounded-[10px]">
          {[
            { key: 'photos' as const, label: '照片墙', icon: Grid3X3 },
            { key: 'calendar' as const, label: '日历', icon: Calendar },
            { key: 'timeline' as const, label: '时间轴', icon: List },
          ].map(({ key, label, icon: Icon }) => (
            <button key={key} onClick={() => setView(key)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-[8px] text-[13px] font-medium transition-colors duration-200 ${
                view === key ? 'bg-white text-[#1C1C1E] shadow-sm' : 'text-[#6E6E73]'
              }`}
            >
              <Icon size={14} strokeWidth={1.8} /> {label}
            </button>
          ))}
        </div>

        {/* Achievement banner */}
        <div className="mt-4 bg-[#F6F2ED] rounded-[14px] p-4 flex items-center gap-3">
          <Trophy size={18} className="text-[#8E7B6A]" strokeWidth={1.8} />
          <div>
            <p className="text-[14px] font-medium text-[#1C1C1E]">意义里程碑</p>
            <p className="text-[12px] text-[#8E7B6A]">已解锁 {unlockedCount}/{achieveList.length} 个成就</p>
          </div>
        </div>

        {/* Achievements chips */}
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {achieveList.slice(0, 6).map((ach: any) => (
            <div key={ach.id}
              className={`flex-shrink-0 w-[80px] py-2.5 px-2 rounded-[12px] text-center ${
                ach.unlocked ? 'bg-white border border-[#E5E5EA]/80' : 'bg-[#F2F1F6] opacity-50'
              }`}
            >
              <Award size={18} className={`mx-auto mb-1 ${ach.unlocked ? 'text-[#8E7B6A]' : 'text-[#C7C7CC]'}`} strokeWidth={1.6} />
              <p className="text-[10px] leading-tight text-[#6E6E73]">{ach.title}</p>
            </div>
          ))}
        </div>

        <div className="mt-5">
          {view === 'photos' && (
            <div>
              {photos.length === 0 ? (
                <div className="text-center py-20">
                  <Grid3X3 size={36} className="text-[#C7C7CC] mx-auto mb-3" strokeWidth={1.2} />
                  <p className="text-[15px] text-[#AEAEB2]">还没有照片记录</p>
                  <p className="text-[13px] text-[#C7C7CC] mt-1">开始记录后，照片会出现在这里</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-1.5">
                  {photos.map((p: any) => (
                    <div key={p.id} className="aspect-square rounded-[10px] overflow-hidden bg-[#E5E5EA]">
                      <img src={p.image_url} alt={p.date} className="w-full h-full object-cover" loading="lazy" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {view === 'calendar' && (
            <div className="bg-white rounded-[16px] p-4 shadow-sm border border-[#E5E5EA]/70">
              <div className="flex items-center justify-between mb-4">
                <button onClick={prevMonth} className="h-[36px] w-[36px] flex items-center justify-center ios-active">
                  <ChevronLeft size={18} className="text-[#6E6E73]" strokeWidth={1.8} />
                </button>
                <span className="text-[15px] font-medium text-[#1C1C1E]">{currentMonth}</span>
                <button onClick={nextMonth} className="h-[36px] w-[36px] flex items-center justify-center ios-active">
                  <ChevronRight size={18} className="text-[#6E6E73]" strokeWidth={1.8} />
                </button>
              </div>
              <div className="grid grid-cols-7 gap-0.5 mb-1.5">
                {['日','一','二','三','四','五','六'].map(d => (
                  <div key={d} className="text-center text-[10px] text-[#AEAEB2] py-1 font-medium">{d}</div>
                ))}
              </div>
              <CalendarGrid month={currentMonth} data={calendarData} />
            </div>
          )}

          {view === 'timeline' && (
            <div>
              {timeline.length === 0 ? (
                <div className="text-center py-20">
                  <List size={36} className="text-[#C7C7CC] mx-auto mb-3" strokeWidth={1.2} />
                  <p className="text-[15px] text-[#AEAEB2]">还没有记录</p>
                  <p className="text-[13px] text-[#C7C7CC] mt-1">完成第一个胶囊，开启你的时间轴</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {timeline.map((r: any) => (
                    <div key={r.id} className="bg-white rounded-[14px] p-4 shadow-sm border border-[#E5E5EA]/60">
                      <div className="flex items-center justify-between mb-2.5">
                        <span className="text-[12px] text-[#AEAEB2] font-medium">{r.date}</span>
                        <div className="flex items-center gap-1.5">
                          {r.suggestion && (
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#F6F2ED] text-[#8E7B6A] font-medium">
                              {categoryMap[r.suggestion.category]?.label || r.suggestion.category}
                            </span>
                          )}
                          {r.isMakeup && <span className="text-[10px] text-[#C7C7CC]">补签</span>}
                        </div>
                      </div>
                      {r.imageUrl && (
                        <img src={r.imageUrl} alt="" className="w-full h-[180px] object-cover rounded-[10px] mb-2.5" loading="lazy" />
                      )}
                      {r.textContent && (
                        <p className="text-[14px] text-[#1C1C1E] leading-relaxed">{r.textContent}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function CalendarGrid({ month, data }: { month: string; data: any[] }) {
  const [y, m] = month.split('-').map(Number);
  const firstDay = new Date(y, m - 1, 1).getDay();
  const daysInMonth = new Date(y, m, 0).getDate();
  const recordMap = new Map(data.map((d: any) => [d.date, d]));

  const cells: React.ReactNode[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(<div key={`e-${i}`} />);

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${month}-${String(day).padStart(2, '0')}`;
    const rec = recordMap.get(dateStr);
    const hasRecord = !!rec;
    const hasImage = rec?.image_url;

    cells.push(
      <div key={day}
        className={`aspect-square rounded-[6px] flex items-center justify-center text-[11px] font-medium ${
          hasRecord
            ? hasImage
              ? 'bg-[#8E7B6A] text-white'
              : 'bg-[#E8E1D8] text-[#8E7B6A]'
            : 'text-[#C7C7CC]'
        }`}
      >
        {day}
      </div>
    );
  }
  return <div className="grid grid-cols-7 gap-0.5">{cells}</div>;
}

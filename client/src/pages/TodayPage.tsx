import { useState, useEffect, useRef, useCallback } from 'react';
import { suggestions } from '../api';
import { Sparkles, Timer, CheckCircle2, AlertCircle } from 'lucide-react';

const categoryMap: Record<string, { label: string }> = {
  self_care: { label: '关照自我' },
  discover_nearby: { label: '发现附近' },
  warm_others: { label: '温暖他人' },
  useless_beauty: { label: '无用之美' },
};

interface Suggestion {
  id: string;
  content: string;
  category: string;
  difficulty: string;
}

function CapsuleSVG({ progress, opening }: { progress: number; opening: boolean }) {
  const leftColor = opening ? '#8E7B6A' : '#8E7B6A';
  const rightColor = opening ? '#A69484' : '#8E7B6A';
  const leftOpacity = opening ? 1 : 0.6;
  const rightOpacity = opening ? 0.7 : 0.4;

  return (
    <div className="relative w-[104px] h-[120px]">
      {/* Pulse ring behind capsule */}
      {!opening && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="w-[88px] h-[104px] rounded-[44px] bg-[#E8E1D8] pulse-ring" />
        </div>
      )}
      <svg width="104" height="120" viewBox="0 0 104 120" className="relative z-10">
        {/* Left half */}
        <rect x="8" y="16" width="42" height="88" rx="21" fill={leftColor} opacity={leftOpacity} />
        {/* Right half */}
        <rect x="54" y="16" width="42" height="88" rx="21" fill={rightColor} opacity={rightOpacity} />
        {/* Center line */}
        <line x1="52" y1="16" x2="52" y2="104" stroke="white" strokeWidth="1.5" strokeOpacity="0.3" />
      </svg>
      {/* Progress ring */}
      {opening && (
        <svg className="absolute inset-0 w-full h-full -rotate-90 z-20" viewBox="0 0 104 120">
          <circle cx="52" cy="60" r="54"
            fill="none"
            stroke="#8E7B6A"
            strokeWidth="1.5"
            strokeDasharray={`${progress * 3.39} 339`}
            strokeLinecap="round"
            opacity="0.6"
          />
        </svg>
      )}
    </div>
  );
}

export default function TodayPage() {
  const [phase, setPhase] = useState<'locked' | 'opening' | 'opened' | 'completed'>('locked');
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [openingProgress, setOpeningProgress] = useState(0);
  const [record, setRecord] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pressTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const isPressed = useRef(false);
  const openComplete = useRef(false);

  useEffect(() => { loadToday(); }, []);

  const loadToday = async () => {
    try {
      const data = await suggestions.today();
      if (data.completed) { setPhase('completed'); setRecord(data.record); }
      else if (data.opened) { setPhase('opened'); setSuggestion(data.suggestion); }
    } catch (err: any) {
      setError(err?.response?.data?.error || '加载失败');
    } finally { setIsLoading(false); }
  };

  const startOpening = useCallback((e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault();
    if (phase !== 'locked' || isPressed.current) return;
    isPressed.current = true;
    openComplete.current = false;
    setOpeningProgress(0);
    setPhase('opening');

    pressTimer.current = setInterval(() => {
      setOpeningProgress(prev => {
        if (prev >= 100) {
          if (pressTimer.current) { clearInterval(pressTimer.current); pressTimer.current = null; }
          openComplete.current = true;
          isPressed.current = false;
          openCapsule();
          return 100;
        }
        return prev + (100 / 30);
      });
    }, 50);

    if (navigator.vibrate) navigator.vibrate(20);
  }, [phase]);

  const cancelOpening = useCallback(() => {
    if (!isPressed.current || openComplete.current) return;
    isPressed.current = false;
    if (pressTimer.current) { clearInterval(pressTimer.current); pressTimer.current = null; }
    setOpeningProgress(0);
    setPhase('locked');
  }, []);

  const openCapsule = async () => {
    try {
      const data = await suggestions.open();
      setSuggestion(data.suggestion);
      setPhase('opened');
      setError(null);
    } catch (err: any) {
      setPhase('locked');
      setError(err?.response?.data?.error || '连接失败');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="w-8 h-8 rounded-full border-[1.5px] border-[#8E7B6A] border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col items-center justify-center px-6 max-w-[390px] mx-auto">
      {error && (
        <div className="absolute top-4 left-4 right-4 bg-[#FDF2F2] border border-[#F5D5D5] rounded-[14px] px-4 py-3 flex items-center gap-2 text-[14px] text-[#C45C5C] z-10">
          <AlertCircle size={16} />
          <span className="flex-1">{error}</span>
          <button onClick={() => { setError(null); loadToday(); }} className="font-medium underline">重试</button>
        </div>
      )}

      {phase === 'completed' && (
        <div className="text-center page-enter">
          <div className="w-[60px] h-[60px] rounded-full bg-[#EDF4EF] flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 size={28} className="text-[#6B9072]" strokeWidth={1.8} />
          </div>
          <p className="text-[20px] font-semibold tracking-[-0.3px] text-[#1C1C1E] mb-1.5">今日已完成</p>
          <p className="text-[15px] text-[#6E6E73] mb-6">
            {record?.textContent ? `"${record.textContent.slice(0, 30)}..."` : '你记录了今天的瞬间'}
          </p>
          {record?.imageUrl && (
            <img src={record.imageUrl} alt="" className="w-[180px] h-[180px] object-cover rounded-[16px] mx-auto shadow-sm" />
          )}
          <p className="mt-10 text-[13px] text-[#AEAEB2]">明天再来开启新的胶囊</p>
        </div>
      )}

      {(phase === 'locked' || phase === 'opening') && (
        <div className="text-center">
          <div
            className="mx-auto mb-10 select-none cursor-pointer"
            onMouseDown={startOpening}
            onMouseUp={cancelOpening}
            onMouseLeave={cancelOpening}
            onTouchStart={startOpening}
            onTouchEnd={cancelOpening}
          >
            <CapsuleSVG progress={openingProgress} opening={phase === 'opening'} />
          </div>

          <p className="text-[15px] text-[#6E6E73] mb-1.5">
            {phase === 'locked' ? '长按开启今日' : '正在开启...'}
          </p>
          {phase === 'locked' && (
            <p className="text-[13px] text-[#AEAEB2]">按住胶囊 1.5 秒</p>
          )}
        </div>
      )}

      {phase === 'opened' && suggestion && (
        <div className="w-full page-enter fade-in">
          <span className="inline-block px-3 py-1 rounded-full text-[12px] font-medium mb-4 bg-[#F6F2ED] text-[#8E7B6A] tracking-[0.2px]">
            {categoryMap[suggestion.category]?.label || suggestion.category}
          </span>

          <div className="bg-white rounded-[16px] p-5 shadow-sm border border-[#E5E5EA]/70 mb-5">
            <p className="text-[17px] leading-[1.6] text-[#1C1C1E] mb-4 serif">
              {suggestion.content}
            </p>
            <div className="flex items-center gap-1.5 pt-3 border-t border-[#F0F0F3]">
              <Timer size={13} className="text-[#AEAEB2]" />
              <span className="text-[12px] text-[#AEAEB2]">
                {suggestion.difficulty === 'easy' ? '约 5–10 分钟' : '约 10–30 分钟'}
              </span>
            </div>
          </div>

          <button
            onClick={() => {
              window.dispatchEvent(new CustomEvent('navigate-record', { detail: { suggestion } }));
            }}
            className="w-full h-[50px] rounded-[14px] bg-[#1C1C1E] text-white text-[16px] font-medium ios-active flex items-center justify-center gap-2"
          >
            <Sparkles size={17} strokeWidth={1.8} />
            我做到了，记录它
          </button>
        </div>
      )}
    </div>
  );
}

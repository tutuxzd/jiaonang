import { useState, useEffect } from 'react';
import { user, capsules } from '../api';
import { useStore } from '../store';
import { Clock, Send, Download, LogOut, Sun, Sunrise, Sunset, MessageSquare } from 'lucide-react';

const categoryOptions = [
  { value: 'self_care', label: '关照自我' },
  { value: 'discover_nearby', label: '发现附近' },
  { value: 'warm_others', label: '温暖他人' },
  { value: 'useless_beauty', label: '无用之美' },
];

const pushWindows = [
  { value: 'morning', label: '清晨', icon: Sunrise, desc: '6:00 – 9:00' },
  { value: 'afternoon', label: '午后', icon: Sun, desc: '12:00 – 15:00' },
  { value: 'evening', label: '傍晚', icon: Sunset, desc: '18:00 – 21:00' },
];

export default function LabPage() {
  const { logout } = useStore();
  const [profile, setProfile] = useState<any>(null);
  const [capsuleContent, setCapsuleContent] = useState('');
  const [capsuleCategory, setCapsuleCategory] = useState('self_care');
  const [capsuleStats, setCapsuleStats] = useState<any>(null);
  const [showCapsuleForm, setShowCapsuleForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => { loadProfile(); loadCapsuleStats(); }, []);

  const loadProfile = async () => {
    try { const data = await user.profile(); setProfile(data); } catch (err) { console.error(err); }
  };
  const loadCapsuleStats = async () => {
    try { const data = await capsules.stats(); setCapsuleStats(data); } catch (err) { console.error(err); }
  };

  const updatePushWindow = async (window: string) => {
    try { await user.updatePushWindow(window); setProfile((p: any) => ({ ...p, pushWindow: window })); }
    catch (err) { console.error(err); }
  };

  const submitCapsule = async () => {
    if (!capsuleContent.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await capsules.create({ type: 'submission', content: capsuleContent, category: capsuleCategory });
      setCapsuleContent(''); setShowCapsuleForm(false); loadCapsuleStats();
    } catch (err) { console.error(err); }
    finally { setIsSubmitting(false); }
  };

  const handleExport = async () => {
    try {
      const data = await user.export();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'meaning-capsule-export.json';
      a.click(); URL.revokeObjectURL(url);
    } catch (err) { console.error(err); }
  };

  return (
    <div className="min-h-full pb-4">
      <header className="sticky top-0 z-10 bg-[#F2F1F6]/85 backdrop-blur-[12px] px-5 pt-5 pb-4 border-b border-[#E5E5EA]/40">
        <h1 className="text-[22px] font-semibold tracking-[-0.3px] text-[#1C1C1E] mb-0.5">胶囊实验室</h1>
        <p className="text-[13px] text-[#AEAEB2]">设置你的体验，投递你的灵感</p>
      </header>

      <div className="max-w-[390px] mx-auto px-5">
        {/* Push window */}
        <section className="mt-5">
          <h2 className="flex items-center gap-2 text-[14px] font-medium text-[#1C1C1E] mb-3">
            <Clock size={15} className="text-[#8E7B6A]" strokeWidth={1.8} /> 推送时段
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {pushWindows.map(({ value, label, icon: Icon, desc }) => (
              <button key={value} onClick={() => updatePushWindow(value)}
                className={`flex flex-col items-center gap-1 py-3 rounded-[12px] border transition-all duration-200 ${
                  profile?.pushWindow === value
                    ? 'border-[#8E7B6A]/50 bg-[#F6F2ED] text-[#8E7B6A]'
                    : 'border-[#E5E5EA]/80 bg-white text-[#6E6E73]'
                }`}
              >
                <Icon size={17} strokeWidth={1.6} />
                <span className="text-[12px] font-medium">{label}</span>
                <span className="text-[10px] opacity-60">{desc}</span>
              </button>
            ))}
          </div>
          <p className="text-[11px] text-[#C7C7CC] mt-2">系统会在你选择的时段内随机时刻推送</p>
        </section>

        {/* Capsule Bank */}
        <section className="mt-6">
          <h2 className="flex items-center gap-2 text-[14px] font-medium text-[#1C1C1E] mb-3">
            <MessageSquare size={15} className="text-[#8E7B6A]" strokeWidth={1.8} /> 胶囊银行
          </h2>

          {capsuleStats && (
            <div className="flex gap-2 mb-3">
              <div className="flex-1 bg-white rounded-[12px] p-3 border border-[#E5E5EA]/60 text-center">
                <p className="text-[18px] font-semibold text-[#1C1C1E]">{capsuleStats.totalSubmitted || 0}</p>
                <p className="text-[10px] text-[#AEAEB2] mt-0.5">投稿数</p>
              </div>
              <div className="flex-1 bg-white rounded-[12px] p-3 border border-[#E5E5EA]/60 text-center">
                <p className="text-[18px] font-semibold text-[#8E7B6A]">{capsuleStats.adoptedCount || 0}</p>
                <p className="text-[10px] text-[#AEAEB2] mt-0.5">被采纳</p>
              </div>
              <div className="flex-1 bg-white rounded-[12px] p-3 border border-[#E5E5EA]/60 text-center">
                <p className="text-[18px] font-semibold text-[#6B9072]">{capsuleStats.totalCompletions || 0}</p>
                <p className="text-[10px] text-[#AEAEB2] mt-0.5">总完成数</p>
              </div>
            </div>
          )}

          {showCapsuleForm ? (
            <div className="bg-white rounded-[14px] p-4 border border-[#E5E5EA]/60">
              <textarea value={capsuleContent} onChange={(e) => setCapsuleContent(e.target.value)}
                placeholder="写下你想投递的胶囊建议..."
                className="w-full h-[88px] p-3 text-[14px] border border-[#E5E5EA] rounded-[10px] resize-none outline-none focus:border-[#8E7B6A] transition-colors"
              />
              <div className="flex gap-1.5 mt-2 mb-3 flex-wrap">
                {categoryOptions.map(({ value, label }) => (
                  <button key={value} onClick={() => setCapsuleCategory(value)}
                    className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors ${
                      capsuleCategory === value ? 'bg-[#8E7B6A] text-white' : 'bg-[#F2F1F6] text-[#6E6E73]'
                    }`}
                  >{label}</button>
                ))}
              </div>
              <div className="flex gap-2">
                <button onClick={() => setShowCapsuleForm(false)}
                  className="flex-1 h-[40px] rounded-[10px] border border-[#E5E5EA] text-[14px] text-[#6E6E73] ios-active">取消</button>
                <button onClick={submitCapsule} disabled={!capsuleContent.trim() || isSubmitting}
                  className={`flex-1 h-[40px] rounded-[10px] text-[14px] font-medium transition-colors ${
                    capsuleContent.trim() && !isSubmitting ? 'bg-[#1C1C1E] text-white ios-active' : 'bg-[#E5E5EA] text-[#C7C7CC]'
                  }`}
                >{isSubmitting ? '投递中...' : '投递胶囊'}</button>
              </div>
            </div>
          ) : (
            <button onClick={() => setShowCapsuleForm(true)}
              className="w-full h-[48px] rounded-[14px] bg-white border border-dashed border-[#C7C7CC] text-[#6E6E73] text-[14px] flex items-center justify-center gap-2 ios-active"
            >
              <Send size={14} strokeWidth={1.6} /> 投递一枚新胶囊
            </button>
          )}
        </section>

        {/* Actions */}
        <section className="mt-6 space-y-2">
          <button onClick={handleExport}
            className="w-full h-[48px] rounded-[14px] bg-white border border-[#E5E5EA]/80 text-[14px] text-[#6E6E73] flex items-center justify-center gap-2 ios-active"
          >
            <Download size={15} strokeWidth={1.6} /> 导出我的数据
          </button>
          <button onClick={logout}
            className="w-full h-[48px] rounded-[14px] bg-white border border-[#E5E5EA]/80 text-[14px] text-[#C45C5C] flex items-center justify-center gap-2 ios-active"
          >
            <LogOut size={15} strokeWidth={1.6} /> 退出登录
          </button>
        </section>

        <p className="text-center text-[11px] text-[#C7C7CC] mt-10">意义胶囊 · 记录属于你的每一个瞬间</p>
      </div>
    </div>
  );
}

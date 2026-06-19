import { Pill, Landmark, FlaskConical } from 'lucide-react';

interface BottomTabProps {
  activeTab: 'today' | 'museum' | 'lab';
  onTabChange: (tab: 'today' | 'museum' | 'lab') => void;
}

export default function BottomTab({ activeTab, onTabChange }: BottomTabProps) {
  const tabs = [
    { key: 'today' as const, label: '今日', icon: Pill },
    { key: 'museum' as const, label: '博物馆', icon: Landmark },
    { key: 'lab' as const, label: '实验室', icon: FlaskConical },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 glass border-t border-[#E5E5EA]/60 safe-bottom">
      <div className="flex items-center justify-center gap-2 h-[50px] max-w-[390px] mx-auto px-4">
        {tabs.map(({ key, label, icon: Icon }) => {
          const isActive = activeTab === key;
          return (
            <button
              key={key}
              onClick={() => onTabChange(key)}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 h-[42px] rounded-[10px] transition-colors duration-200 ${
                isActive ? 'text-[#8E7B6A]' : 'text-[#AEAEB2]'
              }`}
            >
              <Icon size={21} strokeWidth={isActive ? 1.8 : 1.4} />
              <span className="text-[10px] font-medium tracking-[0.2px]">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

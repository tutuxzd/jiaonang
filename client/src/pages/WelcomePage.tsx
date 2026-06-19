import { useStore } from '../store';

export default function WelcomePage() {
  const { loginAsGuest } = useStore();

  return (
    <div className="h-full flex flex-col items-center justify-center bg-[#F2F1F6] px-8 text-center">
      <div className="mb-10">
        <div className="w-24 h-24 mx-auto mb-6 relative">
          <div className="absolute inset-0 rounded-full bg-[#E8E1D8] pulse-ring" />
          <div className="relative w-24 h-24 rounded-full bg-white shadow-sm border border-[#E5E5EA] flex items-center justify-center capsule-breathe">
            <svg width="40" height="48" viewBox="0 0 40 48" fill="none">
              <rect x="4" y="10" width="32" height="28" rx="16" fill="#8E7B6A" opacity="0.12" />
              <rect x="4" y="10" width="16" height="28" rx="16" fill="#8E7B6A" />
              <rect x="20" y="10" width="16" height="28" rx="16" fill="#8E7B6A" opacity="0.55" />
              <line x1="20" y1="10" x2="20" y2="38" stroke="white" strokeWidth="1.5" strokeOpacity="0.4" />
            </svg>
          </div>
        </div>

        <h1 className="text-[28px] font-semibold tracking-[-0.3px] text-[#1C1C1E] mb-2">
          意义胶囊
        </h1>
        <p className="text-[15px] text-[#6E6E73] leading-relaxed max-w-[260px] mx-auto">
          每天一个微小行动
          <br />
          为自己积累意义
        </p>
      </div>

      <button
        onClick={loginAsGuest}
        className="w-full max-w-[280px] h-[50px] rounded-[14px] bg-[#1C1C1E] text-white text-[17px] font-medium ios-active"
      >
        开始体验
      </button>

      <p className="mt-5 text-[13px] text-[#AEAEB2]">
        无需注册
      </p>
    </div>
  );
}

import { useState, useRef } from 'react';
import { records } from '../api';
import { ArrowLeft, Camera, Image, X } from 'lucide-react';

interface RecordPageProps {
  suggestion: any;
  onClose: () => void;
}

export default function RecordPage({ suggestion, onClose }: RecordPageProps) {
  const [text, setText] = useState('');
  const [media, setMedia] = useState<File | null>(null);
  const [mediaPreview, setMediaPreview] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const handleMediaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMedia(file);
    const reader = new FileReader();
    reader.onload = () => setMediaPreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const removeMedia = () => { setMedia(null); setMediaPreview(null); };

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      const formData = new FormData();
      formData.append('suggestionId', suggestion.id);
      if (text.trim()) formData.append('textContent', text.trim());
      if (media) formData.append('media', media);
      await records.create(formData);
      onClose();
    } catch (err: any) {
      alert(err.response?.data?.error || '保存失败');
      setIsSaving(false);
    }
  };

  const charCount = text.length;

  return (
    <div className="h-full flex flex-col bg-[#F2F1F6] page-enter">
      <header className="flex items-center justify-between px-4 py-3 glass border-b border-[#E5E5EA]/60">
        <button onClick={onClose} className="flex items-center gap-1 text-[#6E6E73] text-[15px] h-[44px] px-1 ios-active">
          <ArrowLeft size={19} strokeWidth={1.8} />
          返回
        </button>
        <h1 className="text-[15px] font-medium text-[#1C1C1E]">时空记录</h1>
        <div className="w-16" />
      </header>

      <div className="flex-1 overflow-y-auto px-5 py-5 max-w-[390px] mx-auto w-full">
        <div className="bg-white rounded-[14px] p-4 border border-[#E5E5EA]/60 mb-4">
          <p className="text-[11px] text-[#AEAEB2] mb-1.5 font-medium tracking-[0.3px] uppercase">今日行动</p>
          <p className="text-[14px] text-[#1C1C1E] leading-relaxed serif">{suggestion?.content}</p>
        </div>

        {mediaPreview ? (
          <div className="relative mb-4">
            <img src={mediaPreview} alt="" className="w-full max-h-[260px] object-cover rounded-[14px] shadow-sm" />
            <button onClick={removeMedia} className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-black/45 flex items-center justify-center ios-active">
              <X size={14} className="text-white" strokeWidth={2} />
            </button>
          </div>
        ) : (
          <div className="flex gap-3 mb-4">
            <button onClick={() => cameraInputRef.current?.click()} className="flex-1 h-[48px] rounded-[14px] bg-white border border-[#E5E5EA]/80 text-[#6E6E73] text-[14px] flex items-center justify-center gap-2 ios-active">
              <Camera size={16} strokeWidth={1.6} /> 拍照
            </button>
            <button onClick={() => fileInputRef.current?.click()} className="flex-1 h-[48px] rounded-[14px] bg-white border border-[#E5E5EA]/80 text-[#6E6E73] text-[14px] flex items-center justify-center gap-2 ios-active">
              <Image size={16} strokeWidth={1.6} /> 选照片
            </button>
            <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" onChange={handleMediaChange} className="hidden" />
            <input ref={fileInputRef} type="file" accept="image/*,video/*" onChange={handleMediaChange} className="hidden" />
          </div>
        )}

        <div className="bg-white rounded-[14px] border border-[#E5E5EA]/60 overflow-hidden">
          <textarea
            value={text}
            onChange={(e) => { if (e.target.value.length <= 300) setText(e.target.value); }}
            placeholder="比如，那个瞬间的光线、味道或心情..."
            className="w-full h-[152px] p-4 text-[15px] text-[#1C1C1E] placeholder-[#C7C7CC] resize-none outline-none bg-transparent leading-relaxed"
          />
          <div className="flex items-center justify-end px-4 py-2.5 border-t border-[#F0F0F3]">
            <span className={`text-[12px] font-medium ${charCount > 280 ? 'text-[#C45C5C]' : 'text-[#C7C7CC]'}`}>
              {charCount}<span className="font-normal">/300</span>
            </span>
          </div>
        </div>

        <p className="text-[12px] text-[#C7C7CC] mt-4 text-center">
          记录默认仅自己可见，这是你的意义保险箱
        </p>
      </div>

      <div className="px-5 py-3 glass border-t border-[#E5E5EA]/60">
        <div className="max-w-[390px] mx-auto">
          <button
            onClick={handleSave}
            disabled={isSaving || (!text.trim() && !media)}
            className={`w-full h-[50px] rounded-[14px] text-[16px] font-medium transition-all duration-200 ${
              isSaving || (!text.trim() && !media)
                ? 'bg-[#E5E5EA] text-[#C7C7CC]'
                : 'bg-[#1C1C1E] text-white ios-active'
            }`}
          >
            {isSaving ? '保存中...' : '保存记录'}
          </button>
        </div>
      </div>
    </div>
  );
}

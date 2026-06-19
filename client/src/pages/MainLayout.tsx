import { useState, useEffect } from 'react';
import BottomTab from '../components/BottomTab';
import TodayPage from './TodayPage';
import RecordPage from './RecordPage';
import MuseumPage from './MuseumPage';
import LabPage from './LabPage';

export default function MainLayout() {
  const [activeTab, setActiveTab] = useState<'today' | 'museum' | 'lab'>('today');
  const [showRecord, setShowRecord] = useState(false);
  const [recordSuggestion, setRecordSuggestion] = useState<any>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      setRecordSuggestion(detail.suggestion);
      setShowRecord(true);
    };
    window.addEventListener('navigate-record', handler);
    return () => window.removeEventListener('navigate-record', handler);
  }, []);

  if (showRecord) {
    return (
      <RecordPage
        suggestion={recordSuggestion}
        onClose={() => {
          setShowRecord(false);
          setRecordSuggestion(null);
          setActiveTab('today');
        }}
      />
    );
  }

  return (
    <div className="h-full flex flex-col bg-[#F2F1F6]">
      <main className="flex-1 overflow-y-auto pb-[50px]">
        {activeTab === 'today' && <TodayPage />}
        {activeTab === 'museum' && <MuseumPage />}
        {activeTab === 'lab' && <LabPage />}
      </main>
      <BottomTab activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
}

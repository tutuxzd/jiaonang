import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useStore } from './store';
import WelcomePage from './pages/WelcomePage';
import MainLayout from './pages/MainLayout';

export default function App() {
  const { user, checkAuth, isLoading } = useStore();
  const [initialChecked, setInitialChecked] = useState(false);

  useEffect(() => {
    checkAuth().finally(() => setInitialChecked(true));
  }, []);

  if (!initialChecked || isLoading) {
    return (
      <div className="flex items-center justify-center h-full bg-[#F2F1F6]">
        <div className="w-8 h-8 rounded-full border-[1.5px] border-[#8E7B6A] border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={user ? <MainLayout /> : <WelcomePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

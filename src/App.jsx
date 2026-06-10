import React, { useState } from 'react';
import { Settings2, GitCommit, CalendarDays, Calendar, GraduationCap } from 'lucide-react';
import Dashboard from './components/Dashboard';
import Allotment from './components/Allotment';
import TimetableCanvas from './components/TimetableCanvas';
import TeacherSchedule from './components/TeacherSchedule';
import PrintLayout from './components/PrintLayout';
import Toast from './components/Toast';

function App() {
  const [activeTab, setActiveTab] = useState(() => {
    if (window.location.search === '?print') return 'print';
    return 'canvas';
  });
  const [toast, setToast] = useState({ visible: false, message: '', type: 'error' });

  const showToast = (message, type = 'error') => {
    setToast({ visible: true, message, type });
  };

  const handleCloseToast = () => {
    setToast(prev => ({ ...prev, visible: false }));
  };

  if (activeTab === 'print') {
    return <PrintLayout showToast={showToast} />;
  }

  return (
    <div className="min-h-screen bg-[#070b12] text-gray-100 flex flex-col font-sans select-none pb-12">
      {/* Premium Header */}
      <header className="glass sticky top-0 z-40 border-b border-white/5 py-4 px-6 md:px-12 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="relative p-2.5 bg-indigo-600/10 border border-indigo-500/30 text-indigo-400 rounded-xl glow-indigo">
            <CalendarDays className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-white via-indigo-200 to-indigo-400 bg-clip-text text-transparent tracking-tight leading-none">
              Chronos
            </h1>
            <p className="text-[10px] text-indigo-400 font-mono tracking-wider uppercase mt-1">
              College Timetable Planner
            </p>
          </div>
        </div>

        {/* Dynamic Tab Switcher */}
        <nav className="flex items-center gap-1.5 p-1 bg-black/40 border border-white/5 rounded-xl">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'dashboard'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" />
            Configuration
          </button>
          
          <button
            onClick={() => setActiveTab('allotment')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'allotment'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <GitCommit className="w-3.5 h-3.5" />
            Allotment Panel
          </button>

          <button
            onClick={() => setActiveTab('canvas')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'canvas'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            Timetable Grid
          </button>

          <button
            onClick={() => setActiveTab('teacher')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'teacher'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            Teacher Schedule
          </button>
        </nav>
      </header>

      {/* Main Workspace Frame */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-8 mt-8">
        {activeTab === 'dashboard' && <Dashboard showToast={showToast} />}
        {activeTab === 'allotment' && <Allotment showToast={showToast} />}
        {activeTab === 'canvas' && <TimetableCanvas showToast={showToast} />}
        {activeTab === 'teacher' && <TeacherSchedule showToast={showToast} />}
      </main>

      {/* Global Toast Alerts */}
      {toast.visible && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={handleCloseToast}
        />
      )}
    </div>
  );
}

export default App;

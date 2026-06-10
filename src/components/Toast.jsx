import React, { useEffect } from 'react';
import { X, CheckCircle, AlertTriangle, AlertOctagon } from 'lucide-react';

const Toast = ({ message, type = 'error', onClose, duration = 5000 }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const typeConfig = {
    success: {
      bg: 'bg-emerald-950/80 border-emerald-500/30 text-emerald-300',
      icon: <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />,
      glow: 'shadow-[0_0_15px_rgba(16,185,129,0.15)]'
    },
    error: {
      bg: 'bg-rose-950/80 border-rose-500/30 text-rose-300',
      icon: <AlertOctagon className="w-5 h-5 text-rose-400 shrink-0" />,
      glow: 'shadow-[0_0_15px_rgba(244,63,94,0.15)]'
    },
    warning: {
      bg: 'bg-amber-950/80 border-amber-500/30 text-amber-300',
      icon: <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />,
      glow: 'shadow-[0_0_15px_rgba(245,158,11,0.15)]'
    }
  };

  const current = typeConfig[type] || typeConfig.error;

  return (
    <div className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl border backdrop-blur-md transition-all duration-300 animate-toast ${current.bg} ${current.glow}`}>
      {current.icon}
      <p className="text-sm font-medium pr-2">{message}</p>
      <button 
        onClick={onClose}
        className="p-1 rounded-md hover:bg-white/10 transition-colors text-current opacity-70 hover:opacity-100"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};

export default Toast;

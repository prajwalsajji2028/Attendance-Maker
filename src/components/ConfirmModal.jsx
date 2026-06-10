import React from 'react';
import { AlertTriangle, Check, X } from 'lucide-react';

const ConfirmModal = ({ isOpen, title, message, onConfirm, onCancel }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onCancel}
      />
      
      {/* Modal Box */}
      <div className="relative glass rounded-2xl w-full max-w-md overflow-hidden p-6 shadow-2xl border border-white/10 glow-indigo animate-slide-in">
        <div className="flex gap-4">
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-xl h-fit">
            <AlertTriangle className="w-6 h-6" />
          </div>
          
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-white mb-2">{title || "Confirm Action"}</h3>
            <p className="text-sm text-gray-400 leading-relaxed mb-6">{message}</p>
            
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={onCancel}
                className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl border border-white/5 transition-all"
              >
                Cancel
              </button>
              <button
                onClick={onConfirm}
                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-lg shadow-indigo-600/20 transition-all"
              >
                <Check className="w-4 h-4" />
                Yes, Overwrite
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;

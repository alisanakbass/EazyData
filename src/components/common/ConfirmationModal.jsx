import React from "react";
import { AlertTriangle, AlertCircle, Info, X } from "lucide-react";

const ConfirmationModal = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  type = "danger", // danger, warning, info
  confirmText = "Evet, Onaylıyorum",
  cancelText = "Vazgeç",
}) => {
  if (!isOpen) return null;

  const config = {
    danger: {
      icon: AlertCircle,
      color: "text-rose-500",
      bgColor: "bg-rose-100",
      btnColor: "bg-rose-600 hover:bg-rose-700",
      shadow: "shadow-rose-200",
    },
    warning: {
      icon: AlertTriangle,
      color: "text-amber-500",
      bgColor: "bg-amber-100",
      btnColor: "bg-amber-600 hover:bg-amber-700",
      shadow: "shadow-amber-200",
    },
    info: {
      icon: Info,
      color: "text-blue-500",
      bgColor: "bg-blue-100",
      btnColor: "bg-blue-600 hover:bg-blue-700",
      shadow: "shadow-blue-200",
    },
  }[type];

  const Icon = config.icon;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Card */}
      <div className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden transform transition-all scale-100 animate-in fade-in zoom-in duration-200">
        <div className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div
              className={`w-12 h-12 rounded-2xl ${config.bgColor} flex items-center justify-center ${config.color}`}
            >
              <Icon className="w-6 h-6" />
            </div>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-xl transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <h3 className="text-xl font-black text-slate-800 mb-2">{title}</h3>
          <p className="text-sm text-slate-500 font-medium leading-relaxed mb-6">
            {message}
          </p>

          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-3 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition text-sm"
            >
              {cancelText}
            </button>
            <button
              onClick={() => {
                onConfirm();
                onClose();
              }}
              className={`flex-1 px-4 py-3 text-white rounded-xl font-bold transition text-sm shadow-lg ${config.btnColor} ${config.shadow}`}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConfirmationModal;

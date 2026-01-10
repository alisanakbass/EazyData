import React from "react";
import { LogOut, ArrowLeft } from "lucide-react";

const PersonelDashboard = ({
  user,
  handleLogout,
  currentView,
  setCurrentView,
  myProductsCount,
  children,
}) => {
  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-4 shadow-lg">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">EazyData</h1>
            <p className="text-xs text-indigo-100">{user.fullName}</p>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 bg-white/20 rounded-lg hover:bg-white/30 transition"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="max-w-md mx-auto p-4">
        {/* Header Action / Back Button */}
        {currentView !== "menu" && (
          <button
            onClick={() => setCurrentView("menu")}
            className="w-full mb-6 group flex items-center p-1 pr-4 bg-white rounded-2xl border border-slate-100 shadow-lg shadow-slate-200/40 hover:shadow-xl hover:shadow-indigo-500/10 hover:border-indigo-100 hover:translate-y-[-2px] transition-all duration-300"
          >
            <div className="p-3 bg-slate-50 rounded-xl group-hover:bg-indigo-50 transition-colors">
              <ArrowLeft className="w-5 h-5 text-slate-400 group-hover:text-indigo-600 group-hover:-translate-x-1 transition-all" />
            </div>
            <span className="flex-1 text-center font-bold text-slate-600 group-hover:text-indigo-700 transition-colors">
              Ana Menüye Dön
            </span>
          </button>
        )}

        {children}
      </main>
    </div>
  );
};

export default PersonelDashboard;

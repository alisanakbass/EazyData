import React from "react";
import { LogOut } from "lucide-react";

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
        {/* Navigation Tabs */}
        <div className="flex gap-2 mb-6">
          <button
            onClick={() => setCurrentView("wizard")}
            className={`flex-1 p-3 rounded-xl font-bold transition ${
              currentView === "wizard"
                ? "bg-indigo-600 text-white"
                : "bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            ➕ Yeni Ürün
          </button>
          <button
            onClick={() => setCurrentView("myproducts")}
            className={`flex-1 p-3 rounded-xl font-bold transition ${
              currentView === "myproducts"
                ? "bg-indigo-600 text-white"
                : "bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            📦 Ürünlerim ({myProductsCount})
          </button>
        </div>

        {children}
      </main>
    </div>
  );
};

export default PersonelDashboard;

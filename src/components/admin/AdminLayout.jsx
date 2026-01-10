import React, { useState } from "react";
import {
  Box,
  Download,
  LogOut,
  ShoppingBag,
  Users,
  CheckCircle2,
  TrendingUp,
  Settings,
} from "lucide-react";
import AdminCatalogs from "./AdminCatalogs";
import AdminInventory from "./AdminInventory";
import AdminUsers from "./AdminUsers";

const AdminLayout = ({
  user,
  handleLogout,
  inventory,
  users,
  fetchUsers,
  deleteProduct,
  setEditingProduct,
  setShowEditModal,
  brands,
  fetchBrands,
  categories,
  fetchCategories,
  authFetch,
  API_URL,
}) => {
  const [adminView, setAdminView] = useState("inventory");
  const [adminSearchQuery, setAdminSearchQuery] = useState("");
  const [adminFilterCategory, setAdminFilterCategory] = useState("");
  const [adminFilterPersonel, setAdminFilterPersonel] = useState("");
  const [newBrand, setNewBrand] = useState("");
  const [newCategory, setNewCategory] = useState("");

  const addBrand = async () => {
    if (!newBrand.trim()) return;
    try {
      const res = await authFetch(`${API_URL}/brands`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newBrand.trim(),
          createdBy: user.username,
        }),
      });
      if (res.ok) {
        setNewBrand("");
        fetchBrands();
        alert("✅ Marka eklendi!");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const deleteBrand = async (id) => {
    if (!confirm("Emin misiniz?")) return;
    try {
      const res = await authFetch(`${API_URL}/brands/${id}`, {
        method: "DELETE",
      });
      if (res.ok) fetchBrands();
    } catch (e) {
      console.error(e);
    }
  };

  const addCategory = async () => {
    if (!newCategory.trim()) return;
    try {
      const res = await authFetch(`${API_URL}/categories`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newCategory.trim(),
          createdBy: user.username,
        }),
      });
      if (res.ok) {
        setNewCategory("");
        fetchCategories();
        alert("✅ Kategori eklendi!");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const deleteCategory = async (id) => {
    if (!confirm("Emin misiniz?")) return;
    try {
      const res = await authFetch(`${API_URL}/categories/${id}`, {
        method: "DELETE",
      });
      if (res.ok) fetchCategories();
    } catch (e) {
      console.error(e);
    }
  };

  const exportExcel = async () => {
    try {
      const response = await authFetch(`${API_URL}/export/excel`);
      if (!response.ok) throw new Error("Excel export failed");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `eazydata-export-${Date.now()}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Export Error:", error);
      alert(
        "Excel dosyası indirilemedi. Lütfen yetkilerinizi ve bağlantınızı kontrol edin."
      );
    }
  };

  const exportSQL = async () => {
    try {
      const response = await authFetch(`${API_URL}/export/sql`);
      if (!response.ok) throw new Error("SQL export failed");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `eazydata-backup-${Date.now()}.sql`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Export Error:", error);
      alert("SQL dosyası indirilemedi.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans selection:bg-indigo-500 selection:text-white">
      {/* Top Navigation Bar */}
      <header className="bg-slate-800/50 backdrop-blur-xl border-b border-slate-700 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-tr from-indigo-500 to-purple-500 p-2 rounded-lg shadow-lg shadow-indigo-500/20">
              <Box className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                EazyData Admin
              </h1>
              <p className="text-[10px] text-slate-400 font-medium tracking-wide">
                YÖNETİM PANELİ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 mr-4">
              <button
                onClick={exportExcel}
                className="px-4 py-2 bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-400 border border-emerald-600/20 rounded-lg text-xs font-bold transition flex items-center gap-2"
              >
                <Download className="w-4 h-4" /> Excel
              </button>
              <button
                onClick={exportSQL}
                className="px-4 py-2 bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border border-blue-600/20 rounded-lg text-xs font-bold transition flex items-center gap-2"
              >
                <Download className="w-4 h-4" /> SQL
              </button>
            </div>

            <div className="h-8 w-px bg-slate-700 mx-2 hidden md:block"></div>

            <div className="flex items-center gap-3 pl-2">
              <div className="text-right hidden sm:block">
                <div className="text-sm font-bold text-white">
                  {user.fullName}
                </div>
                <div className="text-[10px] text-slate-400">Süper Admin</div>
              </div>
              <button
                onClick={handleLogout}
                className="p-2 bg-slate-700 hover:bg-red-500/20 hover:text-red-400 text-slate-400 rounded-lg transition-colors"
                title="Çıkış Yap"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 md:p-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Stat Card 1 */}
          <div className="group relative overflow-hidden bg-slate-800 border border-slate-700 rounded-2xl p-6 hover:border-indigo-500/50 transition-all duration-300">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <ShoppingBag className="w-24 h-24 text-indigo-400 rotate-12" />
            </div>
            <div className="relative z-10">
              <div className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">
                Toplam Stok
              </div>
              <div className="text-4xl font-black text-white mb-2">
                {inventory.length}
              </div>
              <div className="flex items-center gap-1 text-xs text-emerald-400 bg-emerald-400/10 w-fit px-2 py-1 rounded">
                <TrendingUp className="w-3 h-3" /> %12 Artış
              </div>
            </div>
          </div>

          {/* Stat Card 2 */}
          <div className="group relative overflow-hidden bg-slate-800 border border-slate-700 rounded-2xl p-6 hover:border-purple-500/50 transition-all duration-300">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <Users className="w-24 h-24 text-purple-400 rotate-12" />
            </div>
            <div className="relative z-10">
              <div className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">
                Aktif Personel
              </div>
              <div className="text-4xl font-black text-white mb-2">
                {users.filter((u) => u.role === "PERSONEL").length}
              </div>
              <div className="text-xs text-slate-500">Son 30 günde aktif</div>
            </div>
          </div>

          {/* Stat Card 3 */}
          <div className="group relative overflow-hidden bg-slate-800 border border-slate-700 rounded-2xl p-6 hover:border-emerald-500/50 transition-all duration-300">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              <CheckCircle2 className="w-24 h-24 text-emerald-400 rotate-12" />
            </div>
            <div className="relative z-10">
              <div className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">
                Bugün Eklenen
              </div>
              <div className="text-4xl font-black text-white mb-2">
                {
                  inventory.filter(
                    (i) =>
                      new Date(i.createdAt).toDateString() ===
                      new Date().toDateString()
                  ).length
                }
              </div>
              <div className="text-xs text-slate-500">24 Saatlik Akış</div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 mb-6 bg-slate-800/50 p-1.5 rounded-xl border border-slate-700 w-fit">
          {[
            { id: "inventory", label: "Envanter Yönetimi", icon: Box },
            { id: "users", label: "Personel & Kullanıcılar", icon: Users },
            {
              id: "catalogs",
              label: "Kataloglar & Tanımlar",
              icon: Settings,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setAdminView(tab.id)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all ${
                adminView === tab.id
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/25"
                  : "text-slate-400 hover:text-white hover:bg-slate-700"
              }`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Main Content Area */}
        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-1 overflow-hidden shadow-2xl">
          <div className="bg-white rounded-xl min-h-[500px]">
            {adminView === "catalogs" && (
              <div className="p-4">
                <AdminCatalogs
                  brands={brands}
                  categories={categories}
                  newBrand={newBrand}
                  setNewBrand={setNewBrand}
                  newCategory={newCategory}
                  setNewCategory={setNewCategory}
                  addBrand={addBrand}
                  deleteBrand={deleteBrand}
                  addCategory={addCategory}
                  deleteCategory={deleteCategory}
                  API_URL={API_URL}
                />
              </div>
            )}
            {adminView === "inventory" && (
              <AdminInventory
                inventory={inventory}
                adminSearchQuery={adminSearchQuery}
                setAdminSearchQuery={setAdminSearchQuery}
                adminFilterCategory={adminFilterCategory}
                setAdminFilterCategory={setAdminFilterCategory}
                adminFilterPersonel={adminFilterPersonel}
                setAdminFilterPersonel={setAdminFilterPersonel}
                setEditingProduct={setEditingProduct}
                setShowEditModal={setShowEditModal}
                deleteProduct={deleteProduct}
                authFetch={authFetch}
              />
            )}
            {adminView === "users" && (
              <div className="p-4">
                <AdminUsers
                  users={users}
                  fetchUsers={fetchUsers}
                  API_URL={API_URL}
                  authFetch={authFetch}
                />
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default AdminLayout;

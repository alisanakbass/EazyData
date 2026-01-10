import React, { useState } from "react";
import { Shield, User, Trash2, Plus, Save, X } from "lucide-react";

const AdminUsers = ({ users, fetchUsers, API_URL, authFetch }) => {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newUser, setNewUser] = useState({
    fullName: "",
    username: "",
    password: "",
    role: "PERSONEL",
  });

  const handleDelete = async (id) => {
    if (!window.confirm("Bu kullanıcıyı silmek istediğinize emin misiniz?"))
      return;
    try {
      const res = await authFetch(`${API_URL}/users/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        fetchUsers();
      } else {
        alert("Silinemedi.");
      }
    } catch (err) {
      console.error(err);
      alert("Hata oluştu.");
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    try {
      const res = await authFetch(`${API_URL}/users`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newUser),
      });

      if (res.ok) {
        setNewUser({
          fullName: "",
          username: "",
          password: "",
          role: "PERSONEL",
        });
        setShowAddForm(false);
        fetchUsers();
      } else {
        const data = await res.json();
        alert("Hata: " + (data.error || "Eklenemedi"));
      }
    } catch (err) {
      console.error(err);
      alert("Bir hata oluştu.");
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden text-slate-900">
      <div className="p-6 border-b border-slate-200 flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-800">
            Kullanıcı Yönetimi
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Sistem erişimi olan personeller
          </p>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 transition"
        >
          {showAddForm ? (
            <X className="w-4 h-4" />
          ) : (
            <Plus className="w-4 h-4" />
          )}
          {showAddForm ? "İptal" : "Yeni Personel Ekle"}
        </button>
      </div>

      {showAddForm && (
        <div className="bg-slate-50 p-6 border-b border-slate-200 animate-in slide-in-from-top-4 fade-in">
          <form
            onSubmit={handleAddUser}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
          >
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">
                Ad Soyad
              </label>
              <input
                required
                type="text"
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-slate-900"
                placeholder="Örn: Ali Yılmaz"
                value={newUser.fullName}
                onChange={(e) =>
                  setNewUser({ ...newUser, fullName: e.target.value })
                }
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">
                Kullanıcı Adı
              </label>
              <input
                required
                type="text"
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-slate-900"
                placeholder="kullanici123"
                value={newUser.username}
                onChange={(e) =>
                  setNewUser({ ...newUser, username: e.target.value })
                }
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">
                Şifre
              </label>
              <input
                required
                type="text"
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-slate-900"
                placeholder="******"
                value={newUser.password}
                onChange={(e) =>
                  setNewUser({ ...newUser, password: e.target.value })
                }
              />
            </div>
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">
                Rol
              </label>
              <select
                className="w-full p-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-slate-900"
                value={newUser.role}
                onChange={(e) =>
                  setNewUser({ ...newUser, role: e.target.value })
                }
              >
                <option value="PERSONEL">PERSONEL</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
            <div className="md:col-span-2 lg:col-span-4 flex justify-end">
              <button
                type="submit"
                className="bg-green-600 hover:bg-green-700 text-white px-6 py-2.5 rounded-lg font-bold flex items-center gap-2"
              >
                <Save className="w-4 h-4" /> Kaydet
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-bold text-slate-700 uppercase">
                Ad Soyad
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-slate-700 uppercase">
                Kullanıcı Adı
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-slate-700 uppercase">
                Rol
              </th>
              <th className="px-6 py-3 text-left text-xs font-bold text-slate-700 uppercase">
                Kayıt Tarihi
              </th>
              <th className="px-6 py-3 text-right text-xs font-bold text-slate-700 uppercase">
                İşlem
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-slate-50 group transition">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-white shadow-sm ${
                        user.role === "ADMIN"
                          ? "bg-purple-500"
                          : "bg-indigo-500"
                      }`}
                    >
                      {user.fullName
                        ? user.fullName.charAt(0).toUpperCase()
                        : "?"}
                    </div>
                    <div className="font-bold text-slate-900">
                      {user.fullName}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 text-slate-600 font-mono text-sm">
                  @{user.username}
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 w-fit border ${
                      user.role === "ADMIN"
                        ? "bg-purple-50 text-purple-700 border-purple-200"
                        : "bg-blue-50 text-blue-700 border-blue-200"
                    }`}
                  >
                    {user.role === "ADMIN" ? (
                      <Shield className="w-3 h-3 text-purple-700" />
                    ) : (
                      <User className="w-3 h-3 text-blue-700" />
                    )}
                    <span
                      className={
                        user.role === "ADMIN"
                          ? "text-purple-700"
                          : "text-blue-700"
                      }
                    >
                      {user.role}
                    </span>
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-slate-500">
                  {new Date(user.createdAt).toLocaleDateString("tr-TR")}
                </td>
                <td className="px-6 py-4 text-right">
                  <button
                    onClick={() => handleDelete(user.id)}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                    title="Sil"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {users.length === 0 && (
          <div className="p-8 text-center text-slate-400">
            Henüz kullanıcı eklenmemiş.
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminUsers;

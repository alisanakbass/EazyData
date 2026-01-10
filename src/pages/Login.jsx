import React, { useState } from "react";
import { Package, AlertCircle, Loader2 } from "lucide-react";

const Login = ({ onLogin, loading, error }) => {
  const [formData, setFormData] = useState({ username: "", password: "" });

  const handleSubmit = (e) => {
    e.preventDefault();
    onLogin(formData);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Package className="w-10 h-10 text-indigo-600" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 mb-2">EazyData</h1>
          <p className="text-slate-500">Akıllı Veri Giriş Sistemi</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-bold text-slate-700 block mb-2">
              Kullanıcı Adı
            </label>
            <input
              type="text"
              className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-4 outline-none"
              value={formData.username}
              onChange={(e) =>
                setFormData({ ...formData, username: e.target.value })
              }
              placeholder="Kullanıcı adınız"
              required
            />
          </div>
          <div>
            <label className="text-sm font-bold text-slate-700 block mb-2">
              Şifre
            </label>
            <input
              type="password"
              className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-4 outline-none"
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              placeholder="Şifreniz"
              required
            />
          </div>
          {error && (
            <div className="bg-red-50 text-red-700 p-3 rounded-xl flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              <span>{error}</span>
            </div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 text-white p-4 rounded-xl font-bold hover:bg-indigo-700 flex items-center justify-center gap-2"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              "Giriş Yap"
            )}
          </button>
        </form>
        <div className="mt-8 pt-6 border-t border-slate-200 text-center">
          <p className="text-xs text-slate-500 mb-3">🚀 Hızlı Giriş:</p>
          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => {
                setFormData({ username: "admin", password: "admin123" });
              }}
              className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-3 rounded-xl font-bold shadow-lg"
            >
              👨‍💼 Admin
            </button>
            <button
              onClick={() => {
                setFormData({
                  username: "personel1",
                  password: "personel123",
                });
              }}
              className="bg-gradient-to-r from-green-600 to-teal-600 text-white p-3 rounded-xl font-bold shadow-lg"
            >
              👤 Personel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;

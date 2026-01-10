import React from "react";
import {
  PlusCircle,
  Search,
  Trash2,
  Edit3,
  Smartphone,
  Tag,
} from "lucide-react";

const PersonelMenu = ({ setCurrentView, myProductsCount }) => {
  const menuItems = [
    {
      id: "wizard",
      title: "Ürün Ekleme",
      desc: "Yeni bir ürünü AI veya manuel olarak sisteme kaydet.",
      icon: <PlusCircle className="w-8 h-8 text-white" />,
      color: "from-blue-500 to-indigo-600",
      shadow: "shadow-blue-500/20",
    },
    {
      id: "labeling",
      title: "Barkod Etiketleme",
      desc: "Barkodu olmayan ürünlere barkod ata ve etiket yazdır.",
      icon: <Tag className="w-8 h-8 text-white" />,
      color: "from-purple-500 to-indigo-600",
      shadow: "shadow-purple-500/20",
    },
    {
      id: "update",
      title: "Ürün Güncelleme",
      desc: "İsim veya QR ile aratarak ürün bilgilerini düzenle.",
      icon: <Edit3 className="w-8 h-8 text-white" />,
      color: "from-amber-500 to-orange-600",
      shadow: "shadow-amber-500/20",
    },
    {
      id: "query",
      title: "Ürün Sorgula",
      desc: "Ürünlerin fiyat ve stok bilgisini hızlıca kontrol et.",
      icon: <Search className="w-8 h-8 text-white" />,
      color: "from-cyan-500 to-blue-500",
      shadow: "shadow-cyan-500/20",
    },
    {
      id: "delete",
      title: "Ürün Silme",
      desc: "Hatalı veya stokta kalmayan ürünleri sistemden kaldır.",
      icon: <Trash2 className="w-8 h-8 text-white" />,
      color: "from-rose-500 to-pink-600",
      shadow: "shadow-rose-500/20",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl p-6 shadow-xl shadow-slate-200/50 border border-slate-100">
        <h2 className="text-2xl font-black text-slate-800 mb-2">
          Hoş Geldin! 👋
        </h2>
        <p className="text-slate-500 text-sm leading-relaxed">
          Yapmak istediğin işlemi aşağıdan seçebilirsin. Sistemdeki toplam ürün
          sayısı:{" "}
          <span className="font-bold text-indigo-600">{myProductsCount}</span>
        </p>
      </div>

      <div className="grid gap-4">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setCurrentView(item.id)}
            className="group relative flex items-center gap-4 bg-white p-5 rounded-3xl shadow-lg shadow-slate-200/50 border border-slate-100 active:scale-[0.98] transition-all overflow-hidden"
          >
            <div
              className={`absolute top-0 left-0 w-2 h-full bg-gradient-to-b ${item.color}`}
            />

            <div
              className={`p-4 rounded-2xl bg-gradient-to-br ${item.color} ${item.shadow} group-hover:scale-110 transition-transform`}
            >
              {item.icon}
            </div>

            <div className="flex-1 text-left">
              <h3 className="font-bold text-slate-800 text-lg group-hover:text-indigo-600 transition-colors">
                {item.title}
              </h3>
              <p className="text-slate-500 text-xs leading-tight mt-1">
                {item.desc}
              </p>
            </div>
          </button>
        ))}
      </div>

      <div className="bg-indigo-50 rounded-2xl p-4 flex items-center gap-3">
        <div className="bg-indigo-100 p-2 rounded-xl text-indigo-600">
          <Smartphone className="w-5 h-5" />
        </div>
        <p className="text-indigo-800 text-[10px] font-medium leading-relaxed">
          <b>İpucu:</b> Silme ve Güncelleme işlemlerinde arama kutusuna barkod
          okutarak hızlıca ürüne ulaşabilirsin.
        </p>
      </div>
    </div>
  );
};

export default PersonelMenu;

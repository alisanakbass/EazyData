import React, { useState, useEffect } from "react";
import {
  X,
  Plus,
  Building2,
  Ruler,
  Truck,
  LayoutList,
  MapPin,
  Phone,
} from "lucide-react";

const AdminCatalogs = ({ API_URL }) => {
  const [activeTab, setActiveTab] = useState("brands");

  // Data States
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [units, setUnits] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  // Form States
  const [newItem, setNewItem] = useState("");
  const [supplierDetails, setSupplierDetails] = useState({
    contact: "",
    address: "",
  });

  const tabs = [
    { id: "brands", label: "Markalar", icon: Building2 },
    { id: "categories", label: "Kategoriler", icon: LayoutList },
    { id: "units", label: "Birimler", icon: Ruler },
    { id: "suppliers", label: "Tedarikçiler", icon: Truck },
  ];

  useEffect(() => {
    fetchData(activeTab);
  }, [activeTab]);

  const fetchData = async (type) => {
    try {
      const res = await fetch(`${API_URL}/${type}`);
      const data = await res.json();
      if (type === "brands") setBrands(data);
      if (type === "categories") setCategories(data);
      if (type === "units") setUnits(data);
      if (type === "suppliers") setSuppliers(data);
    } catch (err) {
      console.error(`Error fetching ${type}:`, err);
    }
  };

  const handleDelete = async (type, id) => {
    if (!window.confirm("Silmek istediğinize emin misiniz?")) return;
    try {
      await fetch(`${API_URL}/${type}/${id}`, { method: "DELETE" });
      fetchData(type);
    } catch (err) {
      console.error("Silinemedi:", err);
    }
  };

  const handleAdd = async (type) => {
    if (!newItem) return;
    const body =
      type === "suppliers"
        ? { name: newItem, ...supplierDetails }
        : { name: newItem };

    try {
      await fetch(`${API_URL}/${type}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      setNewItem("");
      setSupplierDetails({ contact: "", address: "" });
      fetchData(type);
    } catch (err) {
      console.error("Eklenemedi:", err);
    }
  };

  return (
    <div className="space-y-6 text-slate-900">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-slate-100">Katalog Yönetimi</h2>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-700 pb-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-6 py-3 rounded-t-xl font-bold transition-all ${
                activeTab === tab.id
                  ? "bg-white text-indigo-600 border-b-2 border-indigo-600 shadow-lg"
                  : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Content Area */}
      <div className="bg-white rounded-b-2xl rounded-tr-2xl p-6 shadow-lg min-h-[400px]">
        {/* Ekleme Formu */}
        <div className="bg-slate-50 p-4 rounded-xl mb-6 border border-slate-200">
          <h3 className="font-bold text-slate-700 mb-3 block">
            Yeni {tabs.find((t) => t.id === activeTab).label} Ekle
          </h3>
          <div className="flex flex-col md:flex-row gap-3">
            <input
              type="text"
              className="flex-1 bg-white border border-slate-300 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 outline-none text-slate-900"
              placeholder="İsim giriniz..."
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
            />

            {activeTab === "suppliers" && (
              <>
                <input
                  type="text"
                  className="flex-1 bg-white border border-slate-300 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 outline-none text-slate-900"
                  placeholder="İletişim / Tel"
                  value={supplierDetails.contact}
                  onChange={(e) =>
                    setSupplierDetails({
                      ...supplierDetails,
                      contact: e.target.value,
                    })
                  }
                />
                <input
                  type="text"
                  className="flex-1 bg-white border border-slate-300 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 outline-none text-slate-900"
                  placeholder="Adres"
                  value={supplierDetails.address}
                  onChange={(e) =>
                    setSupplierDetails({
                      ...supplierDetails,
                      address: e.target.value,
                    })
                  }
                />
              </>
            )}

            <button
              onClick={() => handleAdd(activeTab)}
              className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-indigo-700 flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Plus className="w-5 h-5" /> Ekle
            </button>
          </div>
        </div>

        {/* Liste */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {activeTab === "brands" &&
            brands.map((item) => (
              <ListItem
                key={item.id}
                item={item}
                onDelete={() => handleDelete("brands", item.id)}
                icon={Building2}
              />
            ))}
          {activeTab === "categories" &&
            categories.map((item) => (
              <ListItem
                key={item.id}
                item={item}
                onDelete={() => handleDelete("categories", item.id)}
                icon={LayoutList}
              />
            ))}
          {activeTab === "units" &&
            units.map((item) => (
              <ListItem
                key={item.id}
                item={item}
                onDelete={() => handleDelete("units", item.id)}
                icon={Ruler}
              />
            ))}
          {activeTab === "suppliers" &&
            suppliers.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-slate-100 p-4 rounded-xl shadow-sm hover:shadow-md transition group relative"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center text-orange-600">
                      <Truck className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-800">
                        {item.name}
                      </div>
                      <div className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                        <Phone className="w-3 h-3" /> {item.contact || "-"}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDelete("suppliers", item.id)}
                    className="text-slate-300 hover:text-red-500 transition"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                {item.address && (
                  <div className="mt-3 pt-3 border-t border-slate-50 text-xs text-slate-500 flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {item.address}
                  </div>
                )}
              </div>
            ))}

          {/* Empty States */}
          {activeTab === "brands" && brands.length === 0 && (
            <EmptyState msg="Henüz marka eklenmemiş" />
          )}
          {activeTab === "categories" && categories.length === 0 && (
            <EmptyState msg="Henüz kategori eklenmemiş" />
          )}
          {activeTab === "units" && units.length === 0 && (
            <EmptyState msg="Henüz birim eklenmemiş" />
          )}
          {activeTab === "suppliers" && suppliers.length === 0 && (
            <EmptyState msg="Henüz tedarikçi eklenmemiş" />
          )}
        </div>
      </div>
    </div>
  );
};

const ListItem = ({ item, onDelete, icon: Icon }) => (
  <div className="flex items-center justify-between bg-white border border-slate-200 p-4 rounded-xl hover:shadow-md transition group">
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-500 group-hover:bg-indigo-100 group-hover:text-indigo-600 transition">
        <Icon className="w-5 h-5" />
      </div>
      <span className="font-bold text-slate-700">{item.name}</span>
    </div>
    <button
      onClick={onDelete}
      className="text-slate-300 hover:text-red-500 p-2 rounded-full hover:bg-red-50 transition"
    >
      <X className="w-5 h-5" />
    </button>
  </div>
);

const EmptyState = ({ msg }) => (
  <div className="col-span-full py-12 text-center text-slate-400 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
    {msg}
  </div>
);

export default AdminCatalogs;

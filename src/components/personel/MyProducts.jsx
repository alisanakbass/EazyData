import React from "react";
import { Package } from "lucide-react";

const MyProducts = ({
  myProducts,
  searchQuery,
  setSearchQuery,
  filterCategory,
  setFilterCategory,
  setEditingProduct,
  setShowEditModal,
  deleteProduct,
  setCurrentView,
}) => {
  const filteredProducts = myProducts.filter((item) => {
    const matchesSearch =
      searchQuery === "" ||
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.barcode && item.barcode.includes(searchQuery)) ||
      (item.generated_barcode && item.generated_barcode.includes(searchQuery));
    const matchesCategory =
      filterCategory === "" || item.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl p-4 shadow-lg">
        <h2 className="text-xl font-bold mb-4">Eklediğim Ürünler</h2>

        {/* Arama ve Filtreleme */}
        <div className="space-y-3 mb-4">
          <div className="relative">
            <input
              type="text"
              placeholder="🔍 Ürün adı veya barkod ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
            />
          </div>

          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
          >
            <option value="">Tüm Kategoriler</option>
            {[
              ...new Set(myProducts.map((p) => p.category).filter(Boolean)),
            ].map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <p className="text-sm text-slate-500">
          {filteredProducts.length} ürün gösteriliyor (Toplam:{" "}
          {myProducts.length})
        </p>
      </div>

      {myProducts.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center shadow-lg">
          <Package className="w-16 h-16 mx-auto mb-4 text-slate-300" />
          <h3 className="text-lg font-bold text-slate-700 mb-2">
            Henüz ürün eklemediniz
          </h3>
          <p className="text-sm text-slate-500 mb-6">
            "Yeni Ürün" sekmesinden ürün eklemeye başlayın
          </p>
          <button
            onClick={() => setCurrentView("wizard")}
            className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold hover:bg-indigo-700"
          >
            ➕ İlk Ürünü Ekle
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredProducts.map((item) => (
            <div
              key={item.id}
              className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h4 className="font-bold text-lg text-slate-900">
                    {item.name}
                  </h4>
                  {item.brand && (
                    <p className="text-sm text-indigo-600 font-medium mt-1">
                      🏢 {item.brand}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <div className="font-bold text-indigo-600 text-xl">
                    {item.quantity}
                  </div>
                  <div className="text-[10px] text-slate-400 uppercase">
                    {item.unit}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-slate-50 p-2 rounded-lg">
                  <div className="text-slate-500 mb-1">Kategori</div>
                  <div className="font-medium text-slate-700">
                    {item.category || "-"}
                  </div>
                  {item.sub_category && (
                    <div className="text-[10px] text-slate-400 mt-1">
                      {item.sub_category} &gt; {item.product_type}
                    </div>
                  )}
                </div>
                <div className="bg-slate-50 p-2 rounded-lg">
                  <div className="text-slate-500 mb-1">Barkod</div>
                  <div className="font-medium text-slate-700 font-mono text-[10px] break-all">
                    {item.barcode || item.generated_barcode}
                    {item.generated_barcode && (
                      <span className="ml-1 text-purple-600">(Auto)</span>
                    )}
                  </div>
                </div>
                {/* Specs Display */}
                {(() => {
                  let parsedSpecs = {};
                  try {
                    parsedSpecs = JSON.parse(item.specifications || "{}");
                  } catch (e) {}
                  if (Object.keys(parsedSpecs).length > 0) {
                    return (
                      <div className="col-span-2 bg-slate-50 p-2 rounded-lg">
                        <div className="text-slate-500 mb-1">Özellikler</div>
                        <div className="flex flex-wrap gap-1">
                          {Object.entries(parsedSpecs).map(([k, v]) => (
                            <span
                              key={k}
                              className="bg-white border border-slate-200 px-1.5 py-0.5 rounded text-[10px] text-slate-600"
                            >
                              <b>{k}:</b> {v}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  }
                })()}
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span>
                    📅 {new Date(item.createdAt).toLocaleDateString("tr-TR")}
                  </span>
                  <span>
                    🕐{" "}
                    {new Date(item.createdAt).toLocaleTimeString("tr-TR", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setEditingProduct({ ...item });
                      setShowEditModal(true);
                    }}
                    className="px-3 py-1.5 bg-green-100 text-green-700 rounded-lg text-xs font-bold hover:bg-green-200 transition"
                  >
                    ✏️ Düzenle
                  </button>
                  <button
                    onClick={() => deleteProduct(item.id)}
                    className="px-3 py-1.5 bg-red-100 text-red-700 rounded-lg text-xs font-bold hover:bg-red-200 transition"
                  >
                    🗑️ Sil
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyProducts;

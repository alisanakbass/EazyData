import React, { useState } from "react";
import {
  Package,
  Search,
  Camera,
  QrCode,
  Trash2,
  Edit3,
  X,
} from "lucide-react";

const MyProducts = ({
  mode, // 'update' or 'delete'
  myProducts,
  searchQuery,
  setSearchQuery,
  filterCategory,
  setFilterCategory,
  setShowBarcodeScanner,
  deleteProduct,
  setEditingProduct,
  setShowEditModal,
}) => {
  const filteredProducts = myProducts.filter((item) => {
    // Query modunda arama boşsa hiçbir şey gösterme
    if (mode === "query" && !searchQuery) return false;

    // Barkod araması değilse ve 3 karakterden azsa tüm ürünleri göster
    // Barkod araması için minimum karakter yok
    const isBarcodeSearch =
      searchQuery &&
      ((item.barcode && item.barcode.includes(searchQuery)) ||
        (item.generated_barcode &&
          item.generated_barcode.includes(searchQuery)));

    if (!isBarcodeSearch && searchQuery.length > 0 && searchQuery.length < 3) {
      return filterCategory === "" || item.category === filterCategory;
    }

    const matchesSearch =
      searchQuery === "" ||
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.barcode && item.barcode.includes(searchQuery)) ||
      (item.generated_barcode && item.generated_barcode.includes(searchQuery));
    const matchesCategory =
      filterCategory === "" || item.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  // Sayfalama
  const [currentPage, setCurrentPage] = React.useState(1);
  const itemsPerPage = 20;
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedProducts = filteredProducts.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  // Arama veya filtre değiştiğinde sayfayı sıfırla
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterCategory]);

  const handleToggleCamera = () => {
    setShowBarcodeScanner(true);
  };

  const title =
    mode === "delete"
      ? "Ürün Silme"
      : mode === "update"
      ? "Ürün Güncelleme"
      : mode === "query"
      ? "Ürün Sorgulama"
      : "Ürün Listesi";
  const icon =
    mode === "delete" ? (
      <Trash2 className="text-rose-500" />
    ) : mode === "update" ? (
      <Edit3 className="text-amber-500" />
    ) : mode === "query" ? (
      <Search className="text-cyan-500" />
    ) : (
      <Package className="text-indigo-500" />
    );

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-3xl p-5 shadow-xl shadow-slate-200/50 border border-slate-100">
        <div className="flex items-center gap-3 mb-6">
          <div
            className={`p-3 rounded-2xl ${
              mode === "delete"
                ? "bg-rose-50"
                : mode === "update"
                ? "bg-amber-50"
                : mode === "query"
                ? "bg-cyan-50"
                : "bg-indigo-50"
            }`}
          >
            {icon}
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-800">{title}</h2>
            <p className="text-slate-500 text-xs">
              Aradığınız ürünü bulup işlem yapın.
            </p>
          </div>
        </div>

        {/* Arama ve Tarama */}
        <div className="space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="🔍 İsim veya barkod ile ara... (min. 3 karakter)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 pl-12 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all font-medium"
              />
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            </div>
            <button
              onClick={handleToggleCamera}
              className="bg-indigo-600 text-white shadow-lg shadow-indigo-200 hover:scale-105 active:scale-95 p-4 rounded-2xl transition-all flex items-center justify-center"
            >
              <QrCode className="w-6 h-6" />
            </button>
          </div>

          <div className="flex gap-2">
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="flex-1 bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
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
        </div>
      </div>

      <div className="px-2 flex justify-between items-center text-xs font-bold uppercase tracking-wider text-slate-400">
        <span>Ürün Listesi</span>
        <span>{filteredProducts.length} Kayıt</span>
      </div>

      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center shadow-xl shadow-slate-200/50 border border-slate-100">
          <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
            {mode === "query" && !searchQuery ? (
              <Search className="w-10 h-10 text-slate-300" />
            ) : (
              <Package className="w-10 h-10 text-slate-300" />
            )}
          </div>
          <h3 className="text-lg font-black text-slate-700 mb-1">
            {mode === "query" && !searchQuery
              ? "Arama Yapın"
              : "Ürün Bulunamadı"}
          </h3>
          <p className="text-xs text-slate-500 px-6 leading-relaxed">
            {mode === "query" && !searchQuery
              ? "Ürün bilgilerini görmek için yukarıdan arama yapın veya barkod okutun."
              : "Arama kriterlerinize uygun ürün bulunamadı. Lütfen tekrar deneyin."}
          </p>
        </div>
      ) : (
        <>
          <div className="grid gap-4">
            {paginatedProducts.map((item) => (
              <div
                key={item.id}
                className="bg-white p-5 rounded-3xl shadow-lg shadow-slate-200/50 border border-slate-100 hover:shadow-xl transition-all"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1 min-w-0 pr-4">
                    <h4 className="font-black text-slate-800 text-lg leading-tight truncate">
                      {item.name}
                    </h4>
                    {item.brand && (
                      <div className="flex items-center gap-1.5 mt-1">
                        <div className="w-3 h-3 bg-indigo-500 rounded-full" />
                        <span className="text-sm font-bold text-indigo-600 truncate">
                          {item.brand}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col items-end">
                    <div className="px-4 py-1.5 bg-indigo-50 text-indigo-700 rounded-2xl font-black text-xl">
                      {item.quantity}
                    </div>
                    <span className="text-[10px] font-black text-slate-400 uppercase mt-1">
                      {item.unit}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <div className="text-slate-400 text-[10px] font-black uppercase mb-1">
                      Kategori
                    </div>
                    <div className="font-bold text-slate-700 text-sm truncate">
                      {item.category || "-"}
                    </div>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <div className="text-slate-400 text-[10px] font-black uppercase mb-1">
                      Barkod
                    </div>
                    <div className="font-mono text-slate-700 text-[10px] break-all leading-tight">
                      {item.barcode || item.generated_barcode}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-4 pt-4 border-t border-slate-100">
                  <div className="text-[10px] font-bold text-slate-400">
                    📅 {new Date(item.createdAt).toLocaleDateString("tr-TR")}
                  </div>

                  <div className="flex gap-2">
                    {(mode === "update" || !mode) && (
                      <button
                        onClick={() => {
                          setEditingProduct({ ...item });
                          setShowEditModal(true);
                        }}
                        className="flex items-center gap-2 px-6 py-3 bg-amber-500 text-white rounded-2xl text-xs font-black shadow-lg shadow-amber-200 hover:bg-amber-600 hover:-translate-y-0.5 active:translate-y-0 transition-all"
                      >
                        <Edit3 className="w-4 h-4" />
                        DÜZENLE
                      </button>
                    )}
                    {(mode === "delete" || !mode) && (
                      <button
                        onClick={() => deleteProduct(item.id)}
                        className="flex items-center gap-2 px-6 py-3 bg-rose-500 text-white rounded-2xl text-xs font-black shadow-lg shadow-rose-200 hover:bg-rose-600 hover:-translate-y-0.5 active:translate-y-0 transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                        SİL
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Sayfalama */}
          {totalPages > 1 && (
            <div className="bg-white rounded-3xl p-4 shadow-lg border border-slate-100 flex items-center justify-between">
              <div className="text-sm text-slate-600 font-medium">
                Sayfa {currentPage} / {totalPages} ({filteredProducts.length}{" "}
                ürün)
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  ← Önceki
                </button>
                <button
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  disabled={currentPage === totalPages}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Sonraki →
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Spacer for bottom */}
      <div className="h-8" />
    </div>
  );
};

export default MyProducts;

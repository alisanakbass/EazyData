import React, { useState, useEffect } from "react";
import { Printer, Tag, CheckCircle, AlertCircle, Download } from "lucide-react";
import toast from "react-hot-toast";

const BarcodeLabeling = ({ authFetch, API_URL }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProducts, setSelectedProducts] = useState(new Set());
  const [showPrintPreview, setShowPrintPreview] = useState(false);

  // Arama ve Filtreleme
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("");

  // Sayfalama
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  useEffect(() => {
    fetchProductsWithoutBarcode();
  }, []);

  const fetchProductsWithoutBarcode = async () => {
    setLoading(true);
    try {
      const res = await authFetch(`${API_URL}/products?all=true&limit=10000`);
      const result = await res.json();
      const data = result.data || result; // Yeni format desteği
      // Barkodu olmayan ürünleri filtrele
      const withoutBarcode = data.filter(
        (p) => !p.barcode || p.barcode.trim() === ""
      );
      setProducts(withoutBarcode);
    } catch (error) {
      console.error(error);
      toast.error("Ürünler yüklenemedi");
    } finally {
      setLoading(false);
    }
  };

  // EAN-13 Barkod Üretici
  const generateEAN13 = () => {
    let code = "";
    for (let i = 0; i < 12; i++) {
      code += Math.floor(Math.random() * 10);
    }
    let sum = 0;
    for (let i = 0; i < 12; i++) {
      sum += parseInt(code[i]) * (i % 2 === 0 ? 1 : 3);
    }
    const checkDigit = (10 - (sum % 10)) % 10;
    return code + checkDigit;
  };

  const assignBarcode = async (productId) => {
    const newBarcode = generateEAN13();
    try {
      const product = products.find((p) => p.id === productId);
      const res = await authFetch(`${API_URL}/products/${productId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...product,
          barcode: newBarcode,
        }),
      });

      if (res.ok) {
        toast.success("Barkod atandı!");
        // Ürünü listeden çıkar
        setProducts((prev) => prev.filter((p) => p.id !== productId));
        setSelectedProducts((prev) => {
          const newSet = new Set(prev);
          newSet.delete(productId);
          return newSet;
        });
      } else {
        toast.error("Barkod atanamadı");
      }
    } catch (error) {
      console.error(error);
      toast.error("Bir hata oluştu");
    }
  };

  const toggleSelect = (id) => {
    setSelectedProducts((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const selectAll = () => {
    if (selectedProducts.size === paginatedProducts.length) {
      setSelectedProducts(new Set());
    } else {
      setSelectedProducts(new Set(paginatedProducts.map((p) => p.id)));
    }
  };

  const printLabels = () => {
    if (selectedProducts.size === 0) {
      toast.error("Lütfen en az bir ürün seçin");
      return;
    }
    setShowPrintPreview(true);
  };

  const handlePrint = () => {
    window.print();
  };

  // Filtreleme ve Arama
  const filteredProducts = products.filter((product) => {
    // Minimum 3 karakter kontrolü
    const matchesSearch =
      searchQuery.length < 3 ||
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (product.brand &&
        product.brand.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesCategory =
      filterCategory === "" || product.category === filterCategory;

    return matchesSearch && matchesCategory;
  });

  // Sayfalama
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedProducts = filteredProducts.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  // Kategorileri al
  const categories = [
    ...new Set(products.map((p) => p.category).filter(Boolean)),
  ];

  const selectedProductsList = products.filter((p) =>
    selectedProducts.has(p.id)
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 rounded-3xl p-6 shadow-xl text-white">
        <div className="flex items-center gap-3 mb-2">
          <Tag className="w-8 h-8" />
          <h1 className="text-2xl font-black">Barkod Etiketleme</h1>
        </div>
        <p className="text-purple-100 text-sm">
          Barkodu olmayan ürünlere barkod atayın ve etiket yazdırın
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl p-4 shadow-lg border border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-orange-50 rounded-xl flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-orange-600" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-800">
                {products.length}
              </div>
              <div className="text-xs text-slate-500 font-medium">
                Barkod Bekliyor
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl p-4 shadow-lg border border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-indigo-600" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-800">
                {selectedProducts.size}
              </div>
              <div className="text-xs text-slate-500 font-medium">Seçili</div>
            </div>
          </div>
        </div>
      </div>

      {/* Arama ve Filtreleme */}
      {products.length > 0 && (
        <div className="bg-white rounded-2xl p-4 shadow-lg border border-slate-100">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="relative">
              <input
                type="text"
                placeholder="🔍 Ürün veya marka ara... (min. 3 karakter)"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 outline-none text-slate-900 placeholder:text-slate-400"
              />
            </div>
            <div className="relative">
              <select
                value={filterCategory}
                onChange={(e) => {
                  setFilterCategory(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-purple-500 outline-none text-slate-900 appearance-none cursor-pointer"
              >
                <option value="">Tüm Kategoriler</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>
          {filteredProducts.length < products.length && (
            <div className="mt-3 text-sm text-slate-600 bg-purple-50 px-3 py-2 rounded-lg">
              📊 {filteredProducts.length} / {products.length} ürün gösteriliyor
            </div>
          )}
        </div>
      )}

      {/* Actions */}
      {products.length > 0 && (
        <div className="bg-white rounded-2xl p-4 shadow-lg border border-slate-100">
          <div className="flex gap-3">
            <button
              onClick={selectAll}
              className="flex-1 bg-slate-100 text-slate-700 px-4 py-3 rounded-xl font-bold hover:bg-slate-200 transition"
            >
              {selectedProducts.size === products.length
                ? "Seçimi Kaldır"
                : "Tümünü Seç"}
            </button>
            <button
              onClick={printLabels}
              disabled={selectedProducts.size === 0}
              className="flex-1 bg-indigo-600 text-white px-4 py-3 rounded-xl font-bold hover:bg-indigo-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <Printer className="w-5 h-5" />
              Etiket Yazdır ({selectedProducts.size})
            </button>
          </div>
        </div>
      )}

      {/* Product List */}
      {loading ? (
        <div className="bg-white rounded-2xl p-12 text-center shadow-lg">
          <div className="animate-spin w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-slate-500 font-medium">Yükleniyor...</p>
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center shadow-lg">
          <CheckCircle className="w-16 h-16 text-emerald-500 mx-auto mb-4" />
          <h3 className="text-xl font-black text-slate-800 mb-2">
            Harika! Tüm Ürünlerin Barkodu Var
          </h3>
          <p className="text-slate-500">
            Barkod ataması gereken ürün bulunmuyor.
          </p>
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center shadow-lg">
          <AlertCircle className="w-16 h-16 text-orange-500 mx-auto mb-4" />
          <h3 className="text-xl font-black text-slate-800 mb-2">
            Sonuç Bulunamadı
          </h3>
          <p className="text-slate-500">
            Arama kriterlerinize uygun ürün bulunamadı.
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {paginatedProducts.map((product) => (
              <div
                key={product.id}
                className={`bg-white rounded-2xl p-4 shadow-lg border-2 transition-all ${
                  selectedProducts.has(product.id)
                    ? "border-indigo-500 bg-indigo-50"
                    : "border-slate-100"
                }`}
              >
                <div className="flex items-center gap-4">
                  <input
                    type="checkbox"
                    checked={selectedProducts.has(product.id)}
                    onChange={() => toggleSelect(product.id)}
                    className="w-5 h-5 rounded border-2 border-slate-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-black text-slate-800 truncate">
                      {product.name}
                    </h4>
                    <div className="flex items-center gap-2 mt-1">
                      {product.brand && (
                        <span className="text-xs bg-slate-100 px-2 py-1 rounded-lg font-medium text-slate-600">
                          {product.brand}
                        </span>
                      )}
                      {product.category && (
                        <span className="text-xs bg-purple-50 px-2 py-1 rounded-lg font-medium text-purple-600">
                          {product.category}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => assignBarcode(product.id)}
                    className="bg-emerald-600 text-white px-4 py-2 rounded-xl font-bold hover:bg-emerald-700 transition text-sm flex items-center gap-2"
                  >
                    <Tag className="w-4 h-4" />
                    Barkod Ata
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Sayfalama */}
          {totalPages > 1 && (
            <div className="bg-white rounded-2xl p-4 shadow-lg border border-slate-100 flex items-center justify-between">
              <div className="text-sm text-slate-600">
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
                  className="px-4 py-2 bg-purple-600 text-white rounded-xl font-bold hover:bg-purple-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Sonraki →
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Print Preview Modal */}
      {showPrintPreview && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-6 border-b border-slate-200 flex items-center justify-between print:hidden">
              <h2 className="text-xl font-black text-slate-800">
                Etiket Önizleme
              </h2>
              <div className="flex gap-2">
                <button
                  onClick={handlePrint}
                  className="bg-indigo-600 text-white px-4 py-2 rounded-xl font-bold hover:bg-indigo-700 transition flex items-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  Yazdır
                </button>
                <button
                  onClick={() => setShowPrintPreview(false)}
                  className="bg-slate-200 text-slate-700 px-4 py-2 rounded-xl font-bold hover:bg-slate-300 transition"
                >
                  Kapat
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <div id="print-area" className="grid grid-cols-2 gap-4">
                {selectedProductsList.map((product) => {
                  const barcode = generateEAN13();
                  return (
                    <div
                      key={product.id}
                      className="border-2 border-slate-800 p-4 rounded-lg bg-white"
                      style={{ pageBreakInside: "avoid" }}
                    >
                      <div className="text-center">
                        {/* Ürün İsmi - Üstte ve Belirgin */}
                        <div className="bg-slate-800 text-white px-3 py-2 rounded-lg mb-3">
                          <div className="font-black text-base leading-tight">
                            {product.name}
                          </div>
                          {product.brand && (
                            <div className="text-xs opacity-80 mt-1">
                              {product.brand}
                            </div>
                          )}
                        </div>

                        {/* Barkod */}
                        <div className="bg-white p-2 rounded-lg inline-block border border-slate-200">
                          <svg
                            className="mx-auto"
                            width="200"
                            height="80"
                            dangerouslySetInnerHTML={{
                              __html: generateBarcodeSVG(barcode),
                            }}
                          />
                        </div>

                        {/* Barkod Numarası */}
                        <div className="font-mono text-lg font-bold mt-2 text-slate-800">
                          {barcode}
                        </div>

                        {/* Kategori Bilgisi */}
                        {product.category && (
                          <div className="text-xs text-slate-500 mt-2 font-medium">
                            📁 {product.category}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .print\\:hidden {
            display: none !important;
          }
          #print-area,
          #print-area * {
            visibility: visible;
          }
          #print-area {
            position: absolute;
            left: 0;
            top: 0;
          }
        }
      `}</style>
    </div>
  );
};

// Basit barkod SVG üretici (görsel için)
function generateBarcodeSVG(code) {
  const bars = code
    .split("")
    .map((digit, i) => {
      const width = i % 2 === 0 ? 2 : 3;
      const x = i * 15;
      return `<rect x="${x}" y="0" width="${width}" height="60" fill="black"/>`;
    })
    .join("");

  return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 80">
      ${bars}
      <text x="100" y="75" text-anchor="middle" font-size="10" font-family="monospace">${code}</text>
    </svg>
  `;
}

export default BarcodeLabeling;

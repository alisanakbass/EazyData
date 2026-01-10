import React, { useState, useMemo } from "react";
import {
  Barcode,
  Search,
  Filter,
  Calendar,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  TrendingUp,
  Trash2,
  CheckSquare,
  Square,
  X,
  BarChart3,
  PieChart,
  Download,
  Upload,
  FileSpreadsheet,
} from "lucide-react";
import toast from "react-hot-toast";

// Skeleton Loading Component
const SkeletonRow = () => (
  <tr className="animate-pulse">
    <td className="px-6 py-4">
      <div className="h-4 bg-slate-200 rounded w-3/4 mb-2"></div>
      <div className="h-3 bg-slate-100 rounded w-1/2"></div>
    </td>
    <td className="px-6 py-4">
      <div className="h-4 bg-slate-200 rounded w-20"></div>
    </td>
    <td className="px-6 py-4">
      <div className="h-4 bg-slate-200 rounded w-24"></div>
    </td>
    <td className="px-6 py-4">
      <div className="h-4 bg-slate-200 rounded w-28"></div>
    </td>
    <td className="px-6 py-4">
      <div className="h-4 bg-slate-200 rounded w-16"></div>
    </td>
    <td className="px-6 py-4">
      <div className="h-4 bg-slate-200 rounded w-16"></div>
    </td>
    <td className="px-6 py-4">
      <div className="h-4 bg-slate-200 rounded w-20"></div>
    </td>
    <td className="px-6 py-4">
      <div className="h-4 bg-slate-200 rounded w-16"></div>
    </td>
    <td className="px-6 py-4">
      <div className="h-6 bg-slate-200 rounded w-16"></div>
    </td>
  </tr>
);

const AdminInventory = ({
  inventory,
  adminSearchQuery,
  setAdminSearchQuery,
  adminFilterCategory,
  setAdminFilterCategory,
  adminFilterPersonel,
  setAdminFilterPersonel,
  setEditingProduct,
  setShowEditModal,
  deleteProduct,
  loading = false,
  onBulkDelete,
  authFetch, // Add authFetch to props
}) => {
  const fileInputRef = React.useRef(null);
  const [isImporting, setIsImporting] = useState(false);

  // Excel Import Handler
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsImporting(true);
    const toastId = toast.loading("Excel dosyası okunuyor...");

    try {
      const XLSX = await import("xlsx");
      const reader = new FileReader();

      reader.onload = async (evt) => {
        try {
          const bstr = evt.target.result;
          const workbook = XLSX.read(bstr, { type: "binary" });
          const wsname = workbook.SheetNames[0];
          const ws = workbook.Sheets[wsname];
          const data = XLSX.utils.sheet_to_json(ws);

          if (!data || data.length === 0) {
            toast.error("Dosya boş veya okunamadı", { id: toastId });
            return;
          }

          toast.loading(`${data.length} satır işleniyor...`, { id: toastId });

          // Normalize keys
          const products = data
            .map((row) => {
              // Excel başlık eşleştirme (Case insensitive & Trimmed)
              const getVal = (keys) => {
                for (const k of Object.keys(row)) {
                  if (
                    keys.some(
                      (key) => k.trim().toLowerCase() === key.toLowerCase()
                    )
                  ) {
                    return row[k];
                  }
                }
                return null;
              };

              // Tırnak işaretlerini ve gereksiz boşlukları temizle
              const cleanValue = (value) => {
                if (!value) return value;
                return String(value)
                  .trim()
                  .replace(/^["']+|["']+$/g, ""); // Başta ve sondaki tırnak işaretlerini kaldır
              };

              return {
                name: cleanValue(
                  getVal([
                    "ADI", // STOKLAR.xls için
                    "Ürün Adı",
                    "Ürün İsmi",
                    "Name",
                    "Product Name",
                    "Malzeme Adı",
                  ])
                ),
                barcode: cleanValue(
                  getVal([
                    "BARKOD", // STOKLAR.xls için (KODU değil!)
                    "Barkod",
                    "Barcode",
                    "Barkod No",
                    "Barcode No",
                  ])
                ),
                quantity:
                  getVal([
                    "Stok",
                    "Miktar",
                    "Adet",
                    "Quantity",
                    "Stock",
                    "Mevcut",
                  ]) || 0, // Bulunamazsa 0
                salePrice:
                  getVal([
                    "Fiyat",
                    "Satış Fiyatı",
                    "Price",
                    "Sale Price",
                    "Birim Fiyat",
                  ]) || 0,
                purchasePrice:
                  getVal(["Alış Fiyatı", "Purchase Price", "Maliyet"]) || 0,
                brand: cleanValue(getVal(["Marka", "Brand"])),
                category: cleanValue(getVal(["Kategori", "Category", "Grup"])),
              };
            })
            .filter((p) => p.name); // İsimsiz satırları atla

          // Send to Backend
          const res = await authFetch("/api/products/import", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ products }),
          });

          const result = await res.json();

          if (res.ok) {
            toast.success(
              `İşlem Tamamlandı!
              ✅ Eklenen: ${result.stats.inserted}
              🔄 Güncellenen: ${result.stats.updated}
              ❌ Hatalı: ${result.stats.failed}`,
              { id: toastId, duration: 5000 }
            );
            // Sayfayı yenilemeye gerek yok, websocket hallediyor ama yine de refetch tetiklenebilir
          } else {
            throw new Error(result.error || "Import başarısız");
          }
        } catch (err) {
          console.error(err);
          toast.error("Veri işlenirken hata oluştu: " + err.message, {
            id: toastId,
          });
        } finally {
          setIsImporting(false);
          if (fileInputRef.current) fileInputRef.current.value = "";
        }
      };

      reader.readAsBinaryString(file);
    } catch (err) {
      console.error(err);
      toast.error("Kütüphane yüklenemedi: " + err.message, { id: toastId });
      setIsImporting(false);
    }
  };
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);

  // Date filter state
  const [dateFilter, setDateFilter] = useState("all");
  const [customDateStart, setCustomDateStart] = useState("");
  const [customDateEnd, setCustomDateEnd] = useState("");

  // Stock alert threshold
  const [showLowStock, setShowLowStock] = useState(false);

  // Bulk selection state
  const [selectedItems, setSelectedItems] = useState(new Set());
  const [selectMode, setSelectMode] = useState(false);

  // Advanced search state
  const [searchField, setSearchField] = useState("all"); // all, name, barcode, brand, category

  // Reports view
  const [showReports, setShowReports] = useState(false);

  // Date filter logic
  const getDateFilteredProducts = (products) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    switch (dateFilter) {
      case "today":
        return products.filter((item) => {
          const itemDate = new Date(item.createdAt);
          return itemDate >= today;
        });
      case "week":
        const weekAgo = new Date(today);
        weekAgo.setDate(weekAgo.getDate() - 7);
        return products.filter((item) => new Date(item.createdAt) >= weekAgo);
      case "month":
        const monthAgo = new Date(today);
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        return products.filter((item) => new Date(item.createdAt) >= monthAgo);
      case "custom":
        if (!customDateStart && !customDateEnd) return products;
        return products.filter((item) => {
          const itemDate = new Date(item.createdAt);
          const start = customDateStart
            ? new Date(customDateStart)
            : new Date(0);
          const end = customDateEnd
            ? new Date(customDateEnd + "T23:59:59")
            : new Date();
          return itemDate >= start && itemDate <= end;
        });
      default:
        return products;
    }
  };

  // Advanced search filter
  const advancedSearch = (item) => {
    if (adminSearchQuery === "") return true;

    // Barkod araması için minimum karakter yok, diğerleri için en az 3 karakter
    if (searchField !== "barcode" && adminSearchQuery.length < 3) return true;

    const query = adminSearchQuery.toLowerCase();

    switch (searchField) {
      case "name":
        return item.name.toLowerCase().includes(query);
      case "barcode":
        return (
          (item.barcode && item.barcode.includes(adminSearchQuery)) ||
          (item.generated_barcode &&
            item.generated_barcode.includes(adminSearchQuery))
        );
      case "brand":
        return item.brand && item.brand.toLowerCase().includes(query);
      case "category":
        return item.category && item.category.toLowerCase().includes(query);
      default: // all
        return (
          item.name.toLowerCase().includes(query) ||
          (item.barcode && item.barcode.includes(adminSearchQuery)) ||
          (item.generated_barcode &&
            item.generated_barcode.includes(adminSearchQuery)) ||
          (item.brand && item.brand.toLowerCase().includes(query)) ||
          (item.category && item.category.toLowerCase().includes(query))
        );
    }
  };

  // Filter products
  const filteredProducts = useMemo(() => {
    let result = inventory.filter((item) => {
      const matchesSearch = advancedSearch(item);
      const matchesCategory =
        adminFilterCategory === "" || item.category === adminFilterCategory;
      const matchesPersonel =
        adminFilterPersonel === "" ||
        (item.createdByName || item.createdBy) === adminFilterPersonel;
      return matchesSearch && matchesCategory && matchesPersonel;
    });

    result = getDateFilteredProducts(result);

    if (showLowStock) {
      result = result.filter((item) => {
        const qty = parseFloat(item.quantity) || 0;
        const minStock = parseFloat(item.minStock) || 5;
        return qty <= minStock;
      });
    }

    return result;
  }, [
    inventory,
    adminSearchQuery,
    searchField,
    adminFilterCategory,
    adminFilterPersonel,
    dateFilter,
    customDateStart,
    customDateEnd,
    showLowStock,
  ]);

  // Pagination logic
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedProducts = filteredProducts.slice(
    startIndex,
    startIndex + itemsPerPage
  );

  // Reset to page 1 when filters change
  const handleFilterChange = (setter) => (value) => {
    setter(value);
    setCurrentPage(1);
  };

  // Calculate low stock count
  const lowStockCount = inventory.filter((item) => {
    const qty = parseFloat(item.quantity) || 0;
    const minStock = parseFloat(item.minStock) || 5;
    return qty <= minStock;
  }).length;

  // Calculate totals for price summary
  const priceSummary = useMemo(() => {
    let totalPurchase = 0;
    let totalSale = 0;
    filteredProducts.forEach((item) => {
      const qty = parseFloat(item.quantity) || 1;
      totalPurchase += (parseFloat(item.purchasePrice) || 0) * qty;
      totalSale += (parseFloat(item.salePrice) || 0) * qty;
    });
    return {
      totalPurchase,
      totalSale,
      profit: totalSale - totalPurchase,
      profitMargin:
        totalPurchase > 0
          ? (((totalSale - totalPurchase) / totalPurchase) * 100).toFixed(1)
          : 0,
    };
  }, [filteredProducts]);

  // Reports data
  const reportsData = useMemo(() => {
    // Category distribution
    const categoryCount = {};
    inventory.forEach((item) => {
      const cat = item.category || "Diğer";
      categoryCount[cat] = (categoryCount[cat] || 0) + 1;
    });

    // Personnel statistics
    const personnelStats = {};
    inventory.forEach((item) => {
      const person = item.createdByName || item.createdBy || "Bilinmeyen";
      if (!personnelStats[person]) {
        personnelStats[person] = { count: 0, totalValue: 0 };
      }
      personnelStats[person].count += 1;
      personnelStats[person].totalValue +=
        (parseFloat(item.salePrice) || 0) * (parseFloat(item.quantity) || 1);
    });

    // Daily additions (last 7 days)
    const dailyAdditions = {};
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      const dateStr = date.toLocaleDateString("tr-TR");
      dailyAdditions[dateStr] = 0;
    }
    inventory.forEach((item) => {
      const dateStr = new Date(item.createdAt).toLocaleDateString("tr-TR");
      if (dailyAdditions.hasOwnProperty(dateStr)) {
        dailyAdditions[dateStr]++;
      }
    });

    return { categoryCount, personnelStats, dailyAdditions };
  }, [inventory]);

  // Bulk selection handlers
  const toggleSelectItem = (id) => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedItems(newSelected);
  };

  const selectAll = () => {
    if (selectedItems.size === paginatedProducts.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(paginatedProducts.map((p) => p.id)));
    }
  };

  const handleBulkDelete = async () => {
    if (selectedItems.size === 0) return;
    if (!window.confirm(`${selectedItems.size} ürün silinecek. Emin misiniz?`))
      return;

    for (const id of selectedItems) {
      await deleteProduct(id, true); // true = skip confirm
    }
    setSelectedItems(new Set());
    setSelectMode(false);
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden text-slate-900">
      <div className="p-6 border-b border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <h2 className="text-xl font-bold text-slate-800">Tüm Ürünler</h2>

          <div className="flex items-center gap-2">
            {/* Reports Toggle */}
            {/* Import Button */}
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              className="hidden"
              accept=".xlsx, .xls, .csv"
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isImporting}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm transition ${
                isImporting
                  ? "bg-slate-100 text-slate-400 cursor-wait"
                  : "bg-emerald-50 text-emerald-600 border border-emerald-200 hover:bg-emerald-100"
              }`}
            >
              {isImporting ? (
                <div className="animate-spin mr-1">⏳</div>
              ) : (
                <FileSpreadsheet className="w-4 h-4" />
              )}
              Excel Yükle
            </button>

            <button
              onClick={() => setShowReports(!showReports)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm transition ${
                showReports
                  ? "bg-purple-600 text-white"
                  : "bg-purple-50 text-purple-600 border border-purple-200 hover:bg-purple-100"
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              Raporlar
            </button>

            {/* Bulk Select Toggle */}
            <button
              onClick={() => {
                setSelectMode(!selectMode);
                setSelectedItems(new Set());
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm transition ${
                selectMode
                  ? "bg-indigo-600 text-white"
                  : "bg-indigo-50 text-indigo-600 border border-indigo-200 hover:bg-indigo-100"
              }`}
            >
              <CheckSquare className="w-4 h-4" />
              Toplu İşlem
            </button>

            {/* Low Stock Alert Badge */}
            {lowStockCount > 0 && (
              <button
                onClick={() => {
                  setShowLowStock(!showLowStock);
                  setCurrentPage(1);
                }}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm transition ${
                  showLowStock
                    ? "bg-red-600 text-white"
                    : "bg-red-50 text-red-600 border border-red-200 hover:bg-red-100"
                }`}
              >
                <AlertTriangle className="w-4 h-4" />
                {lowStockCount} Düşük Stok
              </button>
            )}
          </div>
        </div>

        {/* Bulk Actions Bar */}
        {selectMode && selectedItems.size > 0 && (
          <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 mb-4 flex items-center justify-between animate-in slide-in-from-top-2">
            <span className="font-bold text-indigo-700">
              {selectedItems.size} ürün seçildi
            </span>
            <div className="flex gap-2">
              <button
                onClick={handleBulkDelete}
                className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg font-bold text-sm hover:bg-red-700 transition"
              >
                <Trash2 className="w-4 h-4" />
                Seçilenleri Sil
              </button>
              <button
                onClick={() => setSelectedItems(new Set())}
                className="flex items-center gap-2 px-4 py-2 bg-slate-200 text-slate-700 rounded-lg font-bold text-sm hover:bg-slate-300 transition"
              >
                <X className="w-4 h-4" />
                Seçimi Temizle
              </button>
            </div>
          </div>
        )}

        {/* Reports Section */}
        {showReports && (
          <div className="bg-gradient-to-br from-purple-50 to-indigo-50 border border-purple-200 rounded-xl p-6 mb-4 animate-in fade-in slide-in-from-top-2">
            <h3 className="text-lg font-bold text-purple-800 mb-4 flex items-center gap-2">
              <PieChart className="w-5 h-5" />
              Envanter Raporları
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Category Distribution */}
              <div className="bg-white rounded-xl p-4 shadow-sm">
                <h4 className="font-bold text-slate-700 text-sm mb-3">
                  📊 Kategori Dağılımı
                </h4>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {Object.entries(reportsData.categoryCount)
                    .sort((a, b) => b[1] - a[1])
                    .map(([cat, count]) => (
                      <div
                        key={cat}
                        className="flex items-center justify-between"
                      >
                        <span className="text-sm text-slate-600 truncate flex-1">
                          {cat}
                        </span>
                        <div className="flex items-center gap-2">
                          <div className="w-20 h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-purple-500 rounded-full"
                              style={{
                                width: `${(count / inventory.length) * 100}%`,
                              }}
                            ></div>
                          </div>
                          <span className="text-xs font-bold text-slate-700 w-8 text-right">
                            {count}
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Personnel Stats */}
              <div className="bg-white rounded-xl p-4 shadow-sm">
                <h4 className="font-bold text-slate-700 text-sm mb-3">
                  👤 Personel Performansı
                </h4>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {Object.entries(reportsData.personnelStats)
                    .sort((a, b) => b[1].count - a[1].count)
                    .map(([person, stats]) => (
                      <div
                        key={person}
                        className="flex items-center justify-between"
                      >
                        <span className="text-sm text-slate-600 truncate flex-1">
                          {person}
                        </span>
                        <div className="text-right">
                          <div className="text-xs font-bold text-indigo-600">
                            {stats.count} ürün
                          </div>
                          <div className="text-[10px] text-slate-400">
                            ₺{stats.totalValue.toLocaleString("tr-TR")}
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Daily Additions Chart */}
              <div className="bg-white rounded-xl p-4 shadow-sm">
                <h4 className="font-bold text-slate-700 text-sm mb-3">
                  📈 Son 7 Gün
                </h4>
                <div className="flex items-end justify-between h-24 gap-1">
                  {Object.entries(reportsData.dailyAdditions).map(
                    ([date, count]) => {
                      const maxCount = Math.max(
                        ...Object.values(reportsData.dailyAdditions),
                        1
                      );
                      const height = (count / maxCount) * 100;
                      return (
                        <div
                          key={date}
                          className="flex flex-col items-center flex-1"
                        >
                          <span className="text-[10px] text-slate-600 font-bold mb-1">
                            {count}
                          </span>
                          <div
                            className="w-full bg-gradient-to-t from-indigo-500 to-purple-500 rounded-t transition-all"
                            style={{ height: `${Math.max(height, 4)}%` }}
                          ></div>
                          <span className="text-[8px] text-slate-400 mt-1">
                            {date.split(".")[0]}
                          </span>
                        </div>
                      );
                    }
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Price Summary Cards */}
        {(priceSummary.totalPurchase > 0 || priceSummary.totalSale > 0) && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
              <div className="text-xs text-slate-500 font-medium">
                Alış Toplamı
              </div>
              <div className="text-lg font-bold text-slate-800">
                ₺{priceSummary.totalPurchase.toLocaleString("tr-TR")}
              </div>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
              <div className="text-xs text-slate-500 font-medium">
                Satış Toplamı
              </div>
              <div className="text-lg font-bold text-emerald-600">
                ₺{priceSummary.totalSale.toLocaleString("tr-TR")}
              </div>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
              <div className="text-xs text-slate-500 font-medium">
                Potansiyel Kar
              </div>
              <div
                className={`text-lg font-bold ${
                  priceSummary.profit >= 0 ? "text-emerald-600" : "text-red-600"
                }`}
              >
                ₺{priceSummary.profit.toLocaleString("tr-TR")}
              </div>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-200">
              <div className="text-xs text-slate-500 font-medium">
                Kar Marjı
              </div>
              <div className="text-lg font-bold text-indigo-600 flex items-center gap-1">
                <TrendingUp className="w-4 h-4" />%{priceSummary.profitMargin}
              </div>
            </div>
          </div>
        )}

        {/* Advanced Search */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-3">
          <div className="relative md:col-span-2">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
            <input
              type="text"
              placeholder={
                searchField === "barcode"
                  ? "Barkod numarası girin..."
                  : "Ara... (min. 3 karakter)"
              }
              value={adminSearchQuery}
              onChange={(e) =>
                handleFilterChange(setAdminSearchQuery)(e.target.value)
              }
              className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl pl-10 pr-3 py-3 focus:ring-2 focus:ring-indigo-500 outline-none text-slate-900 placeholder:text-slate-400"
            />
          </div>

          {/* Search Field Selector */}
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <select
              value={searchField}
              onChange={(e) => setSearchField(e.target.value)}
              className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl pl-10 pr-3 py-3 focus:ring-2 focus:ring-indigo-500 outline-none text-slate-900 appearance-none cursor-pointer"
            >
              <option value="all">🔍 Tüm Alanlar</option>
              <option value="name">📦 Ürün Adı</option>
              <option value="barcode">📊 Barkod</option>
              <option value="brand">🏷️ Marka</option>
              <option value="category">📁 Kategori</option>
            </select>
          </div>

          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <select
              value={adminFilterCategory}
              onChange={(e) =>
                handleFilterChange(setAdminFilterCategory)(e.target.value)
              }
              className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl pl-10 pr-3 py-3 focus:ring-2 focus:ring-indigo-500 outline-none text-slate-900 appearance-none cursor-pointer"
            >
              <option value="">Tüm Kategoriler</option>
              {[
                ...new Set(inventory.map((p) => p.category).filter(Boolean)),
              ].map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Second row: Personnel and Date filters */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <select
              value={adminFilterPersonel}
              onChange={(e) =>
                handleFilterChange(setAdminFilterPersonel)(e.target.value)
              }
              className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl pl-10 pr-3 py-3 focus:ring-2 focus:ring-indigo-500 outline-none text-slate-900 appearance-none cursor-pointer"
            >
              <option value="">Tüm Personel</option>
              {[
                ...new Set(
                  inventory
                    .map((p) => p.createdByName || p.createdBy)
                    .filter(Boolean)
                ),
              ].map((person) => (
                <option key={person} value={person}>
                  {person}
                </option>
              ))}
            </select>
          </div>

          {/* Date Filter Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 text-sm text-slate-500 font-medium">
              <Calendar className="w-4 h-4" />
            </div>
            {[
              { id: "all", label: "Tümü" },
              { id: "today", label: "Bugün" },
              { id: "week", label: "7 Gün" },
              { id: "month", label: "Ay" },
              { id: "custom", label: "Özel" },
            ].map((option) => (
              <button
                key={option.id}
                onClick={() => {
                  setDateFilter(option.id);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                  dateFilter === option.id
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {option.label}
              </button>
            ))}

            {dateFilter === "custom" && (
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={customDateStart}
                  onChange={(e) => {
                    setCustomDateStart(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="bg-white border border-slate-300 rounded-lg px-2 py-1 text-sm"
                />
                <span className="text-slate-400">-</span>
                <input
                  type="date"
                  value={customDateEnd}
                  onChange={(e) => {
                    setCustomDateEnd(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="bg-white border border-slate-300 rounded-lg px-2 py-1 text-sm"
                />
              </div>
            )}
          </div>
        </div>

        {/* Results Info & Items Per Page */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-slate-500 font-medium">
            {filteredProducts.length} ürün gösteriliyor{" "}
            <span className="text-slate-300 mx-2">|</span>
            Sayfa {currentPage}/{totalPages || 1}
            <span className="text-slate-300 mx-2">|</span>
            Toplam: {inventory.length}
          </p>

          <div className="flex items-center gap-2">
            <span className="text-sm text-slate-500">Sayfa başına:</span>
            <select
              value={itemsPerPage}
              onChange={(e) => {
                setItemsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            >
              {[10, 25, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              {selectMode && (
                <th className="px-4 py-4 text-left">
                  <button
                    onClick={selectAll}
                    className="p-1 hover:bg-slate-200 rounded"
                  >
                    {selectedItems.size === paginatedProducts.length &&
                    paginatedProducts.length > 0 ? (
                      <CheckSquare className="w-5 h-5 text-indigo-600" />
                    ) : (
                      <Square className="w-5 h-5 text-slate-400" />
                    )}
                  </button>
                </th>
              )}
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-600 uppercase tracking-wider">
                Ürün Detayı
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-600 uppercase tracking-wider">
                Marka
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-600 uppercase tracking-wider">
                Kategori
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-600 uppercase tracking-wider">
                Barkod
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-600 uppercase tracking-wider">
                Miktar
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-600 uppercase tracking-wider">
                Fiyat
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-600 uppercase tracking-wider">
                Ekleyen
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-600 uppercase tracking-wider">
                Tarih
              </th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-600 uppercase tracking-wider">
                İşlemler
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading
              ? // Skeleton Loading
                Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)
              : paginatedProducts.map((item) => {
                  let parsedSpecs = {};
                  try {
                    parsedSpecs = JSON.parse(item.specifications || "{}");
                  } catch (e) {
                    parsedSpecs = {};
                  }

                  const qty = parseFloat(item.quantity) || 0;
                  const minStock = parseFloat(item.minStock) || 5;
                  const isLowStock = qty <= minStock;
                  const purchasePrice = parseFloat(item.purchasePrice) || 0;
                  const salePrice = parseFloat(item.salePrice) || 0;
                  const isSelected = selectedItems.has(item.id);

                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isLowStock ? "bg-red-50/50" : ""
                      } ${isSelected ? "bg-indigo-50" : ""}`}
                    >
                      {selectMode && (
                        <td className="px-4 py-4">
                          <button
                            onClick={() => toggleSelectItem(item.id)}
                            className="p-1"
                          >
                            {isSelected ? (
                              <CheckSquare className="w-5 h-5 text-indigo-600" />
                            ) : (
                              <Square className="w-5 h-5 text-slate-400" />
                            )}
                          </button>
                        </td>
                      )}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="font-bold text-slate-800 text-sm">
                            {item.name}
                          </div>
                          {isLowStock && (
                            <AlertTriangle className="w-4 h-4 text-red-500" />
                          )}
                        </div>
                        {item.product_type && (
                          <div className="text-xs text-indigo-600 font-medium mt-0.5">
                            {item.product_type}
                          </div>
                        )}
                        {Object.keys(parsedSpecs).length > 0 && (
                          <div className="text-[10px] text-slate-500 mt-2 max-w-[200px] flex flex-wrap gap-1">
                            {Object.entries(parsedSpecs).map(([k, v]) => (
                              <span
                                key={k}
                                className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200"
                              >
                                <span className="font-semibold">{k}:</span> {v}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-slate-600 text-sm font-medium">
                        {item.brand || "-"}
                      </td>
                      <td className="px-6 py-4 text-slate-600 text-sm">
                        <div className="font-medium text-slate-700">
                          {item.category}
                        </div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          {item.sub_category}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Barcode className="w-4 h-4 text-slate-400" />
                          <span className="text-sm font-mono text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                            {item.barcode || item.generated_barcode}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`font-bold text-sm ${
                            isLowStock ? "text-red-600" : "text-indigo-600"
                          }`}
                        >
                          {item.quantity}
                        </span>{" "}
                        <span className="text-xs text-slate-500 font-medium">
                          {item.unit}
                        </span>
                        {isLowStock && (
                          <div className="text-[10px] text-red-500 mt-1">
                            Min: {minStock}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {purchasePrice > 0 || salePrice > 0 ? (
                          <div className="text-xs space-y-1">
                            <div className="text-slate-500">
                              Alış:{" "}
                              <span className="font-medium text-slate-700">
                                ₺{purchasePrice.toLocaleString("tr-TR")}
                              </span>
                            </div>
                            <div className="text-emerald-600">
                              Satış:{" "}
                              <span className="font-medium">
                                ₺{salePrice.toLocaleString("tr-TR")}
                              </span>
                            </div>
                          </div>
                        ) : (
                          <span className="text-slate-400 text-xs">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-slate-600 text-sm">
                        {item.createdByName || item.createdBy}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-500">
                        {new Date(item.createdAt).toLocaleDateString("tr-TR")}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              setEditingProduct({ ...item });
                              setShowEditModal(true);
                            }}
                            className="p-2 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition"
                            title="Düzenle"
                          >
                            ✏️
                          </button>
                          <button
                            onClick={() => deleteProduct(item.id)}
                            className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition"
                            title="Sil"
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
          </tbody>
        </table>
        {!loading && paginatedProducts.length === 0 && (
          <div className="p-12 text-center text-slate-400 text-sm">
            Hiç ürün bulunamadı.
          </div>
        )}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="p-4 border-t border-slate-200 flex items-center justify-center gap-2">
          <button
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage === 1}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            <ChevronLeft className="w-5 h-5 text-slate-600" />
          </button>

          <div className="flex items-center gap-1">
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum;
              if (totalPages <= 5) {
                pageNum = i + 1;
              } else if (currentPage <= 3) {
                pageNum = i + 1;
              } else if (currentPage >= totalPages - 2) {
                pageNum = totalPages - 4 + i;
              } else {
                pageNum = currentPage - 2 + i;
              }

              return (
                <button
                  key={pageNum}
                  onClick={() => setCurrentPage(pageNum)}
                  className={`w-10 h-10 rounded-lg font-medium text-sm transition ${
                    currentPage === pageNum
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {pageNum}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
            disabled={currentPage === totalPages}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition"
          >
            <ChevronRight className="w-5 h-5 text-slate-600" />
          </button>
        </div>
      )}
    </div>
  );
};

export default AdminInventory;

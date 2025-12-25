import React from "react";
import { X, Plus } from "lucide-react";

const AdminCatalogs = ({
  brands,
  categories,
  newBrand,
  setNewBrand,
  newCategory,
  setNewCategory,
  addBrand,
  deleteBrand,
  addCategory,
  deleteCategory,
  API_URL,
}) => {
  // Backend'den tam brand ve category objelerini çek
  const [fullBrands, setFullBrands] = React.useState([]);
  const [fullCategories, setFullCategories] = React.useState([]);

  React.useEffect(() => {
    fetchFullBrands();
    fetchFullCategories();
  }, [brands, categories]);

  const fetchFullBrands = async () => {
    try {
      const response = await fetch(`${API_URL}/brands`);
      const data = await response.json();
      setFullBrands(data);
    } catch (error) {
      console.error("Markalar yüklenemedi:", error);
    }
  };

  const fetchFullCategories = async () => {
    try {
      const response = await fetch(`${API_URL}/categories`);
      const data = await response.json();
      setFullCategories(data);
    } catch (error) {
      console.error("Kategoriler yüklenemedi:", error);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-slate-900">Katalog Yönetimi</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Markalar */}
        <div className="bg-white rounded-2xl p-6 shadow-lg">
          <h3 className="text-xl font-bold text-slate-900 mb-4">Markalar</h3>

          {/* Yeni Marka Ekle */}
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              className="flex-1 bg-slate-50 border-2 border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              placeholder="Yeni marka adı..."
              value={newBrand}
              onChange={(e) => setNewBrand(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && addBrand()}
            />
            <button
              onClick={addBrand}
              className="bg-indigo-600 text-white px-4 py-3 rounded-xl font-bold hover:bg-indigo-700 flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Ekle
            </button>
          </div>

          {/* Marka Listesi */}
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {fullBrands.length === 0 ? (
              <p className="text-slate-400 text-center py-4">
                Henüz marka eklenmemiş
              </p>
            ) : (
              fullBrands.map((brand) => (
                <div
                  key={brand.id}
                  className="flex items-center justify-between bg-slate-50 p-3 rounded-lg hover:bg-slate-100 transition"
                >
                  <span className="font-medium text-slate-700">
                    {brand.name}
                  </span>
                  <button
                    onClick={() => deleteBrand(brand.id)}
                    className="text-red-500 hover:text-red-700 p-1"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="mt-4 text-sm text-slate-500">
            Toplam: {fullBrands.length} marka
          </div>
        </div>

        {/* Kategoriler */}
        <div className="bg-white rounded-2xl p-6 shadow-lg">
          <h3 className="text-xl font-bold text-slate-900 mb-4">Kategoriler</h3>

          {/* Yeni Kategori Ekle */}
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              className="flex-1 bg-slate-50 border-2 border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
              placeholder="Yeni kategori adı..."
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && addCategory()}
            />
            <button
              onClick={addCategory}
              className="bg-purple-600 text-white px-4 py-3 rounded-xl font-bold hover:bg-purple-700 flex items-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Ekle
            </button>
          </div>

          {/* Kategori Listesi */}
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {fullCategories.length === 0 ? (
              <p className="text-slate-400 text-center py-4">
                Henüz kategori eklenmemiş
              </p>
            ) : (
              fullCategories.map((category) => (
                <div
                  key={category.id}
                  className="flex items-center justify-between bg-slate-50 p-3 rounded-lg hover:bg-slate-100 transition"
                >
                  <span className="font-medium text-slate-700">
                    {category.name}
                  </span>
                  <button
                    onClick={() => deleteCategory(category.id)}
                    className="text-red-500 hover:text-red-700 p-1"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="mt-4 text-sm text-slate-500">
            Toplam: {fullCategories.length} kategori
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminCatalogs;

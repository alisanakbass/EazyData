import React, { useEffect, useState } from "react";
import {
  Camera,
  Loader2,
  ArrowLeft,
  ArrowRight,
  Save,
  Check,
  AlertCircle,
  DollarSign,
  MapPin,
} from "lucide-react";
import AutocompleteInput from "../AutocompleteInput";
import { MARKALAR } from "../../constants/catalogs";
import { PRODUCT_HIERARCHY } from "../../constants/productHierarchy";

const ProductWizard = ({
  wizardStep,
  capturedImage,
  videoRef,
  cameraReady,
  capturePhoto,
  startCamera,
  stopCamera, // YENİ
  setCapturedImage,
  loading,
  statusMsg,
  isAiReady,
  productData,
  setProductData,
  nextStep,
  prevStep,
  brands,
  units = [],
  setShowBarcodeScanner,
  saveProduct,
  canvasRef,
}) => {
  // Adım değiştiğinde kamerayı kapat (önemli!)
  useEffect(() => {
    if (stopCamera) stopCamera();
  }, [wizardStep]);

  const steps = [
    "Ürün Bilgisi", // Ürün Adı + AI Tanıma (birleşik)
    "Marka",
    "Kategori",
    "Özellikler",
    "Miktar",
    "Fiyat & Stok",
    "Barkod",
    "Özet",
  ];

  const [mainCategories, setMainCategories] = useState(
    Object.keys(PRODUCT_HIERARCHY)
  );
  // ... (diğer state ve useEffect'ler aynı kalıyor)
  const [subCategories, setSubCategories] = useState([]);
  const [productTypes, setProductTypes] = useState([]);
  const [features, setFeatures] = useState([]);

  useEffect(() => {
    if (productData.category && PRODUCT_HIERARCHY[productData.category]) {
      setSubCategories(Object.keys(PRODUCT_HIERARCHY[productData.category]));
    } else {
      setSubCategories([]);
    }
  }, [productData.category]);

  useEffect(() => {
    if (
      productData.category &&
      productData.subCategory &&
      PRODUCT_HIERARCHY[productData.category][productData.subCategory]
    ) {
      setProductTypes(
        Object.keys(
          PRODUCT_HIERARCHY[productData.category][productData.subCategory]
        )
      );
    } else {
      setProductTypes([]);
    }
  }, [productData.subCategory]);

  useEffect(() => {
    if (
      productData.category &&
      productData.subCategory &&
      productData.productType &&
      PRODUCT_HIERARCHY[productData.category][productData.subCategory][
        productData.productType
      ]
    ) {
      setFeatures(
        PRODUCT_HIERARCHY[productData.category][productData.subCategory][
          productData.productType
        ].features || []
      );
    } else {
      setFeatures([]);
    }
  }, [productData.productType]);

  const handleSpecChange = (feature, value) => {
    setProductData((prev) => ({
      ...prev,
      specs: {
        ...prev.specs,
        [feature]: value,
      },
    }));
  };

  // AI tarama modunu açma/kapama
  const [showAiScanner, setShowAiScanner] = useState(false);

  return (
    <>
      {/* Progress Bar */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-bold text-slate-700">
            Adım {wizardStep + 1} / {steps.length}
          </span>
          <span className="text-xs text-slate-500">{steps[wizardStep]}</span>
        </div>
        <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-600 transition-all duration-300"
            style={{ width: `${((wizardStep + 1) / steps.length) * 100}%` }}
          ></div>
        </div>
      </div>

      {/* Step 0: Ürün Adı & AI Tanıma (Barkod gibi) */}
      {wizardStep === 0 && (
        <div className="space-y-6">
          <div className="bg-white rounded-3xl p-6 shadow-xl">
            <h2 className="text-2xl font-bold mb-2">📦 Ürün Bilgisi</h2>
            <p className="text-sm text-slate-500 mb-6">
              Ürün adını yazın veya AI ile otomatik tanıtın.
            </p>

            {/* Manuel Giriş Alanı */}
            <div className="mb-4">
              <label className="text-sm font-bold text-slate-700 block mb-2">
                Ürün Adı
              </label>
              <input
                type="text"
                className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-4 text-lg font-medium outline-none focus:border-indigo-500"
                value={productData.name}
                onChange={(e) =>
                  setProductData({ ...productData, name: e.target.value })
                }
                placeholder="Ürün adını yazın..."
              />
            </div>

            {/* AI ile Tanıt Butonu */}
            <button
              onClick={() => {
                setShowAiScanner(true);
                startCamera();
              }}
              className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 text-white p-4 rounded-xl font-bold hover:from-purple-700 hover:to-indigo-700 flex items-center justify-center gap-3 mb-4 shadow-lg"
            >
              <Camera className="w-6 h-6" />
              <span>🤖 AI ile Tanıt (Kamera)</span>
            </button>

            {/* AI Tarayıcı Modal */}
            {showAiScanner && (
              <div className="fixed inset-0 bg-black/90 z-50 flex flex-col">
                <div className="p-4 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div
                      className={`w-2 h-2 rounded-full ${
                        isAiReady
                          ? "bg-green-500"
                          : "bg-amber-500 animate-pulse"
                      }`}
                    ></div>
                    <span className="text-xs font-bold text-white">
                      {isAiReady ? "AI HAZIR" : "AI YÜKLENİYOR..."}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setShowAiScanner(false);
                      setCapturedImage(null);
                      if (stopCamera) stopCamera();
                    }}
                    className="text-white text-2xl font-bold p-2"
                  >
                    ✕
                  </button>
                </div>

                <div className="flex-1 flex items-center justify-center p-4">
                  {!capturedImage ? (
                    <div className="relative w-full max-w-lg">
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        className="w-full h-80 bg-black rounded-2xl object-cover"
                      />
                      {!cameraReady && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/80 rounded-2xl text-white">
                          <div className="text-center">
                            <Loader2 className="w-10 h-10 animate-spin mx-auto mb-2" />
                            Kamera Açılıyor...
                          </div>
                        </div>
                      )}
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-56 h-56 border-4 border-white/50 rounded-3xl"></div>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full max-w-lg space-y-4">
                      <img
                        src={capturedImage}
                        className="w-full h-80 rounded-2xl object-cover"
                        alt="Captured"
                      />
                      {loading && (
                        <div className="text-center text-white">
                          <Loader2 className="w-8 h-8 animate-spin mx-auto text-indigo-400" />
                          <p className="mt-2">{statusMsg}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="p-6 flex gap-4 justify-center">
                  {!capturedImage ? (
                    <button
                      onClick={() => capturePhoto("product")}
                      disabled={!cameraReady}
                      className="w-20 h-20 bg-white rounded-full border-4 border-indigo-600 shadow-2xl flex items-center justify-center disabled:opacity-50"
                    >
                      <Camera className="w-8 h-8 text-indigo-600" />
                    </button>
                  ) : (
                    !loading && (
                      <>
                        <button
                          onClick={() => {
                            setCapturedImage(null);
                            startCamera();
                          }}
                          className="flex-1 bg-slate-700 text-white p-4 rounded-xl font-bold"
                        >
                          🔄 Tekrar Çek
                        </button>
                        <button
                          onClick={() => {
                            setShowAiScanner(false);
                            if (stopCamera) stopCamera();
                          }}
                          className="flex-1 bg-green-600 text-white p-4 rounded-xl font-bold"
                        >
                          ✅ Tamam
                        </button>
                      </>
                    )
                  )}
                </div>
                <canvas ref={canvasRef} className="hidden" />
              </div>
            )}

            {/* AI Tarama Sonucu */}
            {capturedImage && !showAiScanner && (
              <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-xl p-4 mb-4">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-12 h-12 rounded-lg overflow-hidden">
                    <img
                      src={capturedImage}
                      className="w-full h-full object-cover"
                      alt="Product"
                    />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-purple-600 font-bold">
                      🤖 AI Tarafından Tanındı
                    </p>
                    <p className="text-sm text-slate-600">
                      {productData.name || "Ürün tanındı"}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setShowAiScanner(true);
                      startCamera();
                    }}
                    className="text-purple-600 text-sm font-bold"
                  >
                    Değiştir
                  </button>
                </div>
              </div>
            )}

            {/* İleri Butonu */}
            <button
              onClick={nextStep}
              disabled={!productData.name}
              className="w-full bg-indigo-600 p-4 rounded-xl font-bold text-white disabled:opacity-50 mt-4"
            >
              İleri
            </button>
          </div>
        </div>
      )}

      {/* Step 1: Brand */}
      {wizardStep === 1 && (
        <div className="bg-white rounded-3xl p-6 shadow-xl space-y-6">
          <h2 className="text-2xl font-bold">Marka</h2>
          <AutocompleteInput
            value={productData.brand}
            onChange={(v) => setProductData({ ...productData, brand: v })}
            suggestions={brands.length > 0 ? brands : MARKALAR}
            placeholder="Marka ara..."
            label="Marka"
          />
          <div className="flex gap-3">
            <button
              onClick={prevStep}
              className="flex-1 bg-slate-200 p-4 rounded-xl font-bold text-slate-700"
            >
              Geri
            </button>
            <button
              onClick={nextStep}
              className="flex-1 bg-indigo-600 p-4 rounded-xl font-bold text-white"
            >
              İleri
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Category Hierarchy */}
      {wizardStep === 2 && (
        <div className="bg-white rounded-3xl p-6 shadow-xl space-y-6">
          <h2 className="text-2xl font-bold">Kategori Seçimi</h2>
          <p className="text-sm text-slate-500">
            Doğru özellikleri görmek için detaylı seçim yapın.
          </p>

          <div className="space-y-4">
            <div>
              <label className="text-sm font-bold text-slate-700 block mb-2">
                Ana Kategori
              </label>
              <select
                className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-4 outline-none focus:border-indigo-500"
                value={productData.category || ""}
                onChange={(e) => {
                  setProductData({
                    ...productData,
                    category: e.target.value,
                    subCategory: "",
                    productType: "",
                    specs: {},
                  });
                }}
              >
                <option value="">Seçiniz...</option>
                {mainCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {productData.category && (
              <div className="animate-in fade-in slide-in-from-bottom-4">
                <label className="text-sm font-bold text-slate-700 block mb-2">
                  Alt Kategori
                </label>
                <select
                  className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-4 outline-none focus:border-indigo-500"
                  value={productData.subCategory || ""}
                  onChange={(e) => {
                    setProductData({
                      ...productData,
                      subCategory: e.target.value,
                      productType: "",
                      specs: {},
                    });
                  }}
                >
                  <option value="">Seçiniz...</option>
                  {subCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {productData.subCategory && (
              <div className="animate-in fade-in slide-in-from-bottom-4">
                <label className="text-sm font-bold text-slate-700 block mb-2">
                  Ürün Tipi
                </label>
                <select
                  className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-4 outline-none focus:border-indigo-500"
                  value={productData.productType || ""}
                  onChange={(e) => {
                    setProductData({
                      ...productData,
                      productType: e.target.value,
                      specs: {},
                    });
                  }}
                >
                  <option value="">Seçiniz...</option>
                  {productTypes.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button
              onClick={prevStep}
              className="flex-1 bg-slate-200 p-4 rounded-xl font-bold text-slate-700"
            >
              Geri
            </button>
            <button
              onClick={nextStep}
              disabled={!productData.productType}
              className="flex-1 bg-indigo-600 p-4 rounded-xl font-bold text-white disabled:opacity-50"
            >
              İleri
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Product Specs (Features) */}
      {wizardStep === 3 && (
        <div className="bg-white rounded-3xl p-6 shadow-xl space-y-6">
          <h2 className="text-2xl font-bold">Ürün Özellikleri</h2>
          <p className="text-sm text-slate-500">
            {productData.productType} için detayları girin.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {features.map((feature, idx) => (
              <div key={idx}>
                <label className="text-sm font-bold text-slate-700 block mb-2">
                  {feature}
                </label>
                <input
                  type="text"
                  className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-3 outline-none focus:border-indigo-500"
                  placeholder={`${feature} giriniz...`}
                  value={productData.specs?.[feature] || ""}
                  onChange={(e) => handleSpecChange(feature, e.target.value)}
                />
              </div>
            ))}
            {features.length === 0 && (
              <div className="col-span-2 text-center text-slate-500 py-8 bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
                Bu ürün için özel bir alan tanımlanmamış.
              </div>
            )}
          </div>

          <div className="flex gap-3">
            <button
              onClick={prevStep}
              className="flex-1 bg-slate-200 p-4 rounded-xl font-bold text-slate-700"
            >
              Geri
            </button>
            <button
              onClick={nextStep}
              className="flex-1 bg-indigo-600 p-4 rounded-xl font-bold text-white"
            >
              İleri
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Quantity & Unit */}
      {wizardStep === 4 && (
        <div className="bg-white rounded-3xl p-6 shadow-xl space-y-6">
          <h2 className="text-2xl font-bold">Miktar ve Birim</h2>
          <p className="text-sm text-slate-500">
            Ürünün stok miktarını ve birimini belirtin.
          </p>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-bold text-slate-700 block mb-2">
                Miktar *
              </label>
              <input
                type="number"
                min="0"
                className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-4 text-lg font-medium outline-none focus:border-indigo-500"
                value={productData.quantity}
                onChange={(e) =>
                  setProductData({ ...productData, quantity: e.target.value })
                }
              />
            </div>
            <div>
              <label className="text-sm font-bold text-slate-700 block mb-2">
                Birim *
              </label>
              <select
                className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-4 text-lg font-medium outline-none focus:border-indigo-500"
                value={productData.unit}
                onChange={(e) =>
                  setProductData({ ...productData, unit: e.target.value })
                }
              >
                {(units.length > 0
                  ? units
                  : [
                      "Adet",
                      "Metre",
                      "Kg",
                      "Litre",
                      "Paket",
                      "Koli",
                      "Çuval",
                      "Takım",
                    ]
                ).map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={prevStep}
              className="flex-1 bg-slate-200 p-4 rounded-xl font-bold text-slate-700"
            >
              Geri
            </button>
            <button
              onClick={nextStep}
              disabled={!productData.quantity || !productData.unit}
              className="flex-1 bg-indigo-600 p-4 rounded-xl font-bold text-white disabled:opacity-50"
            >
              İleri
            </button>
          </div>
        </div>
      )}

      {/* Step 5: Fiyat & Stok */}
      {wizardStep === 5 && (
        <div className="bg-white rounded-3xl p-6 shadow-xl space-y-6">
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <DollarSign className="w-6 h-6 text-emerald-600" />
            Fiyat & Stok Bilgisi
          </h2>
          <p className="text-sm text-slate-500">
            Ürünün alış/satış fiyatını ve minimum stok seviyesini belirtin.
          </p>

          {/* Fiyatlar */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-4">
            <h3 className="text-sm font-bold text-emerald-700 flex items-center gap-2">
              💵 Fiyat Bilgileri{" "}
              <span className="text-xs font-normal text-slate-400">
                (opsiyonel)
              </span>
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-bold text-slate-700 block mb-2">
                  Alış Fiyatı (₺)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="w-full bg-white border-2 border-slate-200 rounded-xl p-4 text-lg font-medium outline-none focus:border-emerald-500"
                  value={productData.purchasePrice || ""}
                  onChange={(e) =>
                    setProductData({
                      ...productData,
                      purchasePrice: e.target.value,
                    })
                  }
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className="text-sm font-bold text-slate-700 block mb-2">
                  Satış Fiyatı (₺)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  className="w-full bg-white border-2 border-slate-200 rounded-xl p-4 text-lg font-medium outline-none focus:border-emerald-500"
                  value={productData.salePrice || ""}
                  onChange={(e) =>
                    setProductData({
                      ...productData,
                      salePrice: e.target.value,
                    })
                  }
                  placeholder="0.00"
                />
              </div>
            </div>

            {/* Kar Marjı Gösterimi */}
            {productData.purchasePrice > 0 && productData.salePrice > 0 && (
              <div className="flex items-center gap-4 bg-white p-3 rounded-xl border border-emerald-200">
                <div className="text-sm text-slate-600">
                  <span className="font-medium">Kar:</span>{" "}
                  <span className="text-emerald-600 font-bold">
                    ₺
                    {(
                      parseFloat(productData.salePrice) -
                      parseFloat(productData.purchasePrice)
                    ).toFixed(2)}
                  </span>
                </div>
                <div className="text-sm text-slate-600">
                  <span className="font-medium">Marj:</span>{" "}
                  <span className="text-indigo-600 font-bold">
                    %
                    {(
                      ((parseFloat(productData.salePrice) -
                        parseFloat(productData.purchasePrice)) /
                        parseFloat(productData.purchasePrice)) *
                      100
                    ).toFixed(1)}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Stok Uyarısı ve Konum */}
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-4">
            <h3 className="text-sm font-bold text-amber-700 flex items-center gap-2">
              ⚠️ Stok & Konum{" "}
              <span className="text-xs font-normal text-slate-400">
                (opsiyonel)
              </span>
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-bold text-slate-700 block mb-2">
                  Minimum Stok
                </label>
                <input
                  type="number"
                  min="0"
                  className="w-full bg-white border-2 border-slate-200 rounded-xl p-4 text-lg font-medium outline-none focus:border-amber-500"
                  value={productData.minStock || ""}
                  onChange={(e) =>
                    setProductData({ ...productData, minStock: e.target.value })
                  }
                  placeholder="5"
                />
                <p className="text-xs text-slate-400 mt-1">
                  Bu seviyenin altında uyarı
                </p>
              </div>
              <div>
                <label className="text-sm font-bold text-slate-700 block mb-2 flex items-center gap-1">
                  <MapPin className="w-4 h-4" /> Depo Konumu
                </label>
                <input
                  type="text"
                  className="w-full bg-white border-2 border-slate-200 rounded-xl p-4 text-lg font-medium outline-none focus:border-blue-500"
                  value={productData.location || ""}
                  onChange={(e) =>
                    setProductData({ ...productData, location: e.target.value })
                  }
                  placeholder="Raf A-3"
                />
                <p className="text-xs text-slate-400 mt-1">Ürün konumu</p>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={prevStep}
              className="flex-1 bg-slate-200 p-4 rounded-xl font-bold text-slate-700"
            >
              Geri
            </button>
            <button
              onClick={nextStep}
              className="flex-1 bg-indigo-600 p-4 rounded-xl font-bold text-white"
            >
              İleri
            </button>
          </div>
        </div>
      )}

      {/* Step 6: Barcode */}
      {wizardStep === 6 && (
        <div className="bg-white rounded-3xl p-6 shadow-xl space-y-6">
          <h2 className="text-2xl font-bold">Barkod</h2>
          <div>
            <label className="text-sm font-bold text-slate-700 block mb-2">
              Barkod
            </label>
            <input
              type="text"
              className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-4 text-lg font-medium outline-none focus:border-indigo-500"
              value={productData.barcode}
              onChange={(e) =>
                setProductData({ ...productData, barcode: e.target.value })
              }
              placeholder="Barkod (Boşsa otomatik)"
            />
          </div>
          <button
            onClick={() => setShowBarcodeScanner(true)}
            className="w-full bg-purple-100 text-purple-700 p-4 rounded-xl font-bold hover:bg-purple-200 flex items-center justify-center gap-2"
          >
            <Camera className="w-5 h-5" /> 📷 Kamera ile Tara
          </button>
          {statusMsg && (
            <div className="text-center text-sm text-slate-600">
              {statusMsg}
            </div>
          )}
          <div className="flex gap-3">
            <button
              onClick={prevStep}
              className="flex-1 bg-slate-200 p-4 rounded-xl font-bold text-slate-700"
            >
              Geri
            </button>
            <button
              onClick={nextStep}
              className="flex-1 bg-indigo-600 p-4 rounded-xl font-bold text-white"
            >
              İleri
            </button>
          </div>
        </div>
      )}

      {/* Step 7: Summary */}
      {wizardStep === 7 && (
        <div className="bg-white rounded-3xl p-6 shadow-xl space-y-6">
          <h2 className="text-2xl font-bold">📋 Özet</h2>
          <div className="space-y-3">
            <div className="bg-slate-50 p-4 rounded-xl">
              <div className="text-xs text-slate-500">Ürün</div>
              <div className="font-bold text-lg">{productData.name}</div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-50 p-4 rounded-xl">
                <div className="text-xs text-slate-500">Kategori</div>
                <div className="font-bold text-sm">
                  {productData.category} &gt; {productData.subCategory}
                </div>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl">
                <div className="text-xs text-slate-500">Marka</div>
                <div className="font-bold">{productData.brand}</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-50 p-4 rounded-xl">
                <div className="text-xs text-slate-500">Miktar</div>
                <div className="font-bold">
                  {productData.quantity} {productData.unit}
                </div>
              </div>
              <div className="bg-slate-50 p-4 rounded-xl">
                <div className="text-xs text-slate-500">Barkod</div>
                <div className="font-bold">
                  {productData.barcode || "Oto. Üretilecek"}
                </div>
              </div>
            </div>
            {/* Fiyat Özeti */}
            {(productData.purchasePrice || productData.salePrice) && (
              <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200">
                <div className="text-xs text-emerald-600 mb-2 font-bold">
                  💰 Fiyat Bilgisi
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    Alış:{" "}
                    <span className="font-bold">
                      ₺{productData.purchasePrice || 0}
                    </span>
                  </div>
                  <div>
                    Satış:{" "}
                    <span className="font-bold text-emerald-600">
                      ₺{productData.salePrice || 0}
                    </span>
                  </div>
                </div>
              </div>
            )}
            {/* Stok & Konum Özeti */}
            {(productData.minStock || productData.location) && (
              <div className="bg-amber-50 p-4 rounded-xl border border-amber-200">
                <div className="text-xs text-amber-600 mb-2 font-bold">
                  📍 Stok & Konum
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  {productData.minStock && (
                    <div>
                      Min Stok:{" "}
                      <span className="font-bold">{productData.minStock}</span>
                    </div>
                  )}
                  {productData.location && (
                    <div>
                      Konum:{" "}
                      <span className="font-bold">{productData.location}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
            {/* Specs Summary */}
            {productData.specs && Object.keys(productData.specs).length > 0 && (
              <div className="bg-slate-50 p-4 rounded-xl">
                <div className="text-xs text-slate-500 mb-2">Özellikler</div>
                <div className="grid grid-cols-2 gap-2">
                  {Object.entries(productData.specs).map(([key, val]) => (
                    <div key={key} className="text-xs">
                      <span className="text-slate-500">{key}:</span>{" "}
                      <span className="font-bold">{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="flex gap-3">
            <button
              onClick={prevStep}
              className="flex-1 bg-slate-200 p-4 rounded-xl font-bold text-slate-700"
            >
              Geri
            </button>
            <button
              onClick={saveProduct}
              disabled={loading}
              className="flex-1 bg-green-600 p-4 rounded-xl font-bold text-white flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="animate-spin" /> : <Save />} Kaydet
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default ProductWizard;

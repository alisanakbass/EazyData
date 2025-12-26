import React, { useState, useRef, useEffect } from "react";
import { Html5Qrcode } from "html5-qrcode";
import * as tf from "@tensorflow/tfjs";
import * as mobilenet from "@tensorflow-models/mobilenet";
import {
  Package,
  Loader2,
  CheckCircle2,
  X,
  Download,
  AlertCircle,
  ShoppingBag,
  Users,
  LogOut,
  Box,
  Settings,
  TrendingUp,
} from "lucide-react";

// Components
import AdminCatalogs from "./components/admin/AdminCatalogs";
import AdminInventory from "./components/admin/AdminInventory";
import AdminUsers from "./components/admin/AdminUsers";
import PersonelDashboard from "./components/personel/PersonelDashboard";
import ProductWizard from "./components/personel/ProductWizard";
import MyProducts from "./components/personel/MyProducts";

// Constants
import { MARKALAR, KATEGORILER } from "./constants/catalogs";
import { NALBUR_SÖZLÜĞÜ } from "./constants/translations";

// Vite proxy kullanıyoruz, API istekleri aynı origin'den gidiyor
const API_URL = "/api";

const App = () => {
  // Auth State
  const [user, setUser] = useState(null);
  const [loginForm, setLoginForm] = useState({ username: "", password: "" });
  const [loginError, setLoginError] = useState("");

  // Common State
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);
  const [units, setUnits] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [users, setUsers] = useState([]);

  // Personel State
  const [currentView, setCurrentView] = useState("wizard"); // wizard, myproducts
  const [wizardStep, setWizardStep] = useState(0);
  const [capturedImage, setCapturedImage] = useState(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [showBarcodeScanner, setShowBarcodeScanner] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [myProducts, setMyProducts] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [productData, setProductData] = useState({
    name: "",
    brand: "",
    barcode: "",
    quantity: "1",
    unit: "Adet",
    category: "",
    subCategory: "",
    productType: "",
    specs: {},
    purchasePrice: "",
    salePrice: "",
    minStock: "",
    location: "",
  });

  // Admin State
  const [adminView, setAdminView] = useState("inventory"); // inventory, users, catalogs
  const [adminSearchQuery, setAdminSearchQuery] = useState("");
  const [adminFilterCategory, setAdminFilterCategory] = useState("");
  const [adminFilterPersonel, setAdminFilterPersonel] = useState("");
  const [newBrand, setNewBrand] = useState("");
  const [newCategory, setNewCategory] = useState("");

  // Refs
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const wsRef = useRef(null);
  const html5QrCodeRef = useRef(null);
  const aiModelRef = useRef(null);
  const [isAiReady, setIsAiReady] = useState(false);

  // Edit Modal State
  const [editingProduct, setEditingProduct] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);

  // WebSocket
  useEffect(() => {
    if (!user) return;

    // Vite proxy üzerinden WebSocket bağlantısı
    // HTTPS sayfasında wss, HTTP'de ws kullanmalıyız
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;

    let ws;
    try {
      ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log("WebSocket bağlantısı kuruldu");
      };

      ws.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === "NEW_PRODUCT") {
          setInventory((prev) => [data.product, ...prev]);
        } else if (data.type === "UPDATE_PRODUCT") {
          setInventory((prev) =>
            prev.map((p) => (p.id === data.product.id ? data.product : p))
          );
        } else if (data.type === "DELETE_PRODUCT") {
          setInventory((prev) => prev.filter((p) => p.id !== data.id));
        }
      };

      ws.onerror = (error) => {
        console.log("WebSocket hatası:", error);
      };
    } catch (error) {
      console.log("WebSocket bağlantısı kurulamadı:", error);
    }

    return () => {
      if (ws) ws.close();
    };
  }, [user]);

  // Data Fetching
  useEffect(() => {
    if (user) {
      fetchBrands();
      fetchCategories();
      fetchUnits();
      if (user.role === "ADMIN") {
        fetchInventory();
        fetchUsers();
      } else {
        fetchMyProducts();
      }
    }
  }, [user]);

  // Camera Management - Kamera artık sadece gerektiğinde açılıyor
  // ProductWizard'da "AI ile Tanıt" butonuna basıldığında veya barkod tarayıcı açıldığında
  useEffect(() => {
    // Cleanup: component unmount veya view değişince kamerayı kapat
    return () => stopCamera();
  }, [currentView]);

  useEffect(() => {
    if (showBarcodeScanner) {
      const timer = setTimeout(() => startContinuousScanning(), 300);
      return () => clearTimeout(timer);
    } else {
      stopContinuousScanning();
    }
  }, [showBarcodeScanner]);

  // AI Model Loading
  useEffect(() => {
    const loadModel = async () => {
      try {
        await tf.ready();
        const model = await mobilenet.load({ version: 2, alpha: 1.0 });
        aiModelRef.current = model;
        setIsAiReady(true);
      } catch (err) {
        console.error("AI Model Loading Error:", err);
      }
    };
    loadModel();
  }, []);

  // API Functions
  const fetchInventory = async () => {
    try {
      const res = await fetch(`${API_URL}/products`);
      setInventory(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch(`${API_URL}/users`);
      setUsers(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const fetchMyProducts = async () => {
    try {
      const res = await fetch(`${API_URL}/products/my/${user.username}`);
      setMyProducts(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const fetchBrands = async () => {
    try {
      const res = await fetch(`${API_URL}/brands`);
      const data = await res.json();
      setBrands(data.map((b) => b.name));
    } catch (e) {
      setBrands(MARKALAR);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch(`${API_URL}/categories`);
      const data = await res.json();
      setCategories(data.map((c) => c.name));
    } catch (e) {
      setCategories(KATEGORILER);
    }
  };

  const fetchUnits = async () => {
    try {
      const res = await fetch(`${API_URL}/units`);
      const data = await res.json();
      // API'den gelen birimler + varsayılan birimler
      const apiUnits = data.map((u) => u.name);
      const defaultUnits = [
        "Adet",
        "Kg",
        "Litre",
        "Metre",
        "Paket",
        "Kutu",
        "Gram",
        "Cm",
        "M2",
        "Set",
        "Koli",
        "Çuval",
        "Takım",
      ];
      const allUnits = [...new Set([...defaultUnits, ...apiUnits])];
      setUnits(allUnits);
    } catch (e) {
      setUnits([
        "Adet",
        "Kg",
        "Litre",
        "Metre",
        "Paket",
        "Kutu",
        "Gram",
        "Cm",
        "M2",
        "Set",
        "Koli",
        "Çuval",
        "Takım",
      ]);
    }
  };

  const deleteProduct = async (id, skipConfirm = false) => {
    if (!skipConfirm && !confirm("Silmek istediğinize emin misiniz?")) return;
    try {
      const res = await fetch(`${API_URL}/products/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        if (!skipConfirm) alert("✅ Başarıyla silindi!");
        user.role === "PERSONEL" ? fetchMyProducts() : fetchInventory();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const updateProduct = async () => {
    if (!editingProduct) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/products/${editingProduct.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingProduct),
      });
      if (res.ok) {
        alert("✅ Başarıyla güncellendi!");
        setShowEditModal(false);
        user.role === "PERSONEL" ? fetchMyProducts() : fetchInventory();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const addBrand = async () => {
    if (!newBrand.trim()) return;
    try {
      const res = await fetch(`${API_URL}/brands`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newBrand.trim(),
          createdBy: user.username,
        }),
      });
      if (res.ok) {
        setNewBrand("");
        fetchBrands();
        alert("✅ Marka eklendi!");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const deleteBrand = async (id) => {
    if (!confirm("Emin misiniz?")) return;
    try {
      const res = await fetch(`${API_URL}/brands/${id}`, { method: "DELETE" });
      if (res.ok) fetchBrands();
    } catch (e) {
      console.error(e);
    }
  };

  const addCategory = async () => {
    if (!newCategory.trim()) return;
    try {
      const res = await fetch(`${API_URL}/categories`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newCategory.trim(),
          createdBy: user.username,
        }),
      });
      if (res.ok) {
        setNewCategory("");
        fetchCategories();
        alert("✅ Kategori eklendi!");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const deleteCategory = async (id) => {
    if (!confirm("Emin misiniz?")) return;
    try {
      const res = await fetch(`${API_URL}/categories/${id}`, {
        method: "DELETE",
      });
      if (res.ok) fetchCategories();
    } catch (e) {
      console.error(e);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginForm),
      });
      const data = await res.json();
      if (res.ok) {
        setUser(data.user);
        setLoginForm({ username: "", password: "" });
      } else {
        setLoginError(data.error || "Giriş başarısız");
      }
    } catch (e) {
      setLoginError("Bağlantı hatası");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    stopCamera();
    stopContinuousScanning();
    setUser(null);
    resetWizard();
  };

  const resetWizard = () => {
    setWizardStep(0);
    setProductData({
      name: "",
      brand: "",
      barcode: "",
      quantity: "1",
      unit: "Adet",
      category: "",
      subCategory: "",
      productType: "",
      specs: {},
      purchasePrice: "",
      salePrice: "",
      minStock: "",
      location: "",
    });
    setCapturedImage(null);
    setCameraReady(false);
    stopCamera();
  };

  const nextStep = () => setWizardStep((p) => p + 1);
  const prevStep = () =>
    setWizardStep((p) => {
      const next = p - 1;
      if (next === 0) setCapturedImage(null);
      return next;
    });

  const translateToTurkish = async (text) => {
    if (!text) return "";
    try {
      const mainText = text.split(",")[0].trim();
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=tr&dt=t&q=${encodeURIComponent(
        mainText
      )}`;
      const res = await fetch(url);
      const data = await res.json();
      return data?.[0]?.[0]?.[0] || mainText;
    } catch (e) {
      return text;
    }
  };

  const startCamera = async () => {
    setCameraReady(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "environment",
          width: { ideal: 1280 },
          height: { ideal: 720 },
          advanced: [{ focusMode: "continuous" }],
        },
        audio: false,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => setCameraReady(true);
      }
    } catch (err) {
      alert("Kamera izni gerekli!");
    }
  };

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      videoRef.current.srcObject.getTracks().forEach((t) => t.stop());
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
  };

  const capturePhoto = (mode = "product") => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (video && canvas) {
      const context = canvas.getContext("2d");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = canvas.toDataURL("image/png");
      setCapturedImage(imageData);
      stopCamera();
      mode === "barcode" ? scanBarcode(imageData) : identifyProduct(imageData);
    }
  };

  const identifyProduct = async (base64) => {
    if (!aiModelRef.current) return setStatusMsg("AI henüz hazır değil...");
    setLoading(true);
    setStatusMsg("Ürün tanımlanıyor...");
    try {
      const img = new Image();
      img.src = base64;
      await new Promise((r) => (img.onload = r));
      const predictions = await aiModelRef.current.classify(img);
      if (predictions?.length > 0) {
        const raw = predictions[0].className;
        const low = raw.toLowerCase();
        let finalName = "";
        const keywords = low.replace(/,/g, " ").split(" ");
        for (const word of keywords) {
          const clean = word.trim();
          if (clean.length < 3) continue;
          if (NALBUR_SÖZLÜĞÜ[clean]) {
            finalName = NALBUR_SÖZLÜĞÜ[clean];
            break;
          }
        }
        if (!finalName) finalName = await translateToTurkish(raw);
        finalName = finalName.charAt(0).toUpperCase() + finalName.slice(1);
        setProductData((p) => ({ ...p, name: finalName }));
        setStatusMsg(`✅ Ürün: ${finalName}`);
        setTimeout(() => {
          setLoading(false);
          setStatusMsg("");
          // nextStep() kaldırıldı - kullanıcı manuel ilerleyecek
        }, 1200);
      } else {
        setStatusMsg("❌ Tanımlanamadı");
        setTimeout(() => {
          setLoading(false);
        }, 1500);
      }
    } catch (e) {
      setLoading(false);
      setStatusMsg("❌ Hata oluştu");
    }
  };

  const scanBarcode = async (base64) => {
    setLoading(true);
    setStatusMsg("Analiz ediliyor...");
    try {
      const html5QrCode = new Html5Qrcode("barcode-reader-hidden");
      const result = await html5QrCode.scanFile(base64, true);
      if (result) {
        setProductData((p) => ({ ...p, barcode: result }));
        setStatusMsg(`✅ Barkod okundu: ${result}`);
      }
    } catch (e) {
      setStatusMsg("❌ Okunamadı");
    } finally {
      setTimeout(() => {
        setLoading(false);
        setStatusMsg("");
      }, 1500);
    }
  };

  const startContinuousScanning = async () => {
    stopCamera();
    if (!showBarcodeScanner) return;
    setIsScanning(true);
    setStatusMsg("🔍 Barkod aranıyor...");
    try {
      if (html5QrCodeRef.current)
        await html5QrCodeRef.current.stop().catch(() => {});
      const html5QrCode = new Html5Qrcode("barcode-reader");
      html5QrCodeRef.current = html5QrCode;
      await html5QrCode.start(
        { facingMode: "environment" },
        { fps: 20, qrbox: { width: 300, height: 200 }, aspectRatio: 1.777778 },
        (decodedText) => {
          setProductData((prev) => ({ ...prev, barcode: decodedText }));
          setStatusMsg(`✅ Okundu: ${decodedText}`);
          if (navigator.vibrate) navigator.vibrate(100);
          stopContinuousScanning();
          setShowBarcodeScanner(false);
        },
        () => {}
      );
      setCameraReady(true);
    } catch (err) {
      setStatusMsg(`❌ Hata: ${err.message || err}`);
    }
  };

  const stopContinuousScanning = async () => {
    setIsScanning(false);
    if (html5QrCodeRef.current) {
      try {
        await html5QrCodeRef.current.stop();
        html5QrCodeRef.current = null;
        setCameraReady(false);
      } catch (e) {}
    }
  };

  const saveProduct = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...productData,
          createdBy: user.username,
          createdByName: user.fullName,
        }),
      });
      const result = await res.json();
      if (res.status === 409) {
        alert("Bu barkod zaten kayıtlı! Yeni üretilecek.");
        setProductData((p) => ({ ...p, barcode: "" }));
        return saveProduct();
      }
      if (res.ok) {
        alert("✅ Kaydedildi!");
        fetchMyProducts();
        resetWizard();
      } else alert("❌ Hata: " + result.error);
    } catch (e) {
      alert("Bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  const exportExcel = async () => {
    try {
      const response = await fetch(`${API_URL}/export/excel`);
      if (!response.ok) throw new Error("Excel export failed");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `eazydata-export-${Date.now()}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Export Error:", error);
      alert(
        "Excel dosyası indirilemedi. Lütfen yetkilerinizi ve bağlantınızı kontrol edin."
      );
    }
  };

  const exportSQL = async () => {
    try {
      const response = await fetch(`${API_URL}/export/sql`);
      if (!response.ok) throw new Error("SQL export failed");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `eazydata-backup-${Date.now()}.sql`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Export Error:", error);
      alert("SQL dosyası indirilemedi.");
    }
  };

  if (!user) {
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
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="text-sm font-bold text-slate-700 block mb-2">
                Kullanıcı Adı
              </label>
              <input
                type="text"
                className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-4 outline-none"
                value={loginForm.username}
                onChange={(e) =>
                  setLoginForm({ ...loginForm, username: e.target.value })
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
                value={loginForm.password}
                onChange={(e) =>
                  setLoginForm({ ...loginForm, password: e.target.value })
                }
                placeholder="Şifreniz"
                required
              />
            </div>
            {loginError && (
              <div className="bg-red-50 text-red-700 p-3 rounded-xl flex items-center gap-2">
                <AlertCircle className="w-5 h-5" />
                <span>{loginError}</span>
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
                  setLoginForm({ username: "admin", password: "admin123" });
                }}
                className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-3 rounded-xl font-bold shadow-lg"
              >
                👨‍💼 Admin
              </button>
              <button
                onClick={() => {
                  setLoginForm({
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
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {user.role === "PERSONEL" ? (
        <PersonelDashboard
          user={user}
          handleLogout={handleLogout}
          currentView={currentView}
          setCurrentView={setCurrentView}
          myProductsCount={myProducts.length}
        >
          {currentView === "wizard" ? (
            <ProductWizard
              wizardStep={wizardStep}
              capturedImage={capturedImage}
              videoRef={videoRef}
              cameraReady={cameraReady}
              capturePhoto={capturePhoto}
              startCamera={startCamera}
              stopCamera={stopCamera}
              setCapturedImage={setCapturedImage}
              loading={loading}
              statusMsg={statusMsg}
              isAiReady={isAiReady}
              productData={productData}
              setProductData={setProductData}
              nextStep={nextStep}
              prevStep={prevStep}
              brands={brands}
              categories={categories}
              units={units}
              setShowBarcodeScanner={setShowBarcodeScanner}
              saveProduct={saveProduct}
              canvasRef={canvasRef}
            />
          ) : (
            <MyProducts
              myProducts={myProducts}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              filterCategory={filterCategory}
              setFilterCategory={setFilterCategory}
              setEditingProduct={setEditingProduct}
              setShowEditModal={setShowEditModal}
              deleteProduct={deleteProduct}
              setCurrentView={setCurrentView}
            />
          )}
        </PersonelDashboard>
      ) : (
        <div className="min-h-screen bg-slate-900 text-slate-100 font-sans selection:bg-indigo-500 selection:text-white">
          {/* Top Navigation Bar */}
          <header className="bg-slate-800/50 backdrop-blur-xl border-b border-slate-700 sticky top-0 z-50">
            <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-gradient-to-tr from-indigo-500 to-purple-500 p-2 rounded-lg shadow-lg shadow-indigo-500/20">
                  <Box className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h1 className="text-lg font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                    EazyData Admin
                  </h1>
                  <p className="text-[10px] text-slate-400 font-medium tracking-wide">
                    YÖNETİM PANELİ
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="hidden md:flex items-center gap-2 mr-4">
                  <button
                    onClick={exportExcel}
                    className="px-4 py-2 bg-emerald-600/10 hover:bg-emerald-600/20 text-emerald-400 border border-emerald-600/20 rounded-lg text-xs font-bold transition flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" /> Excel
                  </button>
                  <button
                    onClick={exportSQL}
                    className="px-4 py-2 bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border border-blue-600/20 rounded-lg text-xs font-bold transition flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" /> SQL
                  </button>
                </div>

                <div className="h-8 w-px bg-slate-700 mx-2 hidden md:block"></div>

                <div className="flex items-center gap-3 pl-2">
                  <div className="text-right hidden sm:block">
                    <div className="text-sm font-bold text-white">
                      {user.fullName}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      Süper Admin
                    </div>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="p-2 bg-slate-700 hover:bg-red-500/20 hover:text-red-400 text-slate-400 rounded-lg transition-colors"
                    title="Çıkış Yap"
                  >
                    <LogOut className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          </header>

          <main className="max-w-7xl mx-auto p-6 md:p-8">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              {/* Stat Card 1 */}
              <div className="group relative overflow-hidden bg-slate-800 border border-slate-700 rounded-2xl p-6 hover:border-indigo-500/50 transition-all duration-300">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <ShoppingBag className="w-24 h-24 text-indigo-400 rotate-12" />
                </div>
                <div className="relative z-10">
                  <div className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">
                    Toplam Stok
                  </div>
                  <div className="text-4xl font-black text-white mb-2">
                    {inventory.length}
                  </div>
                  <div className="flex items-center gap-1 text-xs text-emerald-400 bg-emerald-400/10 w-fit px-2 py-1 rounded">
                    <TrendingUp className="w-3 h-3" /> %12 Artış
                  </div>
                </div>
              </div>

              {/* Stat Card 2 */}
              <div className="group relative overflow-hidden bg-slate-800 border border-slate-700 rounded-2xl p-6 hover:border-purple-500/50 transition-all duration-300">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <Users className="w-24 h-24 text-purple-400 rotate-12" />
                </div>
                <div className="relative z-10">
                  <div className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">
                    Aktif Personel
                  </div>
                  <div className="text-4xl font-black text-white mb-2">
                    {users.filter((u) => u.role === "PERSONEL").length}
                  </div>
                  <div className="text-xs text-slate-500">
                    Son 30 günde aktif
                  </div>
                </div>
              </div>

              {/* Stat Card 3 */}
              <div className="group relative overflow-hidden bg-slate-800 border border-slate-700 rounded-2xl p-6 hover:border-emerald-500/50 transition-all duration-300">
                <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                  <CheckCircle2 className="w-24 h-24 text-emerald-400 rotate-12" />
                </div>
                <div className="relative z-10">
                  <div className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">
                    Bugün Eklenen
                  </div>
                  <div className="text-4xl font-black text-white mb-2">
                    {
                      inventory.filter(
                        (i) =>
                          new Date(i.createdAt).toDateString() ===
                          new Date().toDateString()
                      ).length
                    }
                  </div>
                  <div className="text-xs text-slate-500">24 Saatlik Akış</div>
                </div>
              </div>
            </div>

            {/* Navigation Tabs */}
            <div className="flex items-center gap-2 mb-6 bg-slate-800/50 p-1.5 rounded-xl border border-slate-700 w-fit">
              {[
                { id: "inventory", label: "Envanter Yönetimi", icon: Box },
                { id: "users", label: "Personel & Kullanıcılar", icon: Users },
                {
                  id: "catalogs",
                  label: "Kataloglar & Tanımlar",
                  icon: Settings,
                },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setAdminView(tab.id)}
                  className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all ${
                    adminView === tab.id
                      ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/25"
                      : "text-slate-400 hover:text-white hover:bg-slate-700"
                  }`}
                >
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Main Content Area */}
            <div className="bg-slate-800 border border-slate-700 rounded-2xl p-1 overflow-hidden shadow-2xl">
              <div className="bg-white rounded-xl min-h-[500px]">
                {adminView === "catalogs" && (
                  <div className="p-4">
                    <AdminCatalogs
                      brands={brands}
                      categories={categories}
                      newBrand={newBrand}
                      setNewBrand={setNewBrand}
                      newCategory={newCategory}
                      setNewCategory={setNewCategory}
                      addBrand={addBrand}
                      deleteBrand={deleteBrand}
                      addCategory={addCategory}
                      deleteCategory={deleteCategory}
                      API_URL={API_URL}
                    />
                  </div>
                )}
                {adminView === "inventory" && (
                  <AdminInventory
                    inventory={inventory}
                    adminSearchQuery={adminSearchQuery}
                    setAdminSearchQuery={setAdminSearchQuery}
                    adminFilterCategory={adminFilterCategory}
                    setAdminFilterCategory={setAdminFilterCategory}
                    adminFilterPersonel={adminFilterPersonel}
                    setAdminFilterPersonel={setAdminFilterPersonel}
                    setEditingProduct={setEditingProduct}
                    setShowEditModal={setShowEditModal}
                    deleteProduct={deleteProduct}
                  />
                )}
                {adminView === "users" && (
                  <div className="p-4">
                    <AdminUsers
                      users={users}
                      fetchUsers={fetchUsers}
                      API_URL={API_URL}
                    />
                  </div>
                )}
              </div>
            </div>
          </main>
        </div>
      )}

      {/* Shared Modals */}
      {showEditModal && editingProduct && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 w-full max-w-2xl shadow-2xl my-8">
            <h2 className="text-2xl font-bold mb-6">Ürünü Düzenle</h2>
            <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-2">
              {/* Temel Bilgiler */}
              <div className="bg-slate-50 p-4 rounded-xl space-y-3">
                <h3 className="text-sm font-bold text-slate-600 uppercase">
                  Temel Bilgiler
                </h3>
                <input
                  type="text"
                  value={editingProduct.name}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      name: e.target.value,
                    })
                  }
                  className="w-full bg-white border-2 border-slate-200 rounded-xl p-3 outline-none focus:border-indigo-500"
                  placeholder="Ürün Adı"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={editingProduct.brand || ""}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        brand: e.target.value,
                      })
                    }
                    className="w-full bg-white border-2 border-slate-200 rounded-xl p-3 outline-none focus:border-indigo-500"
                    placeholder="Marka"
                  />
                  <input
                    type="text"
                    value={
                      editingProduct.barcode ||
                      editingProduct.generated_barcode ||
                      ""
                    }
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        barcode: e.target.value,
                      })
                    }
                    className="w-full bg-white border-2 border-slate-200 rounded-xl p-3 outline-none font-mono focus:border-indigo-500"
                    placeholder="Barkod"
                  />
                </div>
              </div>

              {/* Kategori ve Tip */}
              <div className="bg-slate-50 p-4 rounded-xl space-y-3">
                <h3 className="text-sm font-bold text-slate-600 uppercase">
                  Kategori & Tip
                </h3>
                <div className="grid grid-cols-3 gap-3">
                  <input
                    type="text"
                    value={editingProduct.category || ""}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        category: e.target.value,
                      })
                    }
                    className="w-full bg-white border-2 border-slate-200 rounded-xl p-3 outline-none focus:border-indigo-500"
                    placeholder="Kategori"
                  />
                  <input
                    type="text"
                    value={
                      editingProduct.sub_category ||
                      editingProduct.subCategory ||
                      ""
                    }
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        sub_category: e.target.value,
                        subCategory: e.target.value,
                      })
                    }
                    className="w-full bg-white border-2 border-slate-200 rounded-xl p-3 outline-none focus:border-indigo-500"
                    placeholder="Alt Kategori"
                  />
                  <input
                    type="text"
                    value={
                      editingProduct.product_type ||
                      editingProduct.productType ||
                      ""
                    }
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        product_type: e.target.value,
                        productType: e.target.value,
                      })
                    }
                    className="w-full bg-white border-2 border-slate-200 rounded-xl p-3 outline-none focus:border-indigo-500"
                    placeholder="Ürün Tipi"
                  />
                </div>
              </div>

              {/* Miktar & Birim */}
              <div className="bg-slate-50 p-4 rounded-xl space-y-3">
                <h3 className="text-sm font-bold text-slate-600 uppercase">
                  Stok Bilgisi
                </h3>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs text-slate-500 mb-1 block">
                      Miktar
                    </label>
                    <input
                      type="number"
                      value={editingProduct.quantity}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          quantity: e.target.value,
                        })
                      }
                      className="w-full bg-white border-2 border-slate-200 rounded-xl p-3 outline-none focus:border-indigo-500"
                      placeholder="Miktar"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-500 mb-1 block">
                      Birim
                    </label>
                    <select
                      value={editingProduct.unit}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          unit: e.target.value,
                        })
                      }
                      className="w-full bg-white border-2 border-slate-200 rounded-xl p-3 outline-none focus:border-indigo-500"
                    >
                      {(units.length > 0
                        ? units
                        : [
                            "Adet",
                            "Kg",
                            "Litre",
                            "Metre",
                            "Paket",
                            "Kutu",
                            "Gram",
                            "Cm",
                            "M2",
                            "Set",
                          ]
                      ).map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-slate-500 mb-1 block">
                      Min. Stok
                    </label>
                    <input
                      type="number"
                      value={editingProduct.minStock || ""}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          minStock: e.target.value,
                        })
                      }
                      className="w-full bg-white border-2 border-slate-200 rounded-xl p-3 outline-none focus:border-indigo-500"
                      placeholder="5"
                    />
                  </div>
                </div>
              </div>

              {/* Fiyatlar */}
              <div className="bg-emerald-50 p-4 rounded-xl space-y-3">
                <h3 className="text-sm font-bold text-emerald-700 uppercase">
                  💰 Fiyat Bilgileri
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-slate-500 mb-1 block">
                      Alış Fiyatı (₺)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={editingProduct.purchasePrice || ""}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          purchasePrice: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-full bg-white border-2 border-slate-200 rounded-xl p-3 outline-none focus:border-emerald-500"
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-500 mb-1 block">
                      Satış Fiyatı (₺)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={editingProduct.salePrice || ""}
                      onChange={(e) =>
                        setEditingProduct({
                          ...editingProduct,
                          salePrice: parseFloat(e.target.value) || 0,
                        })
                      }
                      className="w-full bg-white border-2 border-slate-200 rounded-xl p-3 outline-none focus:border-emerald-500"
                      placeholder="0.00"
                    />
                  </div>
                </div>
                {/* Kar Marjı Gösterimi */}
                {editingProduct.purchasePrice > 0 &&
                  editingProduct.salePrice > 0 && (
                    <div className="flex items-center gap-4 bg-white p-3 rounded-xl border border-emerald-200">
                      <div className="text-sm text-slate-600">
                        <span className="font-medium">Kar:</span>{" "}
                        <span className="text-emerald-600 font-bold">
                          ₺
                          {(
                            editingProduct.salePrice -
                            editingProduct.purchasePrice
                          ).toFixed(2)}
                        </span>
                      </div>
                      <div className="text-sm text-slate-600">
                        <span className="font-medium">Marj:</span>{" "}
                        <span className="text-indigo-600 font-bold">
                          %
                          {(
                            ((editingProduct.salePrice -
                              editingProduct.purchasePrice) /
                              editingProduct.purchasePrice) *
                            100
                          ).toFixed(1)}
                        </span>
                      </div>
                    </div>
                  )}
              </div>

              {/* Depo Konumu */}
              <div className="bg-blue-50 p-4 rounded-xl space-y-3">
                <h3 className="text-sm font-bold text-blue-700 uppercase">
                  📍 Depo Konumu
                </h3>
                <input
                  type="text"
                  value={editingProduct.location || ""}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      location: e.target.value,
                    })
                  }
                  className="w-full bg-white border-2 border-slate-200 rounded-xl p-3 outline-none focus:border-blue-500"
                  placeholder="Örn: Raf A-3, Koridor 2"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowEditModal(false)}
                className="flex-1 bg-slate-200 p-3 rounded-xl font-bold hover:bg-slate-300 transition"
              >
                İptal
              </button>
              <button
                onClick={updateProduct}
                disabled={loading}
                className="flex-1 bg-indigo-600 text-white p-3 rounded-xl font-bold hover:bg-indigo-700 transition"
              >
                {loading ? "..." : "💾 Kaydet"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showBarcodeScanner && (
        <div className="fixed inset-0 bg-black z-[200] flex flex-col">
          <div className="p-4 flex justify-between items-center text-white bg-black/50">
            <button
              onClick={() => {
                setShowBarcodeScanner(false);
                stopContinuousScanning();
              }}
              className="p-2 bg-white/20 rounded-lg"
            >
              <X className="w-6 h-6" />
            </button>
            <div className="text-center">
              <span className="font-bold text-lg block">Barkod Tara</span>
              <span className="text-[10px] opacity-70">Yüksek Performans</span>
            </div>
            <div className="w-10"></div>
          </div>
          <div className="flex-1 relative bg-black flex items-center justify-center overflow-hidden">
            <div id="barcode-reader" className="w-full h-full"></div>
            {isScanning && cameraReady && (
              <div className="absolute top-1/2 left-0 right-0 h-[2px] bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.8)] animate-scan-line z-20"></div>
            )}
          </div>
          <div className="p-6 bg-slate-900 text-white/60 text-xs text-center">
            Barkodu merkeze getirin.
          </div>
          <div id="barcode-reader-hidden" className="hidden"></div>
          <canvas ref={canvasRef} className="hidden" />
        </div>
      )}
    </div>
  );
};

export default App;

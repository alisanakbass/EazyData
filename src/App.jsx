import React, { useState, useRef, useEffect, Suspense, lazy } from "react";
// html5-qrcode dinamik import edilecek.
import { X, Loader2, QrCode } from "lucide-react";
import toast, { Toaster } from "react-hot-toast";
import ConfirmationModal from "./components/common/ConfirmationModal";

// Lazy Loaded Components
// Bu değişiklik sayesinde admin giren personel kodunu, personel giren admin kodunu indirmez.
const AdminLayout = lazy(() => import("./components/admin/AdminLayout"));
const PersonelDashboard = lazy(() =>
  import("./components/personel/PersonelDashboard")
);
const PersonelMenu = lazy(() => import("./components/personel/PersonelMenu"));
const ProductWizard = lazy(() => import("./components/personel/ProductWizard"));
const MyProducts = lazy(() => import("./components/personel/MyProducts"));
const BarcodeLabeling = lazy(() =>
  import("./components/personel/BarcodeLabeling")
);
const Login = lazy(() => import("./pages/Login"));

// Loading Component
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50">
    <div className="flex flex-col items-center gap-4">
      <Loader2 className="w-12 h-12 text-indigo-600 animate-spin" />
      <p className="text-slate-500 font-medium">Yükleniyor...</p>
    </div>
  </div>
);

// Constants
import { MARKALAR, KATEGORILER } from "./constants/catalogs";
import { NALBUR_SÖZLÜĞÜ } from "./constants/translations";

// Vite proxy kullanıyoruz, API istekleri aynı origin'den gidiyor
const API_URL = "/api";

const App = () => {
  // Auth State
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("user");
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem("token"));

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
  const [currentView, setCurrentView] = useState("menu"); // menu, wizard, update, delete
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
  const [showEditBarcodeScanner, setShowEditBarcodeScanner] = useState(false);

  // Confirmation Modal State
  const [confirmation, setConfirmation] = useState({
    isOpen: false,
    title: "",
    message: "",
    onConfirm: () => {},
    type: "danger",
  });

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
      if (
        ws &&
        (ws.readyState === WebSocket.OPEN ||
          ws.readyState === WebSocket.CONNECTING)
      ) {
        ws.close();
      }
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
      const mode = currentView === "wizard" ? "wizard" : "search";
      const timer = setTimeout(() => startContinuousScanning(mode), 300);
      return () => clearTimeout(timer);
    } else {
      stopContinuousScanning();
    }
  }, [showBarcodeScanner]);

  useEffect(() => {
    if (showEditBarcodeScanner) {
      const timer = setTimeout(
        () => startContinuousScanning("edit", "barcode-reader-edit"),
        300
      );
      return () => clearTimeout(timer);
    } else {
      stopContinuousScanning();
    }
  }, [showEditBarcodeScanner]);

  // AI Model Loading
  // AI Model Loading (Lazy)
  // AI modelini sadece ProductWizard ve scan-barcode kullanıldığı zamanlarda yüklemek
  // performansı artırır. Ancak şimdilik sadece dinamik import ile main thread'i rahatlatıyoruz.

  /*
   * NOT: Kullanıcı "AI ile taramayı devreden çıkar" dediği için ve hızlanma istediği için
   * bu ağır kütüphaneleri başlangıçta yüklemeyi tamamen iptal ediyoruz.
   * Eğer tekrar AI özelliği isstenirse burası açılabilir ve dinamik import ile yapılabilir.
   */
  /*
  useEffect(() => {
    const loadModel = async () => {
      try {
        // Dinamik import ile lazy loading
        const tf = await import("@tensorflow/tfjs");
        const mobilenet = await import("@tensorflow-models/mobilenet");
        
        await tf.ready();
        const model = await mobilenet.load({ version: 2, alpha: 1.0 });
        aiModelRef.current = model;
        setIsAiReady(true);
      } catch (err) {
        console.error("AI Model Loading Error:", err);
      }
    };
    // loadModel(); // AI kapalı
  }, []);
  */

  // API Helper
  const authFetch = async (url, options = {}) => {
    const currentToken = token || localStorage.getItem("token");
    const headers = {
      ...options.headers,
      Authorization: `Bearer ${currentToken}`,
    };
    return fetch(url, { ...options, headers });
  };

  // API Functions
  const fetchInventory = async () => {
    try {
      // Tüm ürünleri al (sayfalama olmadan, eski davranış için)
      const res = await authFetch(`${API_URL}/products?all=true&limit=10000`);
      if (res.status === 401) return handleLogout();
      const result = await res.json();
      // Yeni format: { data: [...], pagination: {...} }
      setInventory(result.data || result); // Geriye uyumluluk
    } catch (e) {
      console.error(e);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await authFetch(`${API_URL}/users`);
      setUsers(await res.json());
    } catch (e) {
      console.error(e);
    }
  };

  const fetchMyProducts = async () => {
    try {
      const res = await authFetch(`${API_URL}/products?all=true&limit=10000`);
      const result = await res.json();
      setMyProducts(result.data || result); // Geriye uyumluluk
    } catch (e) {
      console.error(e);
    }
  };

  const fetchBrands = async () => {
    try {
      const res = await authFetch(`${API_URL}/brands`);
      const data = await res.json();
      setBrands(data.map((b) => b.name));
    } catch (e) {
      setBrands(MARKALAR);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await authFetch(`${API_URL}/categories`);
      const data = await res.json();
      setCategories(data.map((c) => c.name));
    } catch (e) {
      setCategories(KATEGORILER);
    }
  };

  const fetchUnits = async () => {
    try {
      const res = await authFetch(`${API_URL}/units`);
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

  const deleteProduct = (id) => {
    setConfirmation({
      isOpen: true,
      title: "Ürünü Sil",
      message:
        "Bu ürünü silmek istediğinize emin misiniz? Bu işlem geri alınamaz.",
      type: "danger",
      confirmText: "Evet, Sil",
      onConfirm: () => executeDeleteProduct(id),
    });
  };

  const executeDeleteProduct = async (id) => {
    try {
      const res = await authFetch(`${API_URL}/products/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success("Ürün başarıyla silindi!");
        user.role === "PERSONEL" ? fetchMyProducts() : fetchInventory();
      } else {
        const errorData = await res.json().catch(() => ({}));
        toast.error(
          `Hata: ${
            errorData.message || errorData.error || "Silme işlemi başarısız"
          }`
        );
      }
    } catch (e) {
      console.error(e);
      toast.error("Bağlantı hatası oluştu.");
    }
  };

  const updateProduct = async () => {
    if (!editingProduct) return;
    setLoading(true);
    try {
      const res = await authFetch(`${API_URL}/products/${editingProduct.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingProduct),
      });
      if (res.ok) {
        toast.success("Ürün başarıyla güncellendi!");
        setShowEditModal(false);
        setShowEditBarcodeScanner(false);
        user.role === "PERSONEL" ? fetchMyProducts() : fetchInventory();
      } else {
        const errorData = await res.json().catch(() => ({}));
        toast.error(
          `Hata: ${
            errorData.message || errorData.error || "Güncelleme başarısız"
          }`
        );
      }
    } catch (e) {
      console.error(e);
      toast.error("Bağlantı hatası oluştu.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (formData) => {
    setLoginError("");
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (res.ok) {
        setUser(data.user);
        setToken(data.accessToken);
        localStorage.setItem("user", JSON.stringify(data.user));
        localStorage.setItem("token", data.accessToken);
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
    setToken(null);
    localStorage.removeItem("user");
    localStorage.removeItem("token");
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
      const { Html5Qrcode } = await import("html5-qrcode");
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

  const startContinuousScanning = async (
    target = "wizard",
    elementId = "barcode-reader"
  ) => {
    stopCamera();
    setIsScanning(true);
    setStatusMsg("🔍 Barkod aranıyor...");
    try {
      if (html5QrCodeRef.current)
        await html5QrCodeRef.current.stop().catch(() => {});

      const { Html5Qrcode } = await import("html5-qrcode");
      const html5QrCode = new Html5Qrcode(elementId);
      html5QrCodeRef.current = html5QrCode;
      await html5QrCode.start(
        { facingMode: "environment" },
        { fps: 20, qrbox: { width: 300, height: 200 }, aspectRatio: 1.777778 },
        (decodedText) => {
          if (target === "wizard") {
            setProductData((prev) => ({ ...prev, barcode: decodedText }));
            setShowBarcodeScanner(false);
          } else if (target === "edit") {
            setEditingProduct((prev) => ({ ...prev, barcode: decodedText }));
            setShowEditBarcodeScanner(false);
          } else {
            console.log("Setting search query:", decodedText);
            setSearchQuery(decodedText);
            setShowBarcodeScanner(false);
          }
          setStatusMsg(`✅ Okundu: ${decodedText}`);
          if (navigator.vibrate) navigator.vibrate(100);
          stopContinuousScanning();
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
      const res = await authFetch(`${API_URL}/products`, {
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
        toast.error("Bu barkod zaten kayıtlı! Yeni üretilecek.");
        setProductData((p) => ({ ...p, barcode: "" }));
        return saveProduct();
      }
      if (res.ok) {
        toast.success("Ürün başarıyla kaydedildi!");
        fetchMyProducts();
        resetWizard();
      } else {
        const errorMsg =
          result.details?.[0]?.message || result.error || "Bilinmeyen hata";
        toast.error("Hata: " + errorMsg);
      }
    } catch (e) {
      toast.error("Bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <Suspense fallback={<PageLoader />}>
        <Login onLogin={handleLogin} loading={loading} error={loginError} />
      </Suspense>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Suspense fallback={<PageLoader />}>
        {user.role === "PERSONEL" ? (
          <PersonelDashboard
            user={user}
            handleLogout={handleLogout}
            currentView={currentView}
            setCurrentView={setCurrentView}
            myProductsCount={myProducts.length}
          >
            {currentView === "menu" ? (
              <PersonelMenu
                setCurrentView={setCurrentView}
                myProductsCount={myProducts.length}
              />
            ) : currentView === "wizard" ? (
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
            ) : currentView === "labeling" ? (
              <BarcodeLabeling authFetch={authFetch} API_URL={API_URL} />
            ) : (
              <MyProducts
                mode={currentView} // 'update' or 'delete'
                myProducts={myProducts}
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                filterCategory={filterCategory}
                setFilterCategory={setFilterCategory}
                setEditingProduct={setEditingProduct}
                setShowEditModal={setShowEditModal}
                deleteProduct={deleteProduct}
                setShowBarcodeScanner={setShowBarcodeScanner}
              />
            )}
          </PersonelDashboard>
        ) : (
          <AdminLayout
            user={user}
            handleLogout={handleLogout}
            inventory={inventory}
            users={users}
            fetchUsers={fetchUsers}
            brands={brands}
            fetchBrands={fetchBrands}
            categories={categories}
            fetchCategories={fetchCategories}
            units={units}
            authFetch={authFetch}
            API_URL={API_URL}
            deleteProduct={deleteProduct}
            setEditingProduct={setEditingProduct}
            setShowEditModal={setShowEditModal}
          />
        )}
      </Suspense>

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
                  <div className="relative flex gap-2">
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
                          generated_barcode: "", // Kullanıcı barkod girerse otomatik olanı temizle
                        })
                      }
                      className="flex-1 bg-white border-2 border-slate-200 rounded-xl p-3 outline-none font-mono focus:border-indigo-500"
                      placeholder="Barkod giriniz veya QR okutun"
                    />
                    <button
                      type="button"
                      onClick={() => setShowEditBarcodeScanner(true)}
                      className="px-4 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors flex items-center justify-center"
                      title="Barkod Tara"
                    >
                      <QrCode className="w-5 h-5" />
                    </button>
                  </div>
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
                onClick={() => {
                  setShowEditModal(false);
                  setShowEditBarcodeScanner(false);
                }}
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

      {/* Edit Modal Barcode Scanner */}
      {showEditBarcodeScanner && (
        <div className="fixed inset-0 bg-black z-[200] flex flex-col">
          <div className="p-4 flex justify-between items-center text-white bg-black/50">
            <button
              onClick={() => {
                setShowEditBarcodeScanner(false);
                stopContinuousScanning();
              }}
              className="p-2 bg-white/20 rounded-lg"
            >
              <X className="w-6 h-6" />
            </button>
            <div className="text-center">
              <span className="font-bold text-lg block">Barkod Tara</span>
              <span className="text-[10px] opacity-70">Düzenleme İçin</span>
            </div>
            <div className="w-10"></div>
          </div>
          <div className="flex-1 relative bg-black flex items-center justify-center overflow-hidden">
            <div id="barcode-reader-edit" className="w-full h-full"></div>
            {isScanning && cameraReady && (
              <div className="absolute top-1/2 left-0 right-0 h-[2px] bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.8)] animate-scan-line z-20"></div>
            )}
          </div>
          <div className="p-6 bg-slate-900 text-white/60 text-xs text-center">
            Barkodu merkeze getirin.
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={confirmation.isOpen}
        onClose={() => setConfirmation({ ...confirmation, isOpen: false })}
        onConfirm={confirmation.onConfirm}
        title={confirmation.title}
        message={confirmation.message}
        type={confirmation.type}
        confirmText={confirmation.confirmText}
      />
      <Toaster position="top-right" />
    </div>
  );
};

export default App;

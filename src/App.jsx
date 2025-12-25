import React, { useState, useRef, useEffect } from "react";
import { Html5Qrcode } from "html5-qrcode";
import * as tf from "@tensorflow/tfjs";
import * as mobilenet from "@tensorflow-models/mobilenet";
import AutocompleteInput from "./components/AutocompleteInput";
import AdminCatalogs from "./components/admin/AdminCatalogs";
import { MARKALAR, KATEGORILER } from "./constants/catalogs";
import {
  Camera,
  Package,
  Barcode,
  Save,
  Loader2,
  CheckCircle2,
  X,
  Download,
  AlertCircle,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  LogOut,
  Users,
  ShoppingBag,
} from "lucide-react";

// API Base URL - Dinamik (hem bilgisayar hem telefon için)
// Eğer localhost ise localhost:3000, değilse mevcut hostname:3000 kullan
const getApiUrl = () => {
  const hostname = window.location.hostname;
  // localhost veya 127.0.0.1 ise localhost kullan
  if (hostname === "localhost" || hostname === "127.0.0.1") {
    return "http://localhost:3000/api";
  }
  // Aksi halde mevcut hostname'i kullan (telefon için)
  return `http://${hostname}:3000/api`;
};

const API_URL = getApiUrl();

console.log("🔗 API URL:", API_URL);
console.log("📱 Hostname:", window.location.hostname);

// Nalbur Sözlüğü: İngilizce AI sonuçlarını Türkçe nalbur terimlerine çevirir
const NALBUR_SÖZLÜĞÜ = {
  // El Aletleri
  hammer: "Çekiç",
  hatchet: "Keser",
  axe: "Balta",
  screwdriver: "Tornavida",
  pliers: "Pense",
  pincers: "Kerpeten",
  saw: "Testere",
  chainsaw: "Motorlu Testere",
  handsaw: "El Testeresi",
  wrench: "Anahtar",
  spanner: "Somun Anahtarı",
  "adjustable wrench": "Kurbağacık",
  drill: "Matkap",
  "measuring stick": "Metre",
  "tape measure": "Şerit Metre",
  rule: "Metre",
  mallet: "Tokmak",
  "spirit level": "Su Terazisi",
  trowel: "Mala",
  scraper: "Ispatula",
  toolbox: "Takım Çantası",
  scissors: "Makas",
  shears: "Sac Makası",
  file: "Eğe",
  chisel: "İskarpela",
  vice: "Mengen",

  // İnşaat & Boya
  shovel: "Kürek",
  pick: "Kazma",
  brush: "Fırça",
  "paint roller": "Boya Rulosu",
  bucket: "Kova",
  ladder: "Merdiven",
  mortar: "Harç",
  cement: "Çimento",
  brick: "Tuğla",
  wheelbarrow: "El Arabası",

  // Hırdavat & Bağlantı
  padlock: "Asma Kilit",
  lock: "Kilit",
  bolt: "Civata",
  screw: "Vida",
  nail: "Çivi",
  nut: "Somun",
  washer: "Pul",
  hinge: "Menteşe",
  hook: "Kanca",
  chain: "Zincir",
  wire: "Tel",
  rope: "Halat",
  tape: "Bant",
  "duct tape": "Koli Bandı",

  // Tesisat & Elektrik
  pipe: "Boru",
  faucet: "Musluk",
  plug: "Fiş",
  socket: "Priz",
  switch: "Anahtar / Düğme",
  bulb: "Ampul",
  torch: "El Feneri",
  battery: "Pil",
  hose: "Hortum",
  valve: "Vana",

  // Diğer Nalbur Malzemeleri
  gloves: "İş Eldiveni",
  helmet: "Baret",
  mask: "Maske",
  boots: "İş Botu",
  vest: "İş Yeleği",
};

const App = () => {
  // Auth State
  const [user, setUser] = useState(null);
  const [loginForm, setLoginForm] = useState({ username: "", password: "" });
  const [loginError, setLoginError] = useState("");

  // Wizard State (Personel)
  const [currentView, setCurrentView] = useState("wizard"); // wizard, myproducts
  const [wizardStep, setWizardStep] = useState(0); // 0: photo, 1: name, 2: brand, 3: category, 4: barcode, 5: summary
  const [loading, setLoading] = useState(false);
  const [capturedImage, setCapturedImage] = useState(null);
  const [statusMsg, setStatusMsg] = useState("");
  const [cameraReady, setCameraReady] = useState(false);
  const [showBarcodeScanner, setShowBarcodeScanner] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const isScanningRef = useRef(false);
  const [scanInterval, setScanInterval] = useState(null);
  const html5QrCodeRef = useRef(null);
  const aiModelRef = useRef(null);
  const [isAiReady, setIsAiReady] = useState(false);

  // Product Data
  const [productData, setProductData] = useState({
    name: "",
    brand: "",
    barcode: "",
    quantity: "1",
    unit: "Adet",
    category: "",
  });

  // Admin State
  const [inventory, setInventory] = useState([]);
  const [users, setUsers] = useState([]);

  // Katalog State (Dinamik)
  const [brands, setBrands] = useState([]);
  const [categories, setCategories] = useState([]);

  // Personel State
  const [myProducts, setMyProducts] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [editingProduct, setEditingProduct] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);

  // Admin State - Filters
  const [adminSearchQuery, setAdminSearchQuery] = useState("");
  const [adminFilterCategory, setAdminFilterCategory] = useState("");
  const [adminFilterPersonel, setAdminFilterPersonel] = useState("");
  const [adminView, setAdminView] = useState("inventory"); // inventory, users, catalogs

  // Katalog Form State
  const [newBrand, setNewBrand] = useState("");
  const [newCategory, setNewCategory] = useState("");

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const wsRef = useRef(null);

  // WebSocket bağlantısı
  useEffect(() => {
    if (!user) return;

    const ws = new WebSocket("ws://localhost:3000");
    wsRef.current = ws;

    ws.onopen = () => console.log("✅ WebSocket bağlandı");
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === "NEW_PRODUCT") {
        setInventory((prev) => [data.product, ...prev]);
      }
    };

    return () => ws.close();
  }, [user]);

  // Fetch data (Admin)
  useEffect(() => {
    if (user && user.role === "ADMIN") {
      fetchInventory();
      fetchUsers();
    }
  }, [user]);

  // Fetch data (Personel)
  useEffect(() => {
    if (user && user.role === "PERSONEL") {
      fetchMyProducts();
    }
  }, [user]);

  // Katalogları yükle (Her kullanıcı için)
  useEffect(() => {
    if (user) {
      fetchBrands();
      fetchCategories();
    }
  }, [user]);

  // Kamerayı otomatik başlat (Wizard step 0'da)
  useEffect(() => {
    if (
      user &&
      user.role === "PERSONEL" &&
      currentView === "wizard" &&
      wizardStep === 0 &&
      !capturedImage
    ) {
      startCamera();
    } else if (wizardStep !== 0 && !showBarcodeScanner) {
      // Wizard step 0'dan çıkıldığında kamerayı kapat
      stopCamera();
    }

    // Cleanup: Component unmount olduğunda veya view değiştiğinde kamerayı kapat
    return () => {
      if (currentView !== "wizard" || !user || user.role !== "PERSONEL") {
        stopCamera();
      }
    };
  }, [user, currentView, wizardStep, capturedImage, showBarcodeScanner]);

  // Barkod tarayıcı otomatik başlatma
  useEffect(() => {
    if (showBarcodeScanner) {
      // Modal içindeki div'in render olması için kısa bir süre bekleyelim
      const timer = setTimeout(() => {
        startContinuousScanning();
      }, 300);
      return () => {
        clearTimeout(timer);
      };
    } else {
      // Barkod tarayıcı kapatıldığında kamerayı durdur
      stopContinuousScanning();
    }
  }, [showBarcodeScanner]);

  // AI Modelini Yükle (TensorFlow MobileNet)
  useEffect(() => {
    const loadModel = async () => {
      try {
        console.log("🧠 [AI] Yerel model yükleniyor...");
        await tf.ready();
        const model = await mobilenet.load({
          version: 2,
          alpha: 1.0,
        });
        aiModelRef.current = model;
        setIsAiReady(true);
        console.log("✅ [AI] Yerel model hazır!");
      } catch (err) {
        console.error("❌ [AI] Model yükleme hatası:", err);
      }
    };
    loadModel();
  }, []);

  const fetchInventory = async () => {
    try {
      const response = await fetch(`${API_URL}/products`);
      const data = await response.json();
      setInventory(data);
    } catch (error) {
      console.error("❌ Envanter yüklenemedi:", error);
    }
  };

  const fetchUsers = async () => {
    try {
      const response = await fetch(`${API_URL}/users`);
      const data = await response.json();
      setUsers(data);
    } catch (error) {
      console.error("❌ Kullanıcılar yüklenemedi:", error);
    }
  };

  const fetchMyProducts = async () => {
    try {
      const response = await fetch(`${API_URL}/products/my/${user.username}`);
      const data = await response.json();
      setMyProducts(data);
    } catch (error) {
      console.error("❌ Ürünlerim yüklenemedi:", error);
    }
  };

  // Katalog fetch fonksiyonları
  const fetchBrands = async () => {
    try {
      const response = await fetch(`${API_URL}/brands`);
      const data = await response.json();
      setBrands(data.map((b) => b.name));
    } catch (error) {
      console.error("❌ Markalar yüklenemedi:", error);
      // Hata durumunda static katalogları kullan
      setBrands(MARKALAR);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await fetch(`${API_URL}/categories`);
      const data = await response.json();
      setCategories(data.map((c) => c.name));
    } catch (error) {
      console.error("❌ Kategoriler yüklenemedi:", error);
      // Hata durumunda static katalogları kullan
      setCategories(KATEGORILER);
    }
  };

  // Ürün Silme
  const deleteProduct = async (productId) => {
    if (!confirm("Bu ürünü silmek istediğinizden emin misiniz?")) return;

    try {
      const response = await fetch(`${API_URL}/products/${productId}`, {
        method: "DELETE",
      });

      if (response.ok) {
        alert("✅ Ürün başarıyla silindi!");
        if (user.role === "PERSONEL") {
          fetchMyProducts();
        } else {
          fetchInventory();
        }
      } else {
        alert("❌ Silme hatası");
      }
    } catch (error) {
      console.error("Silme hatası:", error);
      alert("Ürün silinirken bir hata oluştu.");
    }
  };

  // Ürün Güncelleme
  const updateProduct = async () => {
    if (!editingProduct) return;
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/products/${editingProduct.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingProduct),
      });

      if (response.ok) {
        alert("✅ Ürün başarıyla güncellendi!");
        setShowEditModal(false);
        setEditingProduct(null);
        if (user.role === "PERSONEL") {
          fetchMyProducts();
        } else {
          fetchInventory();
        }
      } else {
        alert("❌ Güncelleme hatası");
      }
    } catch (error) {
      console.error("Güncelleme hatası:", error);
      alert("Ürün güncellenirken bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  // Katalog Yönetimi
  const addBrand = async () => {
    if (!newBrand.trim()) return;

    try {
      const response = await fetch(`${API_URL}/brands`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newBrand.trim(),
          createdBy: user.username,
        }),
      });

      if (response.ok) {
        setNewBrand("");
        fetchBrands();
        alert("✅ Marka eklendi!");
      } else {
        const data = await response.json();
        alert(data.error || "❌ Marka eklenemedi");
      }
    } catch (error) {
      console.error("Marka ekleme hatası:", error);
      alert("Bir hata oluştu");
    }
  };

  const deleteBrand = async (id) => {
    if (!confirm("Bu markayı silmek istediğinizden emin misiniz?")) return;

    try {
      const response = await fetch(`${API_URL}/brands/${id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        fetchBrands();
        alert("✅ Marka silindi!");
      }
    } catch (error) {
      console.error("Marka silme hatası:", error);
    }
  };

  const addCategory = async () => {
    if (!newCategory.trim()) return;

    try {
      const response = await fetch(`${API_URL}/categories`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newCategory.trim(),
          createdBy: user.username,
        }),
      });

      if (response.ok) {
        setNewCategory("");
        fetchCategories();
        alert("✅ Kategori eklendi!");
      } else {
        const data = await response.json();
        alert(data.error || "❌ Kategori eklenemedi");
      }
    } catch (error) {
      console.error("Kategori ekleme hatası:", error);
      alert("Bir hata oluştu");
    }
  };

  const deleteCategory = async (id) => {
    if (!confirm("Bu kategoriyi silmek istediğinizden emin misiniz?")) return;

    try {
      const response = await fetch(`${API_URL}/categories/${id}`, {
        method: "DELETE",
      });

      if (response.ok) {
        fetchCategories();
        alert("✅ Kategori silindi!");
      }
    } catch (error) {
      console.error("Kategori silme hatası:", error);
    }
  };

  // Login
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginForm),
      });

      const data = await response.json();

      if (response.ok) {
        setUser(data.user);
        setLoginForm({ username: "", password: "" });
      } else {
        setLoginError(data.error || "Giriş başarısız");
      }
    } catch (error) {
      setLoginError("Bağlantı hatası");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    // Tüm kamera kaynaklarını temizle
    stopCamera();
    stopContinuousScanning();
    setUser(null);
    resetWizard();
  };

  // Wizard Functions
  const resetWizard = () => {
    setWizardStep(0);
    setProductData({
      name: "",
      brand: "",
      barcode: "",
      quantity: "1",
      unit: "Adet",
      category: "",
    });
    setCapturedImage(null);
    setCameraReady(false);
    stopCamera();
  };

  // Direkt Çeviri Fonksiyonu
  const translateToTurkish = async (text) => {
    if (!text) return "";
    try {
      // AI'nın verdiği virgüllü sonuçlardan ilkini ve en önemlisini alalım
      const mainText = text.split(",")[0].trim();

      // Ücretsiz ve hızlı bir çeviri endpoint'i
      const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=tr&dt=t&q=${encodeURIComponent(
        mainText
      )}`;
      const response = await fetch(url);
      const data = await response.json();

      if (data && data[0] && data[0][0] && data[0][0][0]) {
        return data[0][0][0];
      }
      return mainText;
    } catch (error) {
      console.warn("Çeviri yapılamadı:", error);
      return text;
    }
  };

  const nextStep = () => {
    setWizardStep((prev) => prev + 1);
  };

  const prevStep = () => {
    setWizardStep((prev) => {
      const newStep = prev - 1;
      // Step 0'a dönüyorsak (fotoğraf adımı), çekilen fotoğrafı temizle
      if (newStep === 0) {
        setCapturedImage(null);
      }
      return newStep;
    });
  };

  // Camera Functions
  const startCamera = async () => {
    setCameraReady(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "environment",
          width: { ideal: 1280 },
          height: { ideal: 720 },
          // Bazı mobil tarayıcılar için odaklanma desteği
          advanced: [{ focusMode: "continuous" }],
        },
        audio: false,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          setCameraReady(true);
        };
      }
    } catch (err) {
      console.error("Kamera hatası:", err);
      alert("Kameraya erişilemedi. Lütfen izin verin.");
      setCameraReady(false);
    }
  };

  const stopCamera = () => {
    try {
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = videoRef.current.srcObject.getTracks();
        tracks.forEach((track) => {
          track.stop();
          console.log("🛑 [Camera] Track durduruldu:", track.kind);
        });
        videoRef.current.srcObject = null;
      }
      setCameraReady(false);
      console.log("✅ [Camera] Kamera tamamen kapatıldı");
    } catch (err) {
      console.error("❌ [Camera] Kapatma hatası:", err);
    }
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

      if (mode === "barcode") {
        stopContinuousScanning();
        scanBarcode(imageData);
      } else {
        identifyProduct(imageData);
      }
    }
  };

  // AI Functions (Yerel TensorFlow.js Sürümü)
  const identifyProduct = async (base64Image) => {
    if (!aiModelRef.current) {
      setStatusMsg("AI Modeli henüz hazır değil...");
      return;
    }

    setLoading(true);
    setStatusMsg("Ürün tanımlanıyor (Yerel AI)...");

    try {
      // Base64 görüntüsünü HTML Image elementine çevir
      const img = new Image();
      img.src = base64Image;

      await new Promise((resolve) => {
        img.onload = resolve;
      });

      // AI tahmini yap
      const predictions = await aiModelRef.current.classify(img);
      console.log("🤖 [AI] Tahminler:", predictions);

      if (predictions && predictions.length > 0) {
        // En yüksek ihtimali al
        const topPredictionRaw = predictions[0].className;
        const topPrediction = topPredictionRaw.toLowerCase();

        setStatusMsg("🔄 Türkçe'ye çevriliyor...");

        let finalName = "";

        // 1. Önce Nalbur Sözlüğü'ne bak (Öncelikli terimler için)
        const keywords = topPrediction.replace(/,/g, " ").split(" ");
        for (const word of keywords) {
          const cleanWord = word.trim();
          if (cleanWord.length < 3) continue;
          if (NALBUR_SÖZLÜĞÜ[cleanWord]) {
            finalName = NALBUR_SÖZLÜĞÜ[cleanWord];
            break;
          }
        }

        // 2. Eğer sözlükte yoksa DİREKT ÇEVİRİ yap
        if (!finalName) {
          finalName = await translateToTurkish(topPredictionRaw);
        }

        // Kelimenin ilk harfini büyüt
        finalName = finalName.charAt(0).toUpperCase() + finalName.slice(1);

        setProductData({
          ...productData,
          name: finalName,
        });

        setStatusMsg(`✅ Ürün: ${finalName}`);

        setTimeout(() => {
          setLoading(false);
          setStatusMsg("");
          nextStep();
        }, 1200);
      } else {
        setStatusMsg("❌ Ürün tanımlanamadı, manuel devam edin");
        setTimeout(() => {
          setLoading(false);
          setStatusMsg("");
          nextStep(); // Yine de devam et
        }, 1500);
      }
    } catch (error) {
      console.error("❌ [AI] Tanıma hatası:", error);
      setStatusMsg("❌ Bir hata oluştu");
      setLoading(false);
      nextStep();
    }
  };

  const scanBarcode = async (base64Image) => {
    // Manuel çekim için profesyonel engine fallback
    setLoading(true);
    setStatusMsg("Resim analiz ediliyor...");

    try {
      const html5QrCode = new Html5Qrcode("barcode-reader-hidden");
      const result = await html5QrCode.scanFile(base64Image, true);
      if (result) {
        setProductData((prev) => ({ ...prev, barcode: result }));
        setStatusMsg(`✅ Barkod okundu: ${result}`);
      }
      setTimeout(() => {
        setLoading(false);
        setStatusMsg("");
      }, 1500);
    } catch (err) {
      console.warn("Resimden okunamadı:", err);
      setStatusMsg("❌ Barkod okunamadı, manuel girin");
      setTimeout(() => {
        setLoading(false);
        setStatusMsg("");
      }, 1500);
    }
  };

  // Sürekli Barkod Tarama (Profesyonel Engine)
  const startContinuousScanning = async () => {
    // Önce standart kamera sistemini tamamen kapatalım ki çakışmasın
    stopCamera();

    if (!showBarcodeScanner) return;

    setIsScanning(true);
    setStatusMsg("🔍 Barkod aranıyor (Yüksek Performans)...");

    console.log("🔍 [Scanner] Başlatma süreci başladı...");
    try {
      // Önce varsa eski motoru temizle
      if (html5QrCodeRef.current) {
        console.log("♻️ [Scanner] Eski motor temizleniyor...");
        await html5QrCodeRef.current.stop().catch(() => {});
      }

      console.log("🏗️ [Scanner] Yeni Html5Qrcode nesnesi oluşturuluyor...");
      const html5QrCode = new Html5Qrcode("barcode-reader");
      html5QrCodeRef.current = html5QrCode;

      const config = {
        fps: 20,
        qrbox: { width: 300, height: 200 },
        aspectRatio: 1.777778,
      };

      console.log("📷 [Scanner] Kamera başlatılıyor (environment)...");
      await html5QrCode.start(
        { facingMode: "environment" },
        config,
        (decodedText) => {
          console.log("🎯 [Scanner] Barkod Yakalandı:", decodedText);
          setProductData((prev) => ({ ...prev, barcode: decodedText }));
          setStatusMsg(`✅ Başarıyla Okundu: ${decodedText}`);
          if (navigator.vibrate) navigator.vibrate(100);
          stopContinuousScanning();
          setShowBarcodeScanner(false);
        },
        (error) => {
          // Tarama devam...
        }
      );

      console.log("✅ [Scanner] Başarıyla başlatıldı!");
      setCameraReady(true);
    } catch (err) {
      console.error("❌ [Scanner] Başlatma hatası:", err);
      setStatusMsg(`❌ Hata: ${err.message || err}`);
      // Eğer environment başarısız olursa fallback olarak default kamerayı dene
      if (err.toString().includes("NotFound")) {
        console.log(
          "🔄 [Scanner] Kamera bulunamadı, varsayılan kamera deneniyor..."
        );
      }
    }
  };

  const stopContinuousScanning = async () => {
    setIsScanning(false);
    if (html5QrCodeRef.current) {
      try {
        console.log("🛑 [Scanner] Barkod tarayıcı durduruluyor...");
        await html5QrCodeRef.current.stop();
        html5QrCodeRef.current = null;
        setCameraReady(false);
        console.log("✅ [Scanner] Barkod tarayıcı tamamen durduruldu");
      } catch (err) {
        console.warn("⚠️ [Scanner] Durdurma hatası:", err);
      }
    }
  };

  // Save Product
  const saveProduct = async () => {
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/products`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...productData,
          createdBy: user.username,
          createdByName: user.fullName,
        }),
      });

      const result = await response.json();

      if (response.status === 409) {
        alert("Bu barkod zaten kayıtlı! Yeni barkod üretilecek.");
        // Barkodu temizle ve tekrar dene
        setProductData({ ...productData, barcode: "" });
        await saveProduct();
        return;
      }

      if (response.ok) {
        alert("✅ Ürün başarıyla kaydedildi!");
        fetchMyProducts(); // Listeyi güncelle
        resetWizard();
      } else {
        alert("❌ Kaydetme hatası: " + result.error);
      }
    } catch (error) {
      console.error("Kaydetme hatası:", error);
      alert("Veri kaydedilirken bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  // Export Functions
  const exportExcel = () => {
    window.open(`${API_URL}/export/excel`, "_blank");
  };

  const exportSQL = () => {
    window.open(`${API_URL}/export/sql`, "_blank");
  };

  // ==================== UI COMPONENTS ====================

  // Login Screen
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
                className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-4 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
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
                className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-4 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                value={loginForm.password}
                onChange={(e) =>
                  setLoginForm({ ...loginForm, password: e.target.value })
                }
                placeholder="Şifreniz"
                required
              />
            </div>

            {loginError && (
              <div className="bg-red-50 border-2 border-red-200 rounded-xl p-3 flex items-center gap-2 text-red-700">
                <AlertCircle className="w-5 h-5" />
                <span className="text-sm">{loginError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-indigo-600 text-white p-4 rounded-xl font-bold hover:bg-indigo-700 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                "Giriş Yap"
              )}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-200">
            <p className="text-xs text-slate-500 text-center mb-3">
              🚀 Hızlı Giriş:
            </p>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <button
                onClick={async () => {
                  setLoginForm({ username: "admin", password: "admin123" });
                  setLoginError("");
                  setLoading(true);
                  try {
                    const response = await fetch(`${API_URL}/login`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        username: "admin",
                        password: "admin123",
                      }),
                    });
                    const data = await response.json();
                    if (response.ok) {
                      setUser(data.user);
                    } else {
                      setLoginError(data.error || "Giriş başarısız");
                    }
                  } catch (error) {
                    setLoginError("Bağlantı hatası");
                  } finally {
                    setLoading(false);
                  }
                }}
                className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-3 rounded-xl font-bold hover:from-indigo-700 hover:to-purple-700 active:scale-95 transition-all shadow-lg"
              >
                👨‍💼 Admin
              </button>
              <button
                onClick={async () => {
                  setLoginForm({
                    username: "personel1",
                    password: "personel123",
                  });
                  setLoginError("");
                  setLoading(true);
                  try {
                    const response = await fetch(`${API_URL}/login`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        username: "personel1",
                        password: "personel123",
                      }),
                    });
                    const data = await response.json();
                    if (response.ok) {
                      setUser(data.user);
                    } else {
                      setLoginError(data.error || "Giriş başarısız");
                    }
                  } catch (error) {
                    setLoginError("Bağlantı hatası");
                  } finally {
                    setLoading(false);
                  }
                }}
                className="bg-gradient-to-r from-green-600 to-teal-600 text-white p-3 rounded-xl font-bold hover:from-green-700 hover:to-teal-700 active:scale-95 transition-all shadow-lg"
              >
                👤 Personel
              </button>
            </div>

            <p className="text-xs text-slate-500 text-center mb-3">
              veya manuel giriş:
            </p>
            <div className="space-y-2 text-xs text-slate-600">
              <div className="bg-slate-50 p-2 rounded-lg">
                <strong>Admin:</strong> admin / admin123
              </div>
              <div className="bg-slate-50 p-2 rounded-lg">
                <strong>Personel:</strong> personel1 / personel123
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== PERSONEL INTERFACE ====================
  if (user.role === "PERSONEL") {
    return (
      <div className="min-h-screen bg-slate-50">
        {/* Header */}
        <header className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-4 shadow-lg">
          <div className="max-w-md mx-auto flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold">EazyData</h1>
              <p className="text-xs text-indigo-100">{user.fullName}</p>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 bg-white/20 rounded-lg hover:bg-white/30 transition"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </header>

        <main className="max-w-md mx-auto p-4">
          {/* Navigation Tabs */}
          <div className="flex gap-2 mb-6">
            <button
              onClick={() => {
                stopCamera();
                stopContinuousScanning();
                setCurrentView("wizard");
              }}
              className={`flex-1 p-3 rounded-xl font-bold transition ${
                currentView === "wizard"
                  ? "bg-indigo-600 text-white"
                  : "bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              ➕ Yeni Ürün
            </button>
            <button
              onClick={() => {
                stopCamera();
                stopContinuousScanning();
                setCurrentView("myproducts");
              }}
              className={`flex-1 p-3 rounded-xl font-bold transition ${
                currentView === "myproducts"
                  ? "bg-indigo-600 text-white"
                  : "bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              📦 Ürünlerim ({myProducts.length})
            </button>
          </div>

          {/* Wizard View */}
          {currentView === "wizard" && (
            <>
              {/* Progress Bar */}
              <div className="mb-6">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-bold text-slate-700">
                    Adım {wizardStep + 1} / 6
                  </span>
                  <span className="text-xs text-slate-500">
                    {
                      [
                        "Fotoğraf",
                        "Ürün Adı",
                        "Marka",
                        "Kategori",
                        "Barkod",
                        "Özet",
                      ][wizardStep]
                    }
                  </span>
                </div>
                <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 transition-all duration-300"
                    style={{ width: `${((wizardStep + 1) / 6) * 100}%` }}
                  ></div>
                </div>
              </div>

              {/* Step 0: Photo */}
              {wizardStep === 0 && (
                <div className="space-y-6">
                  <div className="bg-white rounded-3xl p-6 shadow-xl">
                    <h2 className="text-2xl font-bold mb-4">Ürün Fotoğrafı</h2>
                    <p className="text-slate-600 mb-6">
                      Ürünün fotoğrafını çekin, yapay zeka otomatik olarak
                      tanıyacak.
                    </p>

                    <div className="flex items-center gap-2 mb-6 p-3 bg-slate-50 rounded-xl">
                      <div
                        className={`w-2 h-2 rounded-full ${
                          isAiReady
                            ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]"
                            : "bg-amber-500 animate-pulse"
                        }`}
                      ></div>
                      <span className="text-xs font-bold text-slate-600">
                        {isAiReady
                          ? "🧠 YEREL AI HAZIR"
                          : "🧠 AI MODELİ YÜKLENİYOR..."}
                      </span>
                    </div>

                    {!capturedImage ? (
                      <div className="relative">
                        <video
                          ref={videoRef}
                          autoPlay
                          playsInline
                          className="w-full h-96 bg-black rounded-2xl object-cover"
                        />

                        {/* Loading Overlay */}
                        {!cameraReady && (
                          <div className="absolute inset-0 bg-black/80 rounded-2xl flex items-center justify-center">
                            <div className="text-center text-white">
                              <Loader2 className="w-12 h-12 animate-spin mx-auto mb-3" />
                              <p className="text-lg font-bold">
                                Kamera Açılıyor...
                              </p>
                              <p className="text-sm text-white/70 mt-1">
                                Lütfen izin verin
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Frame Guide */}
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <div className="w-64 h-64 border-4 border-white/50 rounded-3xl"></div>
                        </div>

                        {/* Capture Button */}
                        <div className="absolute bottom-6 left-0 right-0 flex justify-center">
                          <button
                            onClick={() => capturePhoto("product")}
                            disabled={!cameraReady}
                            className="w-20 h-20 bg-white rounded-full border-4 border-indigo-600 active:scale-90 transition-transform shadow-2xl flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            <Camera className="w-8 h-8 text-indigo-600" />
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <img
                          src={capturedImage}
                          className="w-full h-96 rounded-2xl object-cover"
                          alt="Çekilen fotoğraf"
                        />
                        {loading ? (
                          <div className="text-center py-4">
                            <Loader2 className="w-8 h-8 animate-spin mx-auto text-indigo-600 mb-2" />
                            <p className="text-sm text-slate-600">
                              {statusMsg}
                            </p>
                          </div>
                        ) : (
                          <button
                            onClick={() => {
                              setCapturedImage(null);
                              startCamera();
                            }}
                            className="w-full bg-slate-200 text-slate-700 p-3 rounded-xl font-bold hover:bg-slate-300"
                          >
                            🔄 Tekrar Çek
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <canvas ref={canvasRef} className="hidden" />
                </div>
              )}

              {/* Step 1: Name */}
              {wizardStep === 1 && (
                <div className="bg-white rounded-3xl p-6 shadow-xl space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold mb-2">Ürün Adı</h2>
                    <p className="text-sm text-slate-500">
                      AI tarafından tanımlanan adı kontrol edin ve düzenleyin.
                    </p>
                  </div>

                  <div>
                    <label className="text-sm font-bold text-slate-700 block mb-2">
                      Ürün Adı *
                    </label>
                    <input
                      type="text"
                      className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-4 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-lg font-medium"
                      value={productData.name}
                      onChange={(e) =>
                        setProductData({ ...productData, name: e.target.value })
                      }
                      placeholder="Ürün adını girin..."
                    />
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={prevStep}
                      className="flex-1 bg-slate-200 text-slate-700 p-4 rounded-xl font-bold hover:bg-slate-300 flex items-center justify-center gap-2"
                    >
                      <ArrowLeft className="w-5 h-5" />
                      Geri
                    </button>
                    <button
                      onClick={nextStep}
                      disabled={!productData.name}
                      className="flex-1 bg-indigo-600 text-white p-4 rounded-xl font-bold hover:bg-indigo-700 disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      İleri
                      <ArrowRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Step 2: Brand */}
              {wizardStep === 2 && (
                <div className="bg-white rounded-3xl p-6 shadow-xl space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold mb-2">Marka</h2>
                    <p className="text-sm text-slate-500">
                      Ürünün markasını girin veya listeden seçin.
                    </p>
                  </div>

                  <AutocompleteInput
                    value={productData.brand}
                    onChange={(value) =>
                      setProductData({
                        ...productData,
                        brand: value,
                      })
                    }
                    suggestions={brands.length > 0 ? brands : MARKALAR}
                    placeholder="Marka adını yazın... (min 3 harf)"
                    label="Marka"
                    minChars={3}
                  />

                  <div className="flex gap-3">
                    <button
                      onClick={prevStep}
                      className="flex-1 bg-slate-200 text-slate-700 p-4 rounded-xl font-bold hover:bg-slate-300 flex items-center justify-center gap-2"
                    >
                      <ArrowLeft className="w-5 h-5" />
                      Geri
                    </button>
                    <button
                      onClick={nextStep}
                      className="flex-1 bg-indigo-600 text-white p-4 rounded-xl font-bold hover:bg-indigo-700 flex items-center justify-center gap-2"
                    >
                      İleri
                      <ArrowRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Step 3: Category */}
              {wizardStep === 3 && (
                <div className="bg-white rounded-3xl p-6 shadow-xl space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold mb-2">Kategori</h2>
                    <p className="text-sm text-slate-500">
                      Ürünün kategorisini girin veya listeden seçin.
                    </p>
                  </div>

                  <AutocompleteInput
                    value={productData.category}
                    onChange={(value) =>
                      setProductData({
                        ...productData,
                        category: value,
                      })
                    }
                    suggestions={
                      categories.length > 0 ? categories : KATEGORILER
                    }
                    placeholder="Kategori yazın... (min 3 harf)"
                    label="Kategori"
                    minChars={3}
                  />

                  <div className="flex gap-3">
                    <button
                      onClick={prevStep}
                      className="flex-1 bg-slate-200 text-slate-700 p-4 rounded-xl font-bold hover:bg-slate-300 flex items-center justify-center gap-2"
                    >
                      <ArrowLeft className="w-5 h-5" />
                      Geri
                    </button>
                    <button
                      onClick={nextStep}
                      className="flex-1 bg-indigo-600 text-white p-4 rounded-xl font-bold hover:bg-indigo-700 flex items-center justify-center gap-2"
                    >
                      İleri
                      <ArrowRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Step 4: Barcode */}
              {wizardStep === 4 && (
                <div className="bg-white rounded-3xl p-6 shadow-xl space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold mb-2">Barkod</h2>
                    <p className="text-sm text-slate-500">
                      Barkodu kamera ile tarayın veya manuel girin.
                    </p>
                  </div>

                  <div>
                    <label className="text-sm font-bold text-slate-700 block mb-2">
                      Barkod
                    </label>
                    <input
                      type="text"
                      className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-4 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none text-lg font-medium"
                      value={productData.barcode}
                      onChange={(e) =>
                        setProductData({
                          ...productData,
                          barcode: e.target.value,
                        })
                      }
                      placeholder="Barkod numarası (boş bırakılabilir)"
                    />
                    <p className="text-xs text-slate-400 mt-2">
                      💡 Boş bırakılırsa otomatik üretilir
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      setShowBarcodeScanner(true);
                      setCameraReady(false);
                      // startCamera() kaldırıldı, Html5Qrcode kendi kamerasını açacak
                    }}
                    className="w-full bg-purple-100 text-purple-700 p-4 rounded-xl font-bold hover:bg-purple-200 flex items-center justify-center gap-2"
                  >
                    <Camera className="w-5 h-5" />
                    📷 Kamera ile Tara
                  </button>

                  {statusMsg && (
                    <div className="text-center text-sm text-slate-600">
                      {statusMsg}
                    </div>
                  )}

                  <div className="flex gap-3">
                    <button
                      onClick={prevStep}
                      className="flex-1 bg-slate-200 text-slate-700 p-4 rounded-xl font-bold hover:bg-slate-300 flex items-center justify-center gap-2"
                    >
                      <ArrowLeft className="w-5 h-5" />
                      Geri
                    </button>
                    <button
                      onClick={nextStep}
                      className="flex-1 bg-indigo-600 text-white p-4 rounded-xl font-bold hover:bg-indigo-700 flex items-center justify-center gap-2"
                    >
                      İleri
                      <ArrowRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Step 5: Summary */}
              {wizardStep === 5 && (
                <div className="bg-white rounded-3xl p-6 shadow-xl space-y-6">
                  <div>
                    <h2 className="text-2xl font-bold mb-2">Özet</h2>
                    <p className="text-sm text-slate-500">
                      Bilgileri kontrol edin ve kaydedin.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="bg-slate-50 p-4 rounded-xl">
                      <div className="text-xs text-slate-500 mb-1">
                        Ürün Adı
                      </div>
                      <div className="font-bold text-lg">
                        {productData.name}
                      </div>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-xl">
                      <div className="text-xs text-slate-500 mb-1">Marka</div>
                      <div className="font-bold">
                        {productData.brand || "-"}
                      </div>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-xl">
                      <div className="text-xs text-slate-500 mb-1">
                        Kategori
                      </div>
                      <div className="font-bold">
                        {productData.category || "-"}
                      </div>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-xl">
                      <div className="text-xs text-slate-500 mb-1">Barkod</div>
                      <div className="font-bold">
                        {productData.barcode || "Otomatik üretilecek"}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-slate-50 p-4 rounded-xl">
                        <div className="text-xs text-slate-500 mb-1">
                          Miktar
                        </div>
                        <div className="font-bold">{productData.quantity}</div>
                      </div>
                      <div className="bg-slate-50 p-4 rounded-xl">
                        <div className="text-xs text-slate-500 mb-1">Birim</div>
                        <div className="font-bold">{productData.unit}</div>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={prevStep}
                      className="flex-1 bg-slate-200 text-slate-700 p-4 rounded-xl font-bold hover:bg-slate-300 flex items-center justify-center gap-2"
                    >
                      <ArrowLeft className="w-5 h-5" />
                      Geri
                    </button>
                    <button
                      onClick={saveProduct}
                      disabled={loading}
                      className="flex-1 bg-green-600 text-white p-4 rounded-xl font-bold hover:bg-green-700 disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {loading ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        <Save className="w-5 h-5" />
                      )}
                      Kaydet
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* My Products View */}
          {currentView === "myproducts" && (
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
                      className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-3 pl-10 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                    />
                  </div>

                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                  >
                    <option value="">Tüm Kategoriler</option>
                    {[
                      ...new Set(
                        myProducts.map((p) => p.category).filter(Boolean)
                      ),
                    ].map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <p className="text-sm text-slate-500">
                  {(() => {
                    const filtered = myProducts.filter((item) => {
                      const matchesSearch =
                        searchQuery === "" ||
                        item.name
                          .toLowerCase()
                          .includes(searchQuery.toLowerCase()) ||
                        (item.barcode && item.barcode.includes(searchQuery)) ||
                        (item.generated_barcode &&
                          item.generated_barcode.includes(searchQuery));
                      const matchesCategory =
                        filterCategory === "" ||
                        item.category === filterCategory;
                      return matchesSearch && matchesCategory;
                    });
                    return `${filtered.length} ürün gösteriliyor (Toplam: ${myProducts.length})`;
                  })()}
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
                  {myProducts
                    .filter((item) => {
                      const matchesSearch =
                        searchQuery === "" ||
                        item.name
                          .toLowerCase()
                          .includes(searchQuery.toLowerCase()) ||
                        (item.barcode && item.barcode.includes(searchQuery)) ||
                        (item.generated_barcode &&
                          item.generated_barcode.includes(searchQuery));
                      const matchesCategory =
                        filterCategory === "" ||
                        item.category === filterCategory;
                      return matchesSearch && matchesCategory;
                    })
                    .map((item) => (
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
                          </div>
                          <div className="bg-slate-50 p-2 rounded-lg">
                            <div className="text-slate-500 mb-1">Barkod</div>
                            <div className="font-medium text-slate-700 font-mono text-[10px]">
                              {item.barcode || item.generated_barcode}
                              {item.generated_barcode && (
                                <span className="ml-1 text-purple-600">
                                  (Auto)
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between">
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span>
                              📅{" "}
                              {new Date(item.createdAt).toLocaleDateString(
                                "tr-TR"
                              )}
                            </span>
                            <span>
                              🕐{" "}
                              {new Date(item.createdAt).toLocaleTimeString(
                                "tr-TR",
                                {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                }
                              )}
                            </span>
                          </div>

                          <div className="flex gap-2">
                            <button
                              onClick={() => {
                                setEditingProduct({ ...item });
                                setShowEditModal(true);
                              }}
                              className="px-3 py-1.5 bg-green-100 text-green-700 rounded-lg text-xs font-bold hover:bg-green-200 transition flex items-center gap-1"
                            >
                              ✏️ Düzenle
                            </button>
                            <button
                              onClick={() => deleteProduct(item.id)}
                              className="px-3 py-1.5 bg-red-100 text-red-700 rounded-lg text-xs font-bold hover:bg-red-200 transition flex items-center gap-1"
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
          )}
        </main>

        {/* Edit Product Modal */}
        {showEditModal && editingProduct && (
          <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl p-6 w-full max-w-md shadow-2xl">
              <h2 className="text-2xl font-bold mb-6">Ürünü Düzenle</h2>

              <div className="space-y-4">
                <div>
                  <label className="text-sm font-bold text-slate-700 block mb-2">
                    Ürün Adı
                  </label>
                  <input
                    type="text"
                    value={editingProduct.name}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        name: e.target.value,
                      })
                    }
                    className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="text-sm font-bold text-slate-700 block mb-2">
                    Marka
                  </label>
                  <input
                    type="text"
                    value={editingProduct.brand || ""}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        brand: e.target.value,
                      })
                    }
                    className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="text-sm font-bold text-slate-700 block mb-2">
                    Kategori
                  </label>
                  <input
                    type="text"
                    value={editingProduct.category || ""}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        category: e.target.value,
                      })
                    }
                    className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-bold text-slate-700 block mb-2">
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
                      className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-bold text-slate-700 block mb-2">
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
                      className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                    >
                      <option value="Adet">Adet</option>
                      <option value="Kg">Kg</option>
                      <option value="Litre">Litre</option>
                      <option value="Metre">Metre</option>
                      <option value="Paket">Paket</option>
                      <option value="Kutu">Kutu</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-bold text-slate-700 block mb-2">
                    Barkod
                  </label>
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
                    className="w-full bg-slate-50 border-2 border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none font-mono"
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => {
                    setShowEditModal(false);
                    setEditingProduct(null);
                  }}
                  className="flex-1 bg-slate-200 text-slate-700 p-3 rounded-xl font-bold hover:bg-slate-300"
                >
                  İptal
                </button>
                <button
                  onClick={updateProduct}
                  disabled={loading}
                  className="flex-1 bg-indigo-600 text-white p-3 rounded-xl font-bold hover:bg-indigo-700 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    "💾 Kaydet"
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Barcode Scanner Modal */}
        {showBarcodeScanner && (
          <div className="fixed inset-0 bg-black z-[200] flex flex-col">
            <div className="p-4 flex justify-between items-center text-white bg-black/50">
              <button
                onClick={() => {
                  setShowBarcodeScanner(false);
                  stopContinuousScanning();
                }}
                className="p-2 bg-white/20 rounded-lg hover:bg-white/30 transition"
              >
                <X className="w-6 h-6" />
              </button>
              <div className="flex flex-col items-center">
                <span className="font-bold text-lg leading-tight">
                  Barkod Tara
                </span>
                <span className="text-[10px] uppercase opacity-70 tracking-widest font-bold">
                  Yüksek Performans Modu
                </span>
              </div>
              <div className="w-10"></div>
            </div>

            <div className="flex-1 relative bg-black flex items-center justify-center overflow-hidden">
              {/* ANA TARAYICI DIV'I */}
              <div
                id="barcode-reader"
                className="w-full h-full min-h-[300px]"
              ></div>

              {/* Görsel Katmanlar (Kütüphane kendi canvas'ını buraya render edecek) */}
              {!cameraReady && (
                <div className="absolute inset-0 bg-black flex items-center justify-center z-10">
                  <div className="text-center text-white">
                    <Loader2 className="w-12 h-12 animate-spin mx-auto mb-3" />
                    <p className="text-lg font-bold">
                      Tarayıcı Hazırlanıyor...
                    </p>
                  </div>
                </div>
              )}

              {/* Lazer Çizgisi */}
              {isScanning && cameraReady && (
                <div className="absolute top-1/2 left-0 right-0 h-[2px] bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.8)] animate-scan-line z-20 pointer-events-none"></div>
              )}
            </div>

            <div className="p-6 bg-slate-900 flex flex-col items-center gap-2">
              <p className="text-white/60 text-xs text-center">
                Barkodu merkeze getirin. Sistem otomatik olarak algılayacaktır.
              </p>
            </div>
            {/* Fallback için gizli elementler */}
            <div id="barcode-reader-hidden" className="hidden"></div>
            <canvas ref={canvasRef} className="hidden" />
          </div>
        )}
      </div>
    );
  }

  // ==================== ADMIN INTERFACE ====================
  if (user.role === "ADMIN") {
    return (
      <div className="min-h-screen bg-slate-50">
        {/* Header */}
        <header className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-4 shadow-lg">
          <div className="max-w-6xl mx-auto flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold">EazyData Admin</h1>
              <p className="text-xs text-indigo-100">{user.fullName}</p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={exportExcel}
                className="px-4 py-2 bg-green-600 rounded-lg hover:bg-green-700 transition text-sm font-bold flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                Excel
              </button>
              <button
                onClick={exportSQL}
                className="px-4 py-2 bg-blue-600 rounded-lg hover:bg-blue-700 transition text-sm font-bold flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                SQL
              </button>
              <button
                onClick={handleLogout}
                className="p-2 bg-white/20 rounded-lg hover:bg-white/30 transition"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto p-6">
          {/* Navigation Tabs */}
          <div className="flex gap-3 mb-6">
            <button
              onClick={() => setAdminView("inventory")}
              className={`flex-1 p-4 rounded-xl font-bold transition ${
                adminView === "inventory"
                  ? "bg-indigo-600 text-white"
                  : "bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              📦 Envanter
            </button>
            <button
              onClick={() => setAdminView("users")}
              className={`flex-1 p-4 rounded-xl font-bold transition ${
                adminView === "users"
                  ? "bg-purple-600 text-white"
                  : "bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              👥 Kullanıcılar
            </button>
            <button
              onClick={() => setAdminView("catalogs")}
              className={`flex-1 p-4 rounded-xl font-bold transition ${
                adminView === "catalogs"
                  ? "bg-green-600 text-white"
                  : "bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              📚 Kataloglar
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white rounded-2xl p-6 shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-slate-500 mb-1">Toplam Ürün</div>
                  <div className="text-3xl font-bold text-indigo-600">
                    {inventory.length}
                  </div>
                </div>
                <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
                  <ShoppingBag className="w-6 h-6 text-indigo-600" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-slate-500 mb-1">Personel</div>
                  <div className="text-3xl font-bold text-purple-600">
                    {users.filter((u) => u.role === "PERSONEL").length}
                  </div>
                </div>
                <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                  <Users className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-lg">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm text-slate-500 mb-1">
                    Bugün Eklenen
                  </div>
                  <div className="text-3xl font-bold text-green-600">
                    {
                      inventory.filter(
                        (item) =>
                          new Date(item.createdAt).toDateString() ===
                          new Date().toDateString()
                      ).length
                    }
                  </div>
                </div>
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle2 className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </div>
          </div>

          {/* Katalog Yönetimi */}
          {adminView === "catalogs" && (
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
          )}

          {/* Products Table */}
          {adminView === "inventory" && (
            <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
              <div className="p-6 border-b border-slate-200">
                <h2 className="text-xl font-bold mb-4">Tüm Ürünler</h2>

                {/* Admin Filtreleme */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="🔍 Ürün adı veya barkod ara..."
                    value={adminSearchQuery}
                    onChange={(e) => setAdminSearchQuery(e.target.value)}
                    className="bg-slate-50 border-2 border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                  />

                  <select
                    value={adminFilterCategory}
                    onChange={(e) => setAdminFilterCategory(e.target.value)}
                    className="bg-slate-50 border-2 border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                  >
                    <option value="">Tüm Kategoriler</option>
                    {[
                      ...new Set(
                        inventory.map((p) => p.category).filter(Boolean)
                      ),
                    ].map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>

                  <select
                    value={adminFilterPersonel}
                    onChange={(e) => setAdminFilterPersonel(e.target.value)}
                    className="bg-slate-50 border-2 border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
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

                <p className="text-sm text-slate-500 mt-3">
                  {(() => {
                    const filtered = inventory.filter((item) => {
                      const matchesSearch =
                        adminSearchQuery === "" ||
                        item.name
                          .toLowerCase()
                          .includes(adminSearchQuery.toLowerCase()) ||
                        (item.barcode &&
                          item.barcode.includes(adminSearchQuery)) ||
                        (item.generated_barcode &&
                          item.generated_barcode.includes(adminSearchQuery));
                      const matchesCategory =
                        adminFilterCategory === "" ||
                        item.category === adminFilterCategory;
                      const matchesPersonel =
                        adminFilterPersonel === "" ||
                        (item.createdByName || item.createdBy) ===
                          adminFilterPersonel;
                      return (
                        matchesSearch && matchesCategory && matchesPersonel
                      );
                    });
                    return `${filtered.length} ürün gösteriliyor (Toplam: ${inventory.length})`;
                  })()}
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-bold text-slate-700 uppercase">
                        Ürün
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-slate-700 uppercase">
                        Marka
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-slate-700 uppercase">
                        Kategori
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-slate-700 uppercase">
                        Barkod
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-slate-700 uppercase">
                        Miktar
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-slate-700 uppercase">
                        Ekleyen
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-slate-700 uppercase">
                        Tarih
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-bold text-slate-700 uppercase">
                        İşlemler
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {inventory
                      .filter((item) => {
                        const matchesSearch =
                          adminSearchQuery === "" ||
                          item.name
                            .toLowerCase()
                            .includes(adminSearchQuery.toLowerCase()) ||
                          (item.barcode &&
                            item.barcode.includes(adminSearchQuery)) ||
                          (item.generated_barcode &&
                            item.generated_barcode.includes(adminSearchQuery));
                        const matchesCategory =
                          adminFilterCategory === "" ||
                          item.category === adminFilterCategory;
                        const matchesPersonel =
                          adminFilterPersonel === "" ||
                          (item.createdByName || item.createdBy) ===
                            adminFilterPersonel;
                        return (
                          matchesSearch && matchesCategory && matchesPersonel
                        );
                      })
                      .map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50">
                          <td className="px-6 py-4">
                            <div className="font-bold text-slate-900">
                              {item.name}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-slate-600">
                            {item.brand || "-"}
                          </td>
                          <td className="px-6 py-4 text-slate-600">
                            {item.category || "-"}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-2">
                              <Barcode className="w-4 h-4 text-slate-400" />
                              <span className="text-sm font-mono">
                                {item.barcode || item.generated_barcode}
                              </span>
                              {item.generated_barcode && (
                                <span className="text-xs bg-purple-100 text-purple-600 px-2 py-1 rounded">
                                  Auto
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="font-bold text-indigo-600">
                              {item.quantity}
                            </span>{" "}
                            <span className="text-xs text-slate-500">
                              {item.unit}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-slate-600">
                            {item.createdByName || item.createdBy}
                          </td>
                          <td className="px-6 py-4 text-sm text-slate-500">
                            {new Date(item.createdAt).toLocaleDateString(
                              "tr-TR"
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex gap-2">
                              <button
                                onClick={() => {
                                  setEditingProduct({ ...item });
                                  setShowEditModal(true);
                                }}
                                className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs font-bold hover:bg-green-200 transition"
                              >
                                ✏️
                              </button>
                              <button
                                onClick={() => deleteProduct(item.id)}
                                className="px-2 py-1 bg-red-100 text-red-700 rounded text-xs font-bold hover:bg-red-200 transition"
                              >
                                🗑️
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>
    );
  }

  return null;
};

export default App;

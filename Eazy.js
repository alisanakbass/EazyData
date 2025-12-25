import React, { useState, useRef, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import {
    getFirestore,
    collection,
    addDoc,
    onSnapshot,
    query,
    orderBy,
    doc
} from 'firebase/firestore';
import {
    getAuth,
    signInAnonymously,
    signInWithCustomToken,
    onAuthStateChanged
} from 'firebase/auth';
import {
    Camera,
    Package,
    Barcode,
    Plus,
    Save,
    Trash2,
    Loader2,
    CheckCircle2,
    ChevronRight,
    History,
    X
} from 'lucide-react';

// --- Firebase Configuration & Initialization ---
const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'inventory-manager-001';

const API_KEY = ""; // Gemini API Key

const App = () => {
    const [user, setUser] = useState(null);
    const [step, setStep] = useState('dashboard'); // dashboard, camera, identify, details, success
    const [loading, setLoading] = useState(false);
    const [capturedImage, setCapturedImage] = useState(null);
    const [inventory, setInventory] = useState([]);
    const [statusMsg, setStatusMsg] = useState('');

    // Product State
    const [productData, setProductData] = useState({
        name: '',
        barcode: '',
        quantity: '',
        unit: 'Adet',
        category: ''
    });

    const videoRef = useRef(null);
    const canvasRef = useRef(null);

    // 1. Auth Logic
    useEffect(() => {
        const initAuth = async () => {
            try {
                if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
                    await signInWithCustomToken(auth, __initial_auth_token);
                } else {
                    await signInAnonymously(auth);
                }
            } catch (error) {
                console.error("Auth error:", error);
            }
        };
        initAuth();
        const unsubscribe = onAuthStateChanged(auth, setUser);
        return () => unsubscribe();
    }, []);

    // 2. Fetch Inventory
    useEffect(() => {
        if (!user) return;
        const inventoryRef = collection(db, 'artifacts', appId, 'public', 'data', 'inventory');
        // Rule 2: No complex ordering in queries without indexes, simple fetch
        const unsubscribe = onSnapshot(inventoryRef, (snapshot) => {
            const items = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setInventory(items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)));
        }, (error) => {
            console.error("Firestore error:", error);
        });
        return () => unsubscribe();
    }, [user]);

    // --- Functions ---

    const startCamera = async () => {
        setStep('camera');
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'environment' },
                audio: false
            });
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
        } catch (err) {
            console.error("Kamera hatası:", err);
            alert("Kameraya erişilemedi. Lütfen izin verin.");
            setStep('dashboard');
        }
    };

    const stopCamera = () => {
        if (videoRef.current && videoRef.current.srcObject) {
            const tracks = videoRef.current.srcObject.getTracks();
            tracks.forEach(track => track.stop());
        }
    };

    const capturePhoto = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (video && canvas) {
            const context = canvas.getContext('2d');
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            context.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imageData = canvas.toDataURL('image/png');
            setCapturedImage(imageData);
            stopCamera();
            identifyProduct(imageData);
        }
    };

    const identifyProduct = async (base64Image) => {
        setStep('identify');
        setLoading(true);
        setStatusMsg('Yapay zeka ürünü tanıyor...');

        const prompt = `Bu fotoğraftaki ürünü tanımla. 
    Yanıtı şu JSON formatında ver: {"name": "ürün adı", "category": "kategori", "unit": "varsayılan birim(Adet, Kg, Litre vb.)", "barcode_guess": "varsa barkod numarası yoksa boş"}. 
    Sadece JSON döndür.`;

        try {
            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${API_KEY}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{
                        parts: [
                            { text: prompt },
                            { inlineData: { mimeType: "image/png", data: base64Image.split(',')[1] } }
                        ]
                    }]
                })
            });

            const result = await response.json();
            const textResponse = result.candidates?.[0]?.content?.parts?.[0]?.text;
            const cleanJson = textResponse.replace(/```json|```/g, '').trim();
            const parsed = JSON.parse(cleanJson);

            setProductData({
                name: parsed.name || '',
                category: parsed.category || '',
                unit: parsed.unit || 'Adet',
                barcode: parsed.barcode_guess || '',
                quantity: '1'
            });
            setStep('details');
        } catch (error) {
            console.error("AI Error:", error);
            setProductData({ ...productData, name: 'Tanımlanamadı' });
            setStep('details');
        } finally {
            setLoading(false);
        }
    };

    const saveToDatabase = async () => {
        if (!user) return;
        setLoading(true);
        try {
            const inventoryRef = collection(db, 'artifacts', appId, 'public', 'data', 'inventory');
            await addDoc(inventoryRef, {
                ...productData,
                image: capturedImage,
                createdAt: Date.now(),
                createdBy: user.uid
            });
            setStep('success');
        } catch (error) {
            console.error("Kaydetme hatası:", error);
            alert("Veri kaydedilirken bir hata oluştu.");
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setProductData({ name: '', barcode: '', quantity: '', unit: 'Adet', category: '' });
        setCapturedImage(null);
        setStep('dashboard');
    };

    // --- UI Components ---

    const Header = () => (
        <header className="bg-indigo-600 text-white p-4 shadow-lg flex items-center justify-between sticky top-0 z-50">
            <div className="flex items-center gap-2">
                <Package className="w-6 h-6" />
                <h1 className="text-xl font-bold tracking-tight">Akıllı Stok</h1>
            </div>
            {user && <span className="text-xs opacity-75">ID: {user.uid.slice(0, 6)}</span>}
        </header>
    );

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-indigo-100">
            <Header />

            <main className="max-w-md mx-auto p-4 pb-24">

                {/* Dashboard View */}
                {step === 'dashboard' && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
                            <div className="relative z-10">
                                <h2 className="text-2xl font-bold mb-2">Hoş Geldiniz</h2>
                                <p className="text-indigo-100 text-sm mb-6">Yeni bir ürünü saniyeler içinde envantere eklemek için kamerayı kullanın.</p>
                                <button
                                    onClick={startCamera}
                                    className="bg-white text-indigo-600 px-6 py-3 rounded-2xl font-bold flex items-center gap-2 shadow-lg active:scale-95 transition-transform"
                                >
                                    <Camera className="w-5 h-5" />
                                    Ürün Kaydı Başlat
                                </button>
                            </div>
                            <div className="absolute top-[-20px] right-[-20px] w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
                        </div>

                        <section>
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="font-bold text-lg flex items-center gap-2">
                                    <History className="w-5 h-5 text-indigo-600" />
                                    Son Kayıtlar
                                </h3>
                                <span className="text-xs text-slate-500">{inventory.length} Ürün</span>
                            </div>

                            <div className="space-y-3">
                                {inventory.length === 0 ? (
                                    <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-3xl text-slate-400">
                                        <Package className="w-12 h-12 mx-auto mb-2 opacity-20" />
                                        <p>Henüz kayıt bulunmuyor.</p>
                                    </div>
                                ) : (
                                    inventory.map(item => (
                                        <div key={item.id} className="bg-white p-3 rounded-2xl shadow-sm border border-slate-100 flex items-center gap-4">
                                            <div className="w-14 h-14 rounded-xl overflow-hidden bg-slate-100 flex-shrink-0">
                                                {item.image ? (
                                                    <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center"><Package className="text-slate-300" /></div>
                                                )}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <h4 className="font-bold truncate">{item.name}</h4>
                                                <p className="text-xs text-slate-500 flex items-center gap-1">
                                                    <Barcode className="w-3 h-3" /> {item.barcode || 'Barkodsuz'}
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <div className="font-bold text-indigo-600">{item.quantity}</div>
                                                <div className="text-[10px] text-slate-400 uppercase">{item.unit}</div>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </section>
                    </div>
                )}

                {/* Camera View */}
                {step === 'camera' && (
                    <div className="fixed inset-0 bg-black z-[100] flex flex-col">
                        <div className="p-4 flex justify-between items-center text-white">
                            <button onClick={() => { stopCamera(); setStep('dashboard'); }}><X /></button>
                            <span className="font-medium">Ürün Fotoğrafı</span>
                            <div className="w-6"></div>
                        </div>
                        <div className="flex-1 relative flex items-center justify-center overflow-hidden">
                            <video
                                ref={videoRef}
                                autoPlay
                                playsInline
                                className="h-full w-full object-cover"
                            />
                            <div className="absolute inset-0 border-[40px] border-black/40 pointer-events-none flex items-center justify-center">
                                <div className="w-64 h-64 border-2 border-white/50 rounded-3xl"></div>
                            </div>
                        </div>
                        <div className="p-8 bg-black flex justify-center">
                            <button
                                onClick={capturePhoto}
                                className="w-20 h-20 bg-white rounded-full p-1 border-4 border-slate-500 active:scale-90 transition-transform"
                            >
                                <div className="w-full h-full bg-white rounded-full border-2 border-black/10"></div>
                            </button>
                        </div>
                        <canvas ref={canvasRef} className="hidden" />
                    </div>
                )}

                {/* AI Identify Loading */}
                {step === 'identify' && (
                    <div className="flex flex-col items-center justify-center py-20 text-center animate-pulse">
                        <div className="relative mb-8">
                            <div className="w-32 h-32 rounded-full border-4 border-indigo-200 border-t-indigo-600 animate-spin"></div>
                            <Camera className="w-12 h-12 text-indigo-600 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                        </div>
                        <h3 className="text-xl font-bold mb-2">{statusMsg}</h3>
                        <p className="text-slate-500 max-w-[200px]">Görüntü analiz ediliyor, lütfen bekleyin...</p>
                    </div>
                )}

                {/* Details Form View */}
                {step === 'details' && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                        <div className="flex items-center gap-4 mb-2">
                            <button onClick={resetForm} className="p-2 bg-slate-100 rounded-full"><X className="w-4 h-4" /></button>
                            <h2 className="text-xl font-bold">Ürün Detayları</h2>
                        </div>

                        <div className="bg-white rounded-3xl p-6 shadow-xl border border-slate-100 space-y-4">
                            <div className="w-full h-48 rounded-2xl overflow-hidden mb-4 bg-slate-100">
                                <img src={capturedImage} className="w-full h-full object-cover" alt="Kayıt" />
                            </div>

                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Ürün Adı</label>
                                <input
                                    type="text"
                                    className="w-full bg-slate-50 border-none rounded-xl p-4 focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
                                    value={productData.name}
                                    onChange={(e) => setProductData({ ...productData, name: e.target.value })}
                                    placeholder="Ürün ismi..."
                                />
                            </div>

                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Barkod</label>
                                <div className="relative">
                                    <input
                                        type="text"
                                        className="w-full bg-slate-50 border-none rounded-xl p-4 pl-12 focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
                                        value={productData.barcode}
                                        onChange={(e) => setProductData({ ...productData, barcode: e.target.value })}
                                        placeholder="Barkod okutun veya girin"
                                    />
                                    <Barcode className="w-5 h-5 text-slate-400 absolute left-4 top-4" />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Miktar</label>
                                    <input
                                        type="number"
                                        className="w-full bg-slate-50 border-none rounded-xl p-4 focus:ring-2 focus:ring-indigo-500 outline-none font-medium text-center"
                                        value={productData.quantity}
                                        onChange={(e) => setProductData({ ...productData, quantity: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="text-xs font-bold text-slate-500 uppercase mb-1 block">Birim</label>
                                    <select
                                        className="w-full bg-slate-50 border-none rounded-xl p-4 focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
                                        value={productData.unit}
                                        onChange={(e) => setProductData({ ...productData, unit: e.target.value })}
                                    >
                                        <option>Adet</option>
                                        <option>Litre</option>
                                        <option>Kg</option>
                                        <option>Metre</option>
                                        <option>Paket</option>
                                        <option>Çuval</option>
                                    </select>
                                </div>
                            </div>

                            <button
                                onClick={saveToDatabase}
                                disabled={loading}
                                className="w-full bg-indigo-600 text-white p-5 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-indigo-200 active:scale-95 transition-all disabled:opacity-50"
                            >
                                {loading ? <Loader2 className="animate-spin" /> : <Save className="w-5 h-5" />}
                                {loading ? 'Kaydediliyor...' : 'Envantere Kaydet'}
                            </button>
                        </div>
                    </div>
                )}

                {/* Success View */}
                {step === 'success' && (
                    <div className="flex flex-col items-center justify-center py-20 text-center animate-in zoom-in duration-500">
                        <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mb-6">
                            <CheckCircle2 className="w-12 h-12 text-green-600" />
                        </div>
                        <h2 className="text-2xl font-bold mb-2">Harika!</h2>
                        <p className="text-slate-500 mb-8">Ürün başarıyla veritabanına kaydedildi.</p>
                        <button
                            onClick={resetForm}
                            className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-bold flex items-center gap-2 active:scale-95 transition-transform"
                        >
                            <Plus className="w-5 h-5" />
                            Yeni Ürün Ekle
                        </button>
                    </div>
                )}

            </main>

            {/* Navigation Bar (Mobile) */}
            <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 p-4 flex justify-around items-center z-40 max-w-md mx-auto rounded-t-3xl shadow-2xl">
                <button
                    onClick={() => setStep('dashboard')}
                    className={`flex flex-col items-center gap-1 ${step === 'dashboard' ? 'text-indigo-600' : 'text-slate-400'}`}
                >
                    <Package className="w-6 h-6" />
                    <span className="text-[10px] font-bold">Stok</span>
                </button>
                <button
                    onClick={startCamera}
                    className="w-14 h-14 bg-indigo-600 text-white rounded-full flex items-center justify-center shadow-lg shadow-indigo-200 -mt-10 active:scale-90 transition-transform border-4 border-white"
                >
                    <Camera className="w-6 h-6" />
                </button>
                <button className="flex flex-col items-center gap-1 text-slate-400">
                    <History className="w-6 h-6" />
                    <span className="text-[10px] font-bold">Rapor</span>
                </button>
            </nav>
        </div>
    );
};

export default App;
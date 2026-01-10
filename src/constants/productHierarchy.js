export const PRODUCT_HIERARCHY = {
    // 1. EL ALETLERİ
    "El Aletleri": {
        "Sıkma ve Tutma": {
            "Pense": { features: ["Boyut (mm/inç)", "Tip (Kombine/Papağan/Kargaburun)", "Sap Malzemesi", "Marka"] },
            "Kerpeten": { features: ["Boyut (mm)", "Ağız Yapısı", "Sap Tipi"] },
            "Kurbağacık/Anahtar": { features: ["Ağız Açıklığı (mm)", "Boyut", "Malzeme (Cr-V)"] },
            "Mengene": { features: ["Çene Genişliği", "Döner Taban", "Malzeme", "Ağırlık"] },
            "İşkence": { features: ["Boyut (cm)", "Tip (F Tipi/C Tipi)", "Sıkma Kapasitesi"] }
        },
        "Vidalama": {
            "Tornavida": { features: ["Uç Tipi (Düz/Yıldız/Torx)", "Boyut (mm)", "Mıknatıslı", "Sap Tipi", "VDE (Yalıtımlı)"] },
            "Kontrol Kalemi": { features: ["Voltaj Aralığı", "Boyut", "Tip (Dijital/Analog)"] },
            "Alyan Anahtar": { features: ["Boyut (mm)", "Tip (L/T/Katlanır)", "Uç Tipi (Düz/Yuvarlak)"] },
            "Lokma Takımı": { features: ["Parça Sayısı", "Sürücü Boyutu (1/4, 1/2)", "Malzeme"] }
        },
        "Vurma ve Kırma": {
            "Çekiç": { features: ["Ağırlık (gr)", "Sap Malzemesi (Ahşap/Fiber)", "Kafa Tipi (Keser/Tesviye)"] },
            "Keser": { features: ["Ağırlık", "Sap Malzemesi", "Ağız Genişliği"] },
            "Balyoz": { features: ["Ağırlık (kg)", "Sap Uzunluğu", "Kafa Malzemesi"] },
            "Murç/Keski": { features: ["Uzunluk", "Uç Genişliği", "Koruma"] }
        },
        "Kesme ve Testere": {
            "Falçata/Maket Bıçağı": { features: ["Bıçak Genişliği (18mm/25mm)", "Gövde Malzemesi", "Kilit Tipi"] },
            "El Testeresi": { features: ["Diş Yapısı", "Boy (cm)", "Kullanım (Ahşap/Demir/Gazbeton)"] },
            "Makas": { features: ["Tip (Sac/Kablo/Genel)", "Boyut", "Kesme Kapasitesi"] },
            "Yan Keski": { features: ["Boyut", "Tip (Normal/Kuvvetli)"] }
        },
        "Ölçü Aletleri": {
            "Şerit Metre": { features: ["Uzunluk (m)", "Genişlik (mm)", "Manyetik Uç", "Kilit Tipi"] },
            "Su Terazisi": { features: ["Uzunluk (cm)", "Göz Sayısı", "Mıknatıslı", "Gövde Malzemesi"] },
            "Kumpas": { features: ["Ölçüm Aralığı", "Tip (Dijital/Mekanik)", "Hassasiyet"] },
            "Gönye": { features: ["Boyut (cm)", "Malzeme"] }
        },
        "Sıva ve Yapı": {
            "Mala": { features: ["Tip (Sıva/Seramik/Alçı)", "Boyut", "Sap Tipi"] },
            "Ispatula": { features: ["Genişlik (cm)", "Esneklik", "Sap Malzemesi"] },
            "Sünger/Perdah": { features: ["Tip", "Boyut"] }
        }
    },

    // 2. ELEKTRİKLİ ALETLER
    "Elektrikli Aletler": {
        "Delme ve Kırma": {
            "Matkap": { features: ["Güç (Watt/Volt)", "Tip (Darbeli/Darbesiz/Şarjlı)", "Mandren Çapı", "Devir Hızı"] },
            "Kırıcı Delici (Hilti)": { features: ["Güç (Joule)", "Uç Tipi (SDS Plus/Max)", "Watt", "Ağırlık"] },
            "Vidalama": { features: ["Voltaj (V)", "Tork (Nm)", "Akü Tipi", "Hız Kademesi"] },
            "Sütunlu Matkap": { features: ["Güç", "Mandren Kapasitesi", "Tabla Boyutu"] }
        },
        "Kesme ve Taşlama": {
            "Avuç Taşlama (Spiral)": { features: ["Disk Çapı (115/125/180/230mm)", "Güç (Watt)", "Devir Ayarlı"] },
            "Dekupaj": { features: ["Güç (Watt)", "Kesme Derinliği", "Lazer Hizalama", "Devir Ayarlı"] },
            "Daire Testere": { features: ["Testere Çapı", "Güç (Watt)", "Kesme Derinliği"] },
            "Tilki Kuyruğu": { features: ["Güç", "Strok Uzunluğu"] },
            "Profil Kesme": { features: ["Disk Çapı", "Güç"] }
        },
        "Zımpara ve Polisaj": {
            "Zımpara Makinesi": { features: ["Taban Tipi (Eksantrik/Titreşim/Tank)", "Güç (Watt)", "Disk Çapı"] },
            "Polisaj": { features: ["Güç", "Disk Çapı", "Devir Ayarı"] }
        },
        "Kaynak ve Lehim": {
            "Kaynak Makinesi": { features: ["Amper", "Tip (İnverter/Gazaltı)", "Elektrod Çapı"] },
            "Lehim Havya": { features: ["Güç (Watt)", "Tip (Kalem/Tabanca)"] },
            "Sıcak Hava Tabancası": { features: ["Sıcaklık Kademesi", "Güç"] }
        },
        "Bahçe Makineleri": {
            "Çim Biçme": { features: ["Güç (Benzinli/Elektrikli)", "Kesme Genişliği", "Sepet Hacmi"] },
            "Tırpan": { features: ["Güç", "Tip (Sırt/Yan)"] },
            "Ağaç Kesme": { features: ["Pala Uzunluğu", "Güç"] }
        }
    },

    // 3. HIRDAVAT VE AKSESUARLAR (SARF)
    "Hırdavat Aksesuarları": {
        "Kesici Delici Uçlar": {
            "Matkap Ucu": { features: ["Kullanım (Metal/Ahşap/Beton)", "Çap (mm)", "Boy (mm)", "Uç (SDS/Silindirik)"] },
            "Kesici Disk": { features: ["Çap (115/180/230mm)", "Tip (Metal/İnox/Mermer)", "Kalınlık"] },
            "Zımpara Diski": { features: ["Kum (P60-P2000)", "Çap", "Tip (Cırtlı/Flap)"] },
            "Dekupaj Ucu": { features: ["Kullanım (Ahşap/Metal)", "Diş Yapısı"] }
        },
        "Kapı ve Mobilya": {
            "Kilit": { features: ["Tip (Silindir/Asma/Oda)", "Boyut", "Marka"] },
            "Menteşe": { features: ["Tip (Yaprak/Tas)", "Boyut", "Malzeme"] },
            "Kapı Kolu": { features: ["Tip (Oda/WC/Dış)", "Malzeme", "Renk"] },
            "Ray ve Teker": { features: ["Yük Kapasitesi", "Tip", "Boyut"] }
        }
    },

    // 4. BOYA VE KİMYASALLAR
    "Boya ve Kimyasallar": {
        "İç Cephe Boyaları": {
            "Su Bazlı/Plastik": { features: ["Marka", "Hacim (2.5/7.5/15 LT)", "Renk", "Bitiş (Mat/İpek)", "Silinebilir"] },
            "Tavan Boyası": { features: ["Marka", "Hacim (10/17.5/20 KG)", "Tip (Plastik/Süper)"] },
            "Panel Kapı Boyası": { features: ["Renk", "Hacim (0.75/2.5 LT)"] }
        },
        "Dış Cephe Boyaları": {
            "Silikonlu/Akrilik": { features: ["Marka", "Hacim (15 LT)", "Renk", "Doku (Düz/Grenli)"] },
            "Astar": { features: ["Tip (Geçiş/Dönüşüm/İzole)", "Hacim"] }
        },
        "Özel ve Teknik Boyalar": {
            "Sprey Boya": { features: ["Renk (RAL Kodu)", "Tip (Akrilik/Selülozik/Isıya Day.)", "Hacim (400ml)"] },
            "Ahşap Koruyucu/Vernik": { features: ["Renk (Ceviz/Meşe vb.)", "Tip (Su/Sentetik)", "Hacim", "Bitiş (Parlak/Mat)"] },
            "Metal Boyası (Antipas)": { features: ["Renk", "Hacim", "Özellik (Pas Üstü/Normal)"] },
            "Yol Çizgi Boyası": { features: ["Renk", "Hacim"] }
        },
        "Yapıştırıcı ve Dolgu": {
            "Silikon": { features: ["Renk (Şeffaf/Beyaz/Siyah)", "Kullanım (Banyo/Akvaryum/Dış/Ayna)", "Hacim (280/310ml)"] },
            "Mastik": { features: ["Tip (Akrilik/Poliüretan)", "Renk", "Hacim"] },
            "Köpük": { features: ["Tip (Montaj/Yapıştırma/Yangın)", "Tabancalı/Pipetli", "Hacim (600/750ml)"] },
            "Hızlı Yapıştırıcı": { features: ["Tip (Mermer/Ahşap/Genel)", "Gramaj (200/400ml)", "Aktivatorlü"] },
            "Bantlar": { features: ["Tip (Kağıt/Koli/Tamir/Çift Taraflı/Elektrik)", "Genişlik (mm)", "Uzunluk (m)", "Renk"] }
        },
        "Uygulama Malzemeleri": {
            "Fırça": { features: ["Numara (1-4)", "Kıl Tipi (Doğal/Sentetik)", "Tip (Kestirme/Yağlı Boya/Radyatör)"] },
            "Rulo": { features: ["Boyut (10/20/25cm)", "Tip (Saten/Plastik/Dış Cephe/Epoksi)", "Saplı/Yedek"] },
            "Koruma": { features: ["Hışır Örtü (m2)", "Karton (Rulo)", "Maskeleme Bandı"] }
        }
    },

    // 5. BAĞLANTI ELEMANLARI
    "Bağlantı Elemanları": {
        "Vidalar": {
            "Sunta Vidası": { features: ["Çap (3.5/4/5/6mm)", "Boy (18-100mm)", "Renk (Sarı/Beyaz)", "Baş (PZ/Torx)"] },
            "Akıllı Vida (Matkap Uçlu)": { features: ["Çap (3.9/4.2/4.8mm)", "Boy", "Baş (Mercimek/Havşa/Lokma/Pul Başlı)"] },
            "Sac Vidası": { features: ["Çap", "Boy", "Uç Tipi (Sivri)"] },
            "Trifon Vida": { features: ["Çap (M6/M8...)", "Boy", "Anahtar Ağzı"] },
            "Alçıpan Vidası": { features: ["Tip (Sivri/Matkap)", "Boy (25/35mm)"] }
        },
        "Civata ve Somun": {
            "Civata": { features: ["Metrik (M6-M20)", "Boy (mm)", "Kafa (Altı Köşe/İmbus)", "Kalite (6.8/8.8/10.9)"] },
            "Somun": { features: ["Metrik", "Tip (Fiberli/Normal/Kelebek/Kör/Flanşlı)"] },
            "Pul (Rondela)": { features: ["Ölçü (M6-M20)", "Tip (Düz/Yaylı/Şase)"] },
            "Gijon (Saplama)": { features: ["Metrik", "Boy (1mt/2mt)"] }
        },
        "Dübeller": {
            "Plastik Dübel": { features: ["Çap (6/7/8/10/12mm)", "Tip (Normal/Roket/Tuğla/Alçıpan)"] },
            "Çelik Dübel": { features: ["Tip (Gömlekli/Çakmalı/S Tipi)", "Çap (M8-M12)", "Boy"] },
            "Kimyasal Dübel": { features: ["Hacim (345/410ml)", "Marka", "Tip (Epoksi/Polyester)"] }
        },
        "Çiviler": {
            "İnşaat Çivisi": { features: ["Boy (6/8/10cm)", "kg/paket"] },
            "Beton Çivisi": { features: ["Boy (mm)", "Çap"] },
            "Tel Çivi": { features: ["Boy", "Başsız/Başlı"] }
        }
    },

    // 6. SU TESİSATI
    "Tesisat": {
        "Temiz Su (PPRC)": {
            "PPRC Boru": { features: ["Çap (20/25/32/40mm)", "Tip (Düz/Folhlu/Cam Elyaf)", "Boy (4mt)"] },
            "PPRC Ek Parçalar": { features: ["Tip (Dirsek/Te/Manşon/Redüksiyon)", "Çap", "Dişli/Dişsiz"] }
        },
        "Atık Su (PVC)": {
            "Pimaş Boru": { features: ["Çap (50/70/100/125/150mm)", "Boy (15-600cm)", "Tip (B/BD)"] },
            "Pimaş Ek Parçalar": { features: ["Tip (Dirsek 45/90, Çatal, Manşon)", "Çap"] }
        },
        "Armatür ve Vana": {
            "Musluk/Batarya": { features: ["Tip (Lavabo/Eviye/Banyo/Duş)", "Gövde (Pirinç/Zamak)", "Kartuş (35/40mm)"] },
            "Vana": { features: ["Çap (1/2, 3/4, 1)", "Tip (Küresel/Şiber/Kelebek)", "Basınç (PN10/PN16)"] },
            "Taharet Musluğu": { features: ["Tip (Kapaklı/Yıldız/Top)", "Giriş (1/2, 3/8)"] }
        },
        "Yedek Parça": {
            "Flexi Hortum": { features: ["Uzunluk (30-100cm)", "Bağlantı (3/8-1/2)", "Malzeme (Örgülü)"] },
            "Sifon": { features: ["Tip (Körüklü/Taslı)", "Giriş Çapı"] },
            "Duş Seti": { features: ["Tip (Sürgülü/Mafsalı)", "Hortum Boyu"] }
        }
    },

    // 7. ELEKTRİK
    "Elektrik": {
        "Kablo": {
            "NYM (Antigron)": { features: ["Kesit (2x1.5/3x2.5/4x4...)", "Marka", "Metraj"] },
            "TTR (Kordon)": { features: ["Kesit", "Damar Sayısı"] },
            "Zayıf Akım": { features: ["Tip (RG6-U6 Uydu/CAT6 İnternet/DT8 Diyafon)"] }
        },
        "Anahtar-Priz": {
            "Priz": { features: ["Tip (Topraklı/UPS/Kapaklı/USB'li)", "Renk", "Marka", "Seri"] },
            "Anahtar": { features: ["Tip (Tekli/Komütatör/Vavien/Light)", "Işıklı/Işıksız"] },
            "Grup Priz": { features: ["Göz (2-6)", "Kablo (Yok/1.5m/3m/5m)", "Anahtarlı/Anahtarsız"] }
        },
        "Aydınlatma": {
            "Ampul": { features: ["Duy (E27/E14/GU10)", "Güç (9W/12W...)", "Işık (Beyaz/Günışığı/Sarı)"] },
            "LED Panel": { features: ["Tip (Sıva Altı/Üstü)", "Güç (3W-24W)", "Şekil (Yuvarlak/Kare)"] },
            "Şerit LED": { features: ["Çip (3 çip/Tek çip)", "Renk", "Voltaj (12V/220V)"] }
        },
        "Şalt Malzeme": {
            "Sigorta": { features: ["Amper (6A-63A)", "Tip (B/C)", "Kutup (1/3/4)", "Marka"] },
            "Kaçak Akım": { features: ["Amper (25/40/63)", "Hassasiyet (30mA/300mA)"] }
        }
    },

    // 8. YAPI VE İNŞAAT
    "Yapı ve İnşaat": {
        "Toz Grubu": {
            features: ["Ürün (Saten Alçı/Sıva Alçısı/Derz/Seramik Yapıştırıcı)", "Ağırlık (kg)", "Marka"]
        },
        "İzolasyon": {
            features: ["XPS/Strafor (Kalınlık-Dansite)", "Taşyünü (Kalınlık-Yoğunluk)", "Membran"]
        },
        "Tamir Harcı": {
            features: ["Tip (İnce/Kalın)", "Ağırlık"]
        }
    },

    // 9. DİĞER
    "Diğer": {
        "Genel": {
            "Diğer Ürün": { features: ["Ürün Tanımı", "Açıklama", "Marka/Model"] }
        }
    }
};

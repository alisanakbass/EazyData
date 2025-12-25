// Popüler Nalbur Markaları
export const MARKALAR = [
    // Türk Markaları
    "Kale Kilit",
    "Kilitsan",
    "Gedik Kaynak",
    "Öztiryakiler",
    "Viko",
    "Schneider Electric",
    "Legrand",
    "Fora",
    "Çelik Halat",
    "Kardemir",

    // Uluslararası Markalar - El Aletleri
    "Bosch",
    "Makita",
    "DeWalt",
    "Stanley",
    "Black & Decker",
    "Hilti",
    "Milwaukee",
    "Metabo",
    "Ryobi",
    "Einhell",

    // Boya & Yapı Malzemeleri
    "Marshall",
    "Filli Boya",
    "Dyo",
    "Jotun",
    "Polisan",
    "Betek",
    "Horasan",

    // Hırdavat & Bağlantı
    "Fischer",
    "Hilti",
    "Würth",
    "Gedore",
    "Knipex",
    "Wera",
    "Wiha",

    // Elektrik & Aydınlatma
    "Philips",
    "Osram",
    "Siemens",
    "ABB",
    "Eaton",

    // Tesisat
    "Grohe",
    "Vitra",
    "Eca",
    "Artema",
    "Pimsa",

    // Diğer
    "3M",
    "Henkel",
    "Soudal",
    "Bostik",
    "Unipak",
].sort();

// Ürün Kategorileri
export const KATEGORILER = [
    // El Aletleri
    "El Aletleri",
    "Çekiç ve Tokmaklar",
    "Tornavidalar",
    "Penseler",
    "Testereler",
    "Anahtarlar",
    "Matkap ve Delme",
    "Ölçü Aletleri",

    // Elektrikli Aletler
    "Elektrikli El Aletleri",
    "Matkap",
    "Vidalama",
    "Kesme ve Taşlama",
    "Zımparalama",

    // İnşaat Malzemeleri
    "İnşaat Malzemeleri",
    "Çimento ve Harç",
    "Tuğla ve Blok",
    "Alçı ve Sıva",
    "İzolasyon",

    // Boya ve Kimyasallar
    "Boya",
    "İç Cephe Boyası",
    "Dış Cephe Boyası",
    "Vernik ve Cila",
    "Macun ve Dolgu",
    "Boya Malzemeleri",

    // Hırdavat
    "Hırdavat",
    "Vida ve Civata",
    "Somun ve Pul",
    "Dübel ve Ankraj",
    "Menteşe ve Bağlantı",
    "Kilit ve Mandal",

    // Elektrik
    "Elektrik Malzemeleri",
    "Kablo ve Tel",
    "Priz ve Anahtar",
    "Aydınlatma",
    "Sigorta ve Koruma",
    "Elektrik Panosu",

    // Tesisat
    "Tesisat Malzemeleri",
    "Borular",
    "Musluk ve Armatür",
    "Vana ve Bağlantı",
    "Sıhhi Tesisat",

    // Bahçe
    "Bahçe Aletleri",
    "Sulama Sistemleri",
    "Bahçe El Aletleri",

    // İş Güvenliği
    "İş Güvenliği",
    "Koruyucu Ekipman",
    "İş Eldivenleri",
    "Baret ve Maskeler",
    "İş Ayakkabıları",

    // Diğer
    "Yapıştırıcılar",
    "Bantlar",
    "Temizlik Malzemeleri",
    "Yağlar ve Kimyasallar",
].sort();

// Arama fonksiyonu - 3 harften sonra filtrele
export const searchItems = (query, items) => {
    if (!query || query.length < 3) return [];

    const lowerQuery = query.toLowerCase().trim();

    return items
        .filter(item => item.toLowerCase().includes(lowerQuery))
        .slice(0, 10); // Maksimum 10 öneri
};

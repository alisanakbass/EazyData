// Nalbur için önceden tanımlı veriler

export const CATEGORIES = [
    "El Aletleri",
    "Elektrikli El Aletleri",
    "Boya & Yalıtım",
    "Elektrik Malzemeleri",
    "Hırdavat & Bağlantı",
    "Tesisat Malzemeleri",
    "İnşaat Malzemeleri",
    "Bahçe & Tarım",
    "Güvenlik & İş Güvenliği",
    "Diğer"
];

export const BRANDS = {
    "El Aletleri": ["Stanley", "Gedore", "Tolsen", "Viko", "Crescent", "Bahco"],
    "Elektrikli El Aletleri": ["Bosch", "Makita", "DeWalt", "Hilti", "Black+Decker", "Einhell", "AEG"],
    "Boya & Yalıtım": ["Filli Boya", "Marshall", "Dyo", "Polisan", "Jotun", "Betek", "Sanayi"],
    "Elektrik Malzemeleri": ["Schneider", "Legrand", "Viko", "ABB", "Siemens", "Eaton"],
    "Hırdavat & Bağlantı": ["Fischer", "Hilti", "Würth", "Ramset", "Friulsider", "Dörken"],
    "Tesisat Malzemeleri": ["Pilsa", "Valveco", "Valf", "Baymak", "Vitra", "Eca"],
    "İnşaat Malzemeleri": ["Nuh Çimento", "Oyak", "Knauf", "Ytong", "Briket"],
    "Diğer": ["Genel"]
};

export const UNITS = [
    "Adet",
    "Kg",
    "Gram",
    "Litre",
    "Metre",
    "Metrekare (m²)",
    "Paket",
    "Kutu",
    "Koli",
    "Takım",
    "Çift",
    "Rulo"
];

export const MATERIALS = [
    "Çelik",
    "Paslanmaz Çelik",
    "Karbon Çelik",
    "Krom Vanadyum",
    "Alüminyum",
    "Plastik",
    "Fiber",
    "Ahşap",
    "Kauçuk",
    "PVC",
    "PPR",
    "Bakır",
    "Galvaniz"
];

export const COLORS = [
    "Beyaz",
    "Siyah",
    "Gri",
    "Kırmızı",
    "Mavi",
    "Yeşil",
    "Sarı",
    "Turuncu",
    "Kahverengi",
    "Krem",
    "Metalik",
    "Şeffaf",
    "Renkli"
];

export const SPECIFICATIONS_BY_CATEGORY = {
    "El Aletleri": ["weight", "length", "material", "handleType"],
    "Elektrikli El Aletleri": ["power", "voltage", "rpm", "batteryCapacity"],
    "Boya & Yalıtım": ["volume", "color", "coverageArea", "type"],
    "Elektrik Malzemeleri": ["voltage", "ampere", "color", "type"],
    "Hırdavat & Bağlantı": ["diameter", "length", "material", "grade"],
    "Tesisat Malzemeleri": ["diameter", "pressure", "material", "type"],
    "İnşaat Malzemeleri": ["weight", "dimensions", "thickness", "type"],
    "Diğer": ["general"]
};

export const SPEC_LABELS = {
    weight: "Ağırlık",
    length: "Uzunluk",
    material: "Malzeme",
    handleType: "Sap Tipi",
    power: "Güç (W)",
    voltage: "Voltaj",
    rpm: "Devir (rpm)",
    batteryCapacity: "Akü Kapasitesi",
    volume: "Hacim",
    color: "Renk",
    coverageArea: "Kaplama Alanı",
    type: "Tip",
    ampere: "Amper",
    diameter: "Çap",
    grade: "Sınıf",
    pressure: "Basınç",
    dimensions: "Boyutlar",
    thickness: "Kalınlık",
    general: "Genel Özellik"
};

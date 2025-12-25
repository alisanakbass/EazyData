# 🤖 AI Ürün Tanıma Kurulum Rehberi

## 📋 Gereksinimler

EazyData'nın AI ürün tanıma özelliğinin çalışması için **Google Gemini API Key** gereklidir.

---

## 🔑 Gemini API Key Alma (ÜCRETSİZ)

### Adım 1: Google AI Studio'ya Gidin

Tarayıcınızda şu adresi açın:

```
https://aistudio.google.com/app/apikey
```

### Adım 2: Google Hesabınızla Giriş Yapın

- Gmail hesabınızla giriş yapın
- Henüz hesabınız yoksa ücretsiz oluşturabilirsiniz

### Adım 3: API Key Oluşturun

1. **"Create API Key"** butonuna tıklayın
2. Bir proje seçin veya **"Create API key in new project"** seçin
3. API Key otomatik oluşturulacak
4. **KOPYALAYIN!** (Sadece bir kez gösterilir)

### Adım 4: .env Dosyasına Ekleyin

1. `backend/.env` dosyasını açın
2. `GEMINI_API_KEY=` satırını bulun
3. Kopyaladığınız API key'i yapıştırın:

```env
GEMINI_API_KEY=AIzaSyAbc123def456ghi789jkl012mno345pqr678
```

### Adım 5: Backend'i Yeniden Başlatın

Terminal'de:

```bash
# Backend klasörüne gidin
cd backend

# Sunucuyu durdurun (Ctrl+C)
# Tekrar başlatın
npm run dev
```

---

## ✅ Test Edin

1. Frontend'i açın: `http://localhost:5174`
2. Personel olarak giriş yapın
3. "Yeni Ürün" → Fotoğraf çekin
4. AI otomatik olarak ürünü tanıyacak!

---

## 🎯 AI Özellikleri

### Ürün Tanıma (`/api/identify`)

Fotoğraftan otomatik olarak tanır:

- ✅ **Ürün Adı**: "Coca Cola 330ml"
- ✅ **Marka**: "Coca Cola"
- ✅ **Kategori**: "İçecek"
- ✅ **Birim**: "Adet"

### Barkod Okuma (`/api/scan-barcode`)

Fotoğraftan barkod numarasını okur:

- ✅ **OCR ile barkod tanıma**
- ✅ **Otomatik form doldurma**

---

## 💡 Önemli Notlar

### Ücretsiz Kullanım Limitleri

- **60 istek/dakika**
- **1,500 istek/gün**
- Geliştirme için yeterli!

### API Key Güvenliği

- ❌ API key'i asla frontend'de kullanmayın
- ✅ Sadece backend'de kullanın (şu anki yapı doğru)
- ❌ Git'e commit etmeyin (`.gitignore` zaten ekli)

### Hata Durumları

Eğer API key yoksa veya hatalıysa:

- Ürün adı: "Tanımlanamadı" olarak gelir
- Manuel olarak girebilirsiniz
- Uygulama çalışmaya devam eder

---

## 🔧 Sorun Giderme

### "Tanımlanamadı" Hatası

1. API key doğru mu kontrol edin
2. Backend'i yeniden başlatın
3. Console'da hata mesajlarını kontrol edin

### "API Key bulunamadı" Hatası

1. `.env` dosyasında `GEMINI_API_KEY=` var mı?
2. Değer boş mu? Doldurun
3. Backend'i yeniden başlatın

### "Rate Limit" Hatası

- Çok fazla istek gönderdiniz
- 1 dakika bekleyin
- Tekrar deneyin

---

## 📊 Örnek Kullanım

### Başarılı Yanıt:

```json
{
  "name": "Coca Cola 330ml Kutu",
  "brand": "Coca Cola",
  "category": "İçecek",
  "unit": "Adet"
}
```

### Hata Durumu (API key yok):

```json
{
  "name": "Tanımlanamadı",
  "brand": "",
  "category": "",
  "unit": "Adet"
}
```

---

## 🚀 Hızlı Başlangıç

```bash
# 1. API Key alın
https://aistudio.google.com/app/apikey

# 2. .env dosyasına ekleyin
echo "GEMINI_API_KEY=your_key_here" > backend/.env

# 3. Backend'i başlatın
cd backend
npm run dev

# 4. Frontend'i başlatın (yeni terminal)
cd ..
npm run dev

# 5. Test edin!
http://localhost:5174
```

---

## 📞 Destek

Sorun yaşıyorsanız:

1. Backend console'u kontrol edin
2. Network sekmesinde API çağrılarını inceleyin
3. `.env` dosyasını tekrar kontrol edin

---

**Artık AI ürün tanıma hazır! 🎉**

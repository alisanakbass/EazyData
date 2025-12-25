# 🚀 EazyData v2.0 - Hızlı Başlangıç

## ⚡ Tek Komutla Başlat

```bash
npm start
```

Bu komut:

- ✅ Backend'i başlatır (nodemon ile - otomatik yeniden başlatma)
- ✅ Frontend'i başlatır (vite ile - hot reload)
- ✅ Her değişiklikte otomatik günceller
- ✅ Tek terminal'de her şey!

---

## 📋 İlk Kurulum

### 1. Bağımlılıkları Yükle

```bash
npm install
```

### 2. Backend Bağımlılıklarını Yükle

```bash
cd backend
npm install
cd ..
```

### 3. Başlat!

```bash
npm start
```

---

## 🎯 Erişim

### Bilgisayardan:

- **Frontend:** https://localhost:5174
- **Backend:** http://localhost:3000

### Telefondan (Aynı WiFi):

- **Frontend:** https://192.168.1.48:5174
- **Backend:** http://192.168.1.48:3000

_(IP adresiniz farklı olabilir)_

---

## 👥 Giriş Bilgileri

### Admin:

```
Kullanıcı: admin
Şifre: admin123
```

### Personel:

```
Kullanıcı: personel1
Şifre: personel123
```

---

## 🔥 Özellikler

### ✅ Otomatik Yeniden Başlatma

- Backend değişikliklerinde **nodemon** otomatik yeniden başlatır
- Frontend değişikliklerinde **vite** hot reload yapar
- Kod yazdıkça anında görürsünüz!

### ✅ Tek Terminal

- `npm start` ile her şey başlar
- Concurrently ile paralel çalışır
- Temiz ve düzenli çıktı

### ✅ Kolay Durdurma

- Ctrl+C ile her şey durur
- Tek tuşla temizlik

---

## 📱 Mobil Kullanım

1. Telefonu **aynı WiFi**'ye bağlayın
2. Tarayıcıda açın: `https://192.168.1.48:5174`
3. Güvenlik uyarısını geçin: "Advanced" > "Proceed"
4. Giriş yapın ve kullanın!

---

## 🛠️ Komutlar

| Komut             | Açıklama                   |
| ----------------- | -------------------------- |
| `npm start`       | Her şeyi başlat (önerilen) |
| `npm run dev`     | Sadece frontend            |
| `npm run backend` | Sadece backend             |
| `npm run build`   | Production build           |

---

## 🎨 Geliştirme

### Hot Reload Aktif!

- Kod değişikliklerini kaydedin
- Tarayıcı otomatik yenilenir
- Backend otomatik yeniden başlar

### Console'da Görecekleriniz:

```
[0] VITE v6.0.5  ready in 500 ms
[0] ➜  Local:   https://localhost:5174/
[1] [nodemon] starting `node server.js`
[1] 🚀 Backend started on port 3000
```

- `[0]` = Frontend (Vite)
- `[1]` = Backend (Nodemon)

---

## 🔧 Sorun Giderme

### Port Zaten Kullanımda?

```bash
# Windows
Get-Process -Name node | Stop-Process -Force

# Sonra tekrar
npm start
```

### Bağımlılık Hatası?

```bash
# Temizle ve yeniden yükle
rm -rf node_modules package-lock.json
npm install

cd backend
rm -rf node_modules package-lock.json
npm install
cd ..

npm start
```

---

## 📦 Teknolojiler

### Frontend:

- React 18
- Vite (Hot Reload)
- Tailwind CSS
- Tesseract.js (OCR)
- Lucide Icons

### Backend:

- Express.js
- SQLite
- Nodemon (Auto Restart)
- WebSocket
- Gemini AI (Opsiyonel)

---

## 🎉 Hazır!

Artık tek komutla başlatabilirsiniz:

```bash
npm start
```

**Kod yazın, kaydedin, anında görün!** 🚀

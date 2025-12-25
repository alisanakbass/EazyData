# 📁 Frontend Dosya Yapısı

## Klasör Organizasyonu

```
src/
├── components/          # React bileşenleri (şu an boş - gelecek için hazır)
├── hooks/              # Custom React hooks (şu an boş - gelecek için hazır)
├── utils/              # Yardımcı fonksiyonlar (şu an boş - gelecek için hazır)
├── constants/          # Sabit değerler ve yapılandırmalar
│   └── nalburData.js   # Nalbur ürün verileri
├── styles/             # CSS dosyaları
│   └── index.css       # Ana stil dosyası
├── App.jsx             # Ana uygulama component'i
└── main.jsx            # React entry point
```

## Kullanım

### Constants

```javascript
import { nalburData } from "./constants/nalburData";
```

### Styles

```javascript
import "./styles/index.css";
```

## Gelecek İyileştirmeler

- [ ] `components/` - UI bileşenlerini buraya taşı
- [ ] `hooks/` - Custom hooks ekle (useCamera, useAI, vb.)
- [ ] `utils/` - Yardımcı fonksiyonlar ekle (API çağrıları, vb.)

## Notlar

- Tüm dosyalar organize edildi ama hiçbir kod değiştirilmedi
- Uygulama aynen çalışmaya devam ediyor
- Import path'leri güncellendi

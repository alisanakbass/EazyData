# HTTP Request Logging

Morgan ile HTTP request logging yapılandırması.

## Kullanım

### server.js'de Morgan Middleware Ekleyin

```javascript
import morgan from "morgan";
import { morganStream } from "./utils/logger.js";

// Morgan HTTP request logger
// Development: detailed logs
// Production: combined format
const morganFormat = process.env.NODE_ENV === "production" ? "combined" : "dev";

app.use(morgan(morganFormat, { stream: morganStream }));
```

## Morgan Formatları

### Development (dev)

```
:method :url :status :response-time ms - :res[content-length]
```

Örnek:

```
GET /api/products 200 45.123 ms - 1234
```

### Production (combined)

```
:remote-addr - :remote-user [:date[clf]] ":method :url HTTP/:http-version" :status :res[content-length] ":referrer" ":user-agent"
```

Örnek:

```
192.168.1.1 - - [27/Dec/2024:00:36:00 +0300] "GET /api/products HTTP/1.1" 200 1234 "-" "Mozilla/5.0"
```

## Custom Format (Önerilen)

```javascript
// Custom token - response time in seconds
morgan.token("response-time-sec", (req, res) => {
  return (res.responseTime / 1000).toFixed(3);
});

// Custom format
const customFormat = ":remote-addr :method :url :status :response-time-sec s";

app.use(morgan(customFormat, { stream: morganStream }));
```

## Özellkler

✅ Winston ile entegre (tüm loglar tek yerde)
✅ Daily rotation (winston-daily-rotate-file ile)
✅ Development vs Production format
✅ IP tracking
✅ Response time tracking
✅ User agent logging
✅ Automatic log rotation

## Log Dosyaları

Tüm HTTP request logları Winston tarafından yönetilir:

- `backend/logs/eazydata-YYYY-MM-DD.log` - Combined logs
- `backend/logs/error-YYYY-MM-DD.log` - Error logs only
- `backend/logs/security-YYYY-MM-DD.log` - Security events

## Troubleshooting

### Loglar görünmüyor

- Winston logger'ın başlatıldığından emin olun
- `morganStream` export edildiğinden emin olun
- Console'da log level'ı kontrol edin (`LOG_LEVEL=debug`)

### Çok fazla log

Production'da format'ı 'combined' yapın ve log level'ı 'info' veya 'warn' yapın.

### Performance

Morgan çok hafiftir (~1ms overhead). Ancak yüksek trafikte:

- Sampling kullanın (her 10 istekten birini logla)
- Log level'ı yükseltin (info → warn → error)
- Async logging kullanın (winston default async'tir)

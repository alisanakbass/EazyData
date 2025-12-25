import dotenv from 'dotenv';
dotenv.config();

const API_KEY = process.env.GEMINI_API_KEY;

console.log('🧪 Gemini API Test Başlıyor...\n');
console.log('API Key:', API_KEY ? `${API_KEY.substring(0, 10)}...` : 'YOK');

if (!API_KEY) {
    console.log('❌ API Key bulunamadı!');
    process.exit(1);
}

// Basit bir test isteği
const testPrompt = 'Bu bir test. Sadece "Merhaba" yaz.';

console.log('\n📡 API\'ye istek gönderiliyor...\n');

fetch(
    `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${API_KEY}`,
    {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            contents: [{
                parts: [{ text: testPrompt }]
            }]
        })
    }
)
    .then(response => response.json())
    .then(result => {
        console.log('✅ API Yanıtı Alındı!\n');

        if (result.error) {
            console.log('❌ Hata:', result.error.message);
            console.log('Detay:', JSON.stringify(result.error, null, 2));
        } else if (result.candidates) {
            const text = result.candidates[0]?.content?.parts[0]?.text;
            console.log('📝 AI Yanıtı:', text);
            console.log('\n✅ Gemini API çalışıyor!');
        } else {
            console.log('⚠️ Beklenmeyen yanıt:', JSON.stringify(result, null, 2));
        }
    })
    .catch(error => {
        console.log('❌ Bağlantı Hatası:', error.message);
    });

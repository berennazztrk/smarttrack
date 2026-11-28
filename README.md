# SmartTrack – Karar Takip ve Performans Analizi

SmartTrack, işletmelerin aldığı kararları (fiyat değişikliği, stok, personel, pazarlama vb.) kayıt altına alıp bu kararların beklenen ve gerçekleşen finansal sonuçlarını karşılaştıran bir web uygulamasıdır. Amaç, yöneticilerin geçmiş kararlarından ölçülebilir şekilde öğrenmesini sağlamaktır.
Proje dokümantasyonu: [SmartTrack Proje Raporu (PDF)](docs/SmartTrack-Documentation.pdf)

## Özellikler

**Karar yönetimi**
Kategori, açıklama, başlangıç/bitiş tarihi, beklenen gelir ve maliyet bilgileriyle karar oluşturma, düzenleme, listeleme, arama ve filtreleme.

**Ölçüm ve performans analizi**
Her karar için dönemsel gerçekleşen gelir ve maliyet ölçümleri girilir. Beklenen kâr ile gerçekleşen kâr karşılaştırılarak başarı oranı hesaplanır ve karar "yüksek başarı", "orta başarı", "düşük başarı" veya "risk" olarak etiketlenir.

**Benzer karar uyarısı**
Yeni bir karar girilirken geçmişte benzer bir karar alınmışsa kullanıcı uyarılır ve önceki kararın sonucunu inceleyebilir.

**Dashboard ve grafikler**
Aktif kararlar, toplam gerçekleşen kâr ve başarı dağılımı gibi özet göstergeler; karar bazında ölçüm grafikleri.

**Kullanıcı hesapları**
Kayıt, giriş, profil yönetimi ve şifre değiştirme. Her kullanıcı yalnızca kendi kararlarını görür.

## Veritabanı Tasarımı

MySQL üzerinde altı tablo ve bir görünümden oluşur:

- `users`: kullanıcı hesapları
- `categories`: karar kategorileri
- `decisions`: kararlar ve beklenen finansal değerler
- `measurements`: kararlara ait gerçekleşen ölçümler
- `decision_history`: kararlarda yapılan değişikliklerin kaydı
- `notifications`: kullanıcı bildirimleri
- `decision_summary` (VIEW): her karar için toplam gerçekleşen gelir, maliyet, kâr ve başarı oranını hesaplayan özet görünüm

Beklenen ve gerçekleşen kâr alanları, generated column olarak veritabanı seviyesinde hesaplanır. Şema dosyası: [database/schema.sql](database/schema.sql)

## Güvenlik

- JWT tabanlı kimlik doğrulama, bcrypt ile şifre hashleme
- Parametreli SQL sorguları (SQL injection'a karşı)
- Helmet ile HTTP güvenlik başlıkları
- Giriş denemelerinde rate limiting
- Sunucu tarafında girdi doğrulama
- Hassas ayarlar kod yerine ortam değişkenlerinde (.env) tutulur

## Teknolojiler

- Frontend: React, JavaScript, CSS
- Backend: Node.js, Express
- Veritabanı: MySQL
- Güvenlik: JWT, bcrypt, Helmet, express-rate-limit

## Kurulum

1. Veritabanını oluştur ve şemayı yükle:
```bash
mysql -u root -p -e "CREATE DATABASE decision_tracker"
mysql -u root -p decision_tracker < database/schema.sql
```

2. Başlangıç kategorilerini ekle:
```sql
INSERT INTO categories (name, color) VALUES
('Fiyatlandırma', '#E74C3C'), ('Stok', '#F39C12'), ('Personel', '#3498DB'),
('Pazarlama', '#9B59B6'), ('Operasyon', '#1ABC9C'), ('Diğer', '#95A5A6');
```

3. `backend/.env.example` dosyasını `backend/.env` olarak kopyala ve bilgileri doldur.

4. Uygulamayı başlat:
```bash
cd backend && npm install && npm start
cd frontend && npm install && npm start
```

## Geliştirici

Berennaz Öztürk – Işık Üniversitesi, Yönetim Bilişim Sistemleri

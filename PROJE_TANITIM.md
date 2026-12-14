# TASKFLOW — Proje Tanıtım Dokümanı

**Proje Adı:** TASKFLOW — Görev ve Proje Yönetim Sistemi API  
**Kapsam:** Node.js ile Backend Programlama — Bitirme Projesi  
**Teknolojiler:** Node.js, Express.js, TypeScript, REST API, Yerel JSON Depolama

---

## 1. Projenin Amacı

TASKFLOW, bir yazılım geliştirme ekibindeki görevlerin, projelerin ve çalışan sorumluluklarının merkezi, standart ve ölçeklenebilir bir **REST API** üzerinden yönetilmesi amacıyla tasarlanmıştır. Eğitim sürecinde ele alınan Node.js çalışma ortamı, Express.js sunucu geliştirme, modüler routing, middleware kullanımı, CRUD operasyonları ve JSON dosya yönetimi yetkinliklerinin gerçek hayat senaryosuna uygulanmasını hedefler.

---

## 2. Sistem Senaryosu

Bir yazılım şirketi birden fazla proje üzerinde eşzamanlı çalışan geliştiricilerin görev dağılımını, öncelik seviyelerini ve tamamlanma durumlarını tek noktadan izlemek istemektedir. E-posta ve dağınık notlarla ilerleyen süreç yerine tüm istemcilerin (web paneli, mobil uygulama veya test araçları) aynı kurallarla konuşabileceği bir HTTP/JSON servisi kurulmuştur.

Bu servis aracılığıyla ekip:

- Yeni görev oluşturabilir ve ilgili proje ile çalışana atayabilir.
- Görev durumlarını (`pending`, `in_progress`, `completed`) ve önceliklerini (`low`, `medium`, `high`) takip edip güncelleyebilir.
- İsteğe bağlı gelişmiş sorgularla görevleri duruma, önceliğe, projeye veya çalışana göre filtreleyebilir; anahtar kelimeyle arama, sıralama ve sayfalama yapabilir.
- Tamamlanan, bekleyen ve genel sistem özetine ait canlı raporları çekebilir.
- Tüm API isteklerini Logger middleware üzerinden zaman damgalı olarak kayıt altında tutabilir.

---

## 3. Veri Modeli Tasarımı

Veriler ek kurulum gerektirmeden taşınabilirliği korumak amacıyla sunucudaki yerel `data/` dizininde iki ayrı JSON dosyasında (`tasks.json` ve `logs.json`), eşzamanlı yazmalarda bozulmayı önleyen sıralı atomik yazma mekanizmasıyla saklanır.

### Görev (`Task`) Nesnesi

| Alan | Tip | Zorunlu | Açıklama |
| :--- | :--- | :--- | :--- |
| `id` | `string` | Otomatik | Benzersiz görev kimliği (örn. `TSK-101`) |
| `title` | `string` | Evet | Kısa görev başlığı (3–140 karakter) |
| `description` | `string` | Evet | Ayrıntılı görev açıklaması (5–2000 karakter) |
| `status` | `enum` | Hayır | `pending` (varsayılan), `in_progress`, `completed` |
| `priority` | `enum` | Evet | `low`, `medium`, `high` |
| `assignee` | `string` | Evet | Görevden sorumlu ekip üyesi (2–80 karakter) |
| `project` | `string` | Hayır | Bağlı proje adı (varsayılan `Genel`) |
| `dueDate` | `string \| null` | Hayır | Hedef teslim tarihi (`YYYY-AA-GG`) |
| `createdAt` | `string` | Otomatik | ISO-8601 oluşturma zaman damgası |
| `updatedAt` | `string` | Otomatik | ISO-8601 son güncelleme zaman damgası |

### İstek Kaydı (`RequestLog`) Nesnesi

| Alan | Tip | Açıklama |
| :--- | :--- | :--- |
| `id` | `string` | Benzersiz kayıt kimliği (UUID) |
| `method` | `string` | HTTP metodu (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) |
| `endpoint` | `string` | Çağrılan tam yol ve sorgu dizesi |
| `statusCode` | `number` | Sunucunun döndürdüğü HTTP durum kodu |
| `durationMs` | `number` | İsteğin tamamlanma süresi (milisaniye) |
| `timestamp` | `string` | ISO-8601 istek zaman damgası |

---

## 4. API Mimarisi ve Katmanlar

1. **Routing Katmanı (`routes/`)**: Görev (`/tasks`) ve rapor (`/reports`) yollarını ayırır; `/tasks/search` ve `/tasks/assignee/:name` gibi özel rotaları `/tasks/:id` dinamik parametresinden önce tanımlar.
2. **Middleware Katmanı (`middlewares/`)**:
   - **Logger Middleware (Zorunlu)**: Gelen her görev ve rapor isteğini yanıt tamamlandığında metot, yol, durum kodu, süre ve zaman damgasıyla konsola ve `data/logs.json` dosyasına yazar.
   - **Validation Middleware (İsteğe Bağlı)**: `title`, `description`, `priority`, `assignee` (ve isteğe bağlı alanlar) için tip, uzunluk ve geçerli değer doğrulaması yapar; ihlal halinde `400 Bad Request` döndürür.
   - **Error Handler**: Hatalı JSON gövdesi veya beklenmeyen sunucu hatalarında tutarlı JSON hata çıktısı üretir.
3. **Kontrolcü Katmanı (`controllers/`)**: İş kuralları, filtreleme, Türkçe duyarlı arama, sıralama, sayfalama ve rapor hesaplamalarını yürütür.
4. **Depolama Servisi (`services/jsonStore.ts`)**: Veri dizini sınırlarını doğrular, ilk açılışta örnek görevleri yükler ve geçici dosya üzerinden atomik yazma uygular.

---

## 5. Teslim ve Değerlendirme Kriterleri Eşleşmesi

- **CRUD İşlemleri (30 puan)**: Ekleme (`POST`), listeleme (`GET`), detay (`GET /:id`), tam/kısmi güncelleme (`PUT` / `PATCH`) ve silme (`DELETE`) uç noktaları eksiksiz çalışır.
- **Routing Yapısı (15 puan)**: Express Router ile görev ve rapor modülleri ayrıştırılmıştır; özel yol çakışması yoktur.
- **Temel Middleware — Logger (15 puan)**: Her istek zaman damgası, metot, endpoint, durum kodu ve süre ile hem konsola hem JSON log dosyasına işlenir.
- **Kod Kalitesi (15 puan)**: Katmanlı klasör yapısı, güçlü tip tanımları, merkezi hata yönetimi ve güvenli dosya yazımı uygulanmıştır.
- **Dokümantasyon (15 puan)**: `README.md`, `PROJE_TANITIM.md` ve uygulama içi etkileşimli dokümantasyon merkezi hazırlanmıştır.
- **Test Süreçleri (10 puan)**: Hazır `taskflow.postman_collection.json` dosyası ve uygulama içi canlı API test aracı eklenmiştir.

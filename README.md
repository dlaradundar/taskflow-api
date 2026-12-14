# TASKFLOW — Görev ve Proje Yönetim Sistemi API

Node.js ve Express.js kullanılarak geliştirilmiş, yerel JSON dosyaları ile kalıcı veri yönetimi sağlayan **Görev ve Proje Yönetim Sistemi REST API** ve bütünleşik yönetim/test arayüzü.

Bu proje, *Node.js ile Backend Programlama — Bitirme Projesi* yönergesindeki **tüm zorunlu** aşamaları (CRUD, Routing, Logger Middleware, Dokümantasyon, Postman Koleksiyonu) ve **tüm isteğe bağlı** ileri seviye pratikleri (Filtreleme, Arama, Kişi Bazlı Listeleme, Sayfalama, Sıralama, Validation Middleware, Raporlama Servisleri) eksiksiz uygular.

---

## Gereksinimler

- **Node.js** 20+ (önerilen 22 LTS)
- **npm** 9+

## Kurulum ve Çalıştırma

```bash
# 1. Bağımlılıkları yükleyin
npm install

# (Bağımlılık çakışması yaşanırsa aşağıdaki komutu kullanabilirsiniz)
npm install --legacy-peer-deps

# 2. Geliştirme sunucusunu başlatın (API + Web Arayüzü, port 3000)
npm run dev

# 3. Üretim derlemesi almak için
npm run build
NODE_ENV=production npm start
```

Sunucu varsayılan olarak `http://localhost:3000` adresinde çalışır. İlk başlatmada `data/tasks.json` (8 örnek ekip görevi) ve `data/logs.json` dosyaları otomatik olarak oluşturulur.

---

## Proje Klasör Yapısı

```text
├── server.ts                         # Ana Express sunucu giriş noktası
├── server/
│   ├── types.ts                      # Paylaşılan TypeScript veri tipleri
│   ├── services/jsonStore.ts         # Atomik yerel JSON okuma/yazma servisi
│   ├── middlewares/
│   │   ├── logger.ts                 # Zorunlu Logger middleware (konsol + data/logs.json)
│   │   ├── validateTask.ts           # İsteğe bağlı Validation middleware (400 yanıtı)
│   │   └── errorHandler.ts           # Merkezi JSON hata yakalayıcı
│   ├── controllers/
│   │   ├── taskController.ts         # Görev CRUD, arama, filtre, sayfalama, sıralama
│   │   └── reportController.ts       # Tamamlanan, bekleyen ve özet rapor servisleri
│   └── routes/
│       ├── taskRoutes.ts             # /tasks ve /api/tasks yönlendirmeleri
│       └── reportRoutes.ts           # /reports ve /api/reports yönlendirmeleri
├── data/
│   ├── tasks.json                    # Görev veritabanı (otomatik oluşur)
│   └── logs.json                     # API istek kayıtları (otomatik oluşur)
├── src/                              # React + Tailwind web paneli, API testi ve dokümanlar
├── screenshots/                      # Postman CRUD test ekran görüntüleri
│   ├── 01-post-create-task.png
│   ├── 02-get-all-tasks.png
│   ├── 03-get-task-by-id.png
│   ├── 04-put-update-task.png
│   ├── 05-patch-update-task.png
│   └── 06-delete-task.png
├── PROJE_TANITIM.md                  # Proje tanıtım dokümanı
├── README.md                         # Kurulum ve kullanım notu
└── taskflow.postman_collection.json  # Hazır Postman v2.1 test koleksiyonu
```

---

## REST API Uç Noktaları

> Tüm uç noktalar hem doğrudan yönergedeki yollarla (`/tasks`, `/reports`) hem de `/api/*` önekiyle (`/api/tasks`, `/api/reports`) erişilebilir.

### Zorunlu CRUD Uç Noktaları

| Metot | Uç Nokta | Açıklama | Başarı Kodu |
| :--- | :--- | :--- | :--- |
| `POST` | `/tasks` | Yeni görev oluşturur | `201 Created` |
| `GET` | `/tasks` | Tüm görevleri listeler | `200 OK` |
| `GET` | `/tasks/:id` | Belirli bir görevin detayını getirir | `200 OK` |
| `PUT` | `/tasks/:id` | Görevi tüm alanlarıyla günceller | `200 OK` |
| `PATCH` | `/tasks/:id` | Görevi gönderilen alanlarla kısmi günceller | `200 OK` |
| `DELETE` | `/tasks/:id` | Görevi sistemden siler | `200 OK` |

### İsteğe Bağlı 01 — Gelişmiş API Özellikleri

| Özellik | Örnek İstek |
| :--- | :--- |
| Duruma göre filtreleme | `GET /tasks?status=completed` (`pending`, `in_progress`, `completed`) |
| Önceliğe göre filtreleme | `GET /tasks?priority=high` (`low`, `medium`, `high`) |
| Projeye göre filtreleme | `GET /tasks?project=TaskFlow%20API` |
| Görev arama | `GET /tasks/search?keyword=backend` |
| Kullanıcı bazlı listeleme | `GET /tasks/assignee/musa` |
| Sayfalama | `GET /tasks?page=1&limit=10` |
| Sıralama | `GET /tasks?sort=createdAt&order=desc` (`createdAt`, `updatedAt`, `dueDate`, `priority`, `title`) |

### İsteğe Bağlı 03 — Raporlama Servisleri

| Metot | Uç Nokta | Açıklama |
| :--- | :--- | :--- |
| `GET` | `/reports/completed` | Tamamlanan görev sayısı ve görev listesi |
| `GET` | `/reports/pending` | Henüz tamamlanmayan (bekleyen + devam eden) görev sayısı ve listesi |
| `GET` | `/reports/summary` | Genel özet, tamamlanma oranı, durum/öncelik/kişi/proje dağılımı |

### Yardımcı Uç Noktalar

| Metot | Uç Nokta | Açıklama |
| :--- | :--- | :--- |
| `GET` | `/api/logs` | Logger middleware tarafından kaydedilen son istekleri listeler (`?method=POST`) |
| `DELETE` | `/api/logs` | Kayıtlı istek loglarını temizler |
| `GET` | `/api/health` | Sunucu sağlık kontrolü |

---

## Doğrulama Kuralları (Validation Middleware)

`POST /tasks` ve `PUT /tasks/:id` isteklerinde aşağıdaki alanlar zorunludur (`PATCH /tasks/:id` isteklerinde yalnızca gönderilen alanlar doğrulanır):

- **`title`**: Zorunlu metin, 3–140 karakter.
- **`description`**: Zorunlu metin, 5–2000 karakter.
- **`priority`**: Zorunlu; yalnızca `low`, `medium` veya `high`.
- **`assignee`**: Zorunlu metin, 2–80 karakter.
- **`status`** *(isteğe bağlı)*: `pending` (varsayılan), `in_progress` veya `completed`.
- **`project`** *(isteğe bağlı)*: En fazla 80 karakter (varsayılan `"Genel"`).
- **`dueDate`** *(isteğe bağlı)*: `YYYY-AA-GG` biçiminde geçerli tarih.

Geçersiz veri gönderildiğinde API `400 Bad Request` ve alan bazlı hata dizisi döndürür:

```json
{
  "success": false,
  "message": "Doğrulama hatası: Lütfen eksik veya geçersiz alanları düzeltin.",
  "errors": [
    {
      "field": "priority",
      "message": "Öncelik (priority) yalnızca \"low\", \"medium\" veya \"high\" değerlerinden biri olabilir."
    }
  ]
}
```

---

## Hızlı `curl` Örnekleri

```bash
# Yeni görev oluştur
curl -X POST http://localhost:3000/tasks \
  -H "Content-Type: application/json" \
  -d '{
    "title": "JWT kimlik doğrulama araştırması",
    "description": "Bir sonraki sürüm için erişim ve yenileme anahtarı akışları belirlensin.",
    "priority": "high",
    "assignee": "Musa",
    "project": "TaskFlow API",
    "dueDate": "2026-12-22"
  }'

# Tüm görevleri listele
curl http://localhost:3000/tasks

# Arama yap
curl "http://localhost:3000/tasks/search?keyword=backend"

# Duruma göre filtrele ve sayfala
curl "http://localhost:3000/tasks?status=completed&page=1&limit=5"

# Kısmi durum güncelleme
curl -X PATCH http://localhost:3000/tasks/TSK-106 \
  -H "Content-Type: application/json" \
  -d '{"status": "in_progress"}'

# Genel sistem özeti raporu
curl http://localhost:3000/reports/summary
```

## Postman ile Test

Depo kökündeki `taskflow.postman_collection.json` dosyasını Postman uygulamasında **Import** ederek tüm zorunlu CRUD, filtreleme, doğrulama (400) ve raporlama isteklerini hazır `baseUrl` değişkeniyle (`http://localhost:3000`) doğrudan çalıştırabilirsiniz.

### Test Ekran Görüntüleri

Temel CRUD uç noktalarının Postman üzerindeki başarılı çalışma kanıtları `screenshots/` klasöründe yer almaktadır:

- `screenshots/01-post-create-task.png` — **Görev Ekleme** (`POST /tasks`, `201 Created`)
- `screenshots/02-get-all-tasks.png` — **Görev Listeleme** (`GET /tasks`, `200 OK`)
- `screenshots/03-get-task-by-id.png` — **Görev Detayı** (`GET /tasks/:id`, `200 OK`)
- `screenshots/04-put-update-task.png` — **Görev Tam Güncelleme** (`PUT /tasks/:id`, `200 OK`)
- `screenshots/05-patch-update-task.png` — **Görev Kısmi Güncelleme** (`PATCH /tasks/:id`, `200 OK`)
- `screenshots/06-delete-task.png` — **Görev Silme** (`DELETE /tasks/:id`, `200 OK`)

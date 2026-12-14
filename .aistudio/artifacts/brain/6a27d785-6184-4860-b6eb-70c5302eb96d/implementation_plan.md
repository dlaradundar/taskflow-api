# TASKFLOW — Görev ve Proje Yönetim Sistemi ve REST API

TASKFLOW, PDF yönergesindeki tüm **zorunlu** ve **isteğe bağlı** aşamaları eksiksiz karşılayan çalışan bir Node.js / Express.js REST API ile bu API'ye doğrudan bağlı koyu/açık temalı bir web çalışma alanını bir araya getirir. Ekip görevlerini yönetebilir, canlı API istekleri gönderip yanıtlarını inceleyebilir, Logger middleware tarafından kaydedilen gerçek istek kayıtlarını takip edebilir ve teslim için hazır dokümanları (kurulum notu, proje tanıtım dokümanı ve Postman koleksiyonu) görüntüleyip indirebilirsiniz.

## Kullanıcı Onayları ve Kritik Kararlar

> [!IMPORTANT]
> Aşağıdaki dört temel karar yanıtlarınız doğrultusunda kesinleştirilmiştir. Uygulamaya geçmeden önce değiştirmek istediğiniz bir nokta varsa belirtebilirsiniz.

- **Kapsam**: PDF yönergesindeki **zorunlu tüm aşamalar** (CRUD, routing, Logger middleware, temel dokümanlar) ve **isteğe bağlı tüm ileri seviye pratikler** (filtreleme, arama, kişi bazlı listeleme, sayfalama, sıralama, Validation middleware, raporlama servisleri, kapsamlı dokümantasyon seti) birlikte geliştirilecektir.
- **Web Arayüzü**: Görev ve proje yönetim paneli, Postman benzeri canlı API test aracı, gerçek istek günlüğü (Logger) görünümü, raporlama ekranı ve etkileşimli dokümantasyon merkezinden oluşan bütünleşik çalışma alanı kurulacaktır.
- **Veri Saklama**: Görev kayıtları ve API istek logları, yönergede istendiği gibi doğrudan sunucu tarafında **yerel JSON dosyalarında** kalıcı olarak tutulacaktır (ilk açılışta gerçekçi Türkçe yazılım ekibi görevleriyle başlar).
- **Görsel Tema**: PDF sunumunun koyu zümrüt yeşili kimliğini temel alan **koyu tema** (varsayılan) ile yüksek kontrastlı **açık tema** arasında tek tıkla geçiş desteği sunulacaktır.
- **Önerilen Varsayılan — Teslim Çıktıları**: Depo köküne hazır kurulum notu, proje tanıtım dokümanı ve içe aktarılabilir Postman v2.1 koleksiyon dosyası eklenecek; ayrıca tümü web arayüzündeki **Dokümanlar** bölümünden okunup tek tıkla indirilebilecektir.

---

## 1. Genel Bakış ve Temel Konsept

- **Ne Yapar**: Bir yazılım şirketinin projelerini, görevlerini ve çalışan sorumluluklarını saf REST API mimarisiyle yönetmesini sağlar. Arayüzde yapılan her oluşturma, düzenleme, durum güncelleme, arama, filtreleme ve silme işlemi arka planda gerçek Express.js uç noktalarına HTTP isteği atar ve sunucudaki yerel JSON verisini günceller.
- **Hedef Kitle**: Node.js backend bitirme projesini geliştiren, Postman üzerinden test eden ve tek bir GitHub deposu halinde teslim edecek katılımcılar ile projeyi inceleyen değerlendiriciler.
- **Temel Değer**: Yalnızca terminalden çalışan bir API yerine, hem dışarıdan Postman veya `curl` ile birebir PDF'teki yollardan test edilebilen temiz bir backend mimarisi hem de sunum ve kanıt üretimini hızlandıran sade, profesyonel bir kontrol paneli sunar.

---

## 2. Kullanıcı Deneyimi ve Görsel Tasarım

### Temel Kullanıcı Akışları

1. **Görevler (Ana Görünüm)**: Açılışta özet sayılar (toplam, bekleyen, devam eden, tamamlanan), canlı arama kutusu, proje/durum/öncelik/kişi filtreleri, sıralama ve sayfalama denetimleriyle yüksek yoğunluklu görev tablosu veya sade Kanban sütun görünümü karşılar. Kullanıcı **Yeni Görev** düğmesiyle görev oluşturur, satıra tıklayarak sağdan açılan detay çekmecesinde bilgileri veya durumu günceller, isterse onay penceresiyle görevi siler.
2. **Raporlar**: Gerçek zamanlı raporlama uç noktalarından (`completed`, `pending`, `summary`) beslenir. Genel tamamlanma oranını, durum ve öncelik dağılım grafiklerini, proje ve çalışan bazlı iş yükü tablolarını gösterir; tek tıkla ilgili görev listesine filtrelenmiş geçiş sağlar.
3. **API Test Aracı**: Postman mantığında çalışan dahili istemcidir. Sol şeritte PDF'teki tüm zorunlu ve isteğe bağlı uç noktalar (hazır gövde ve örnek sorgularla) listelenir. Kullanıcı HTTP metodunu, yolu, sorgu parametrelerini veya JSON gövdesini düzenleyip **İsteği Gönder** dediğinde gerçek HTTP durum kodu, yanıt süresi (ms), yanıt başlıkları ve biçimlendirilmiş JSON çıktısını anında görür.
4. **İstek Logları**: Zorunlu Logger middleware tarafından her API çağrısında yerel JSON log dosyasına yazılan **metot, endpoint, HTTP durum kodu, yanıt süresi ve zaman damgası** kayıtlarını kronolojik olarak listeler. Metoda göre filtreleme, yenileme ve temizleme işlemleri sunar.
5. **Dokümanlar ve Teslim**: Proje Tanıtım Dokümanı, Kurulum Notu (README), ayrıntılı API Referansı (istek/yanıt örnekleriyle), yazılı Test Senaryoları, Kullanım Kılavuzu ve 100 puanlık değerlendirme kontrol listesi sekmeli olarak yer alır. Kullanıcı bu ekran üzerinden hazır dokümanları ve Postman v2.1 koleksiyon JSON dosyasını indirebilir.

### Görsel Kimlik ve Tema

- **Estetik Yön**: PDF sunumundan doğrudan türetilmiş teknik, yalın ve yüksek okunabilirlikli bir geliştirici çalışma alanı (Linear ve Supabase Studio çizgisinde, gereksiz süslemeden uzak).
- **Renk Paleti ve Dual-Theme Tokenları**:
  - *60-30-10 Dağılımı*: %60 nötr zemin, %30 ince 1px çerçeveli yapısal yüzeyler, %10 zümrüt yeşili etkileşim vurgusu.
  - *Koyu Tema (Varsayılan — PDF Kimliği)*: `--background: #0C0F0D`, `--surface: #131815`, `--border: #222B25`, `--foreground: #F2F5F3`, `--muted: #93A097`, `--primary: #22C55E`.
  - *Açık Tema*: `--background: #F6F8F7`, `--surface: #FFFFFF`, `--border: #DCE2DE`, `--foreground: #111814`, `--muted: #526057`, `--primary: #16A34A`.
  - *Anlamsal Durum Renkleri (Her zaman metin etiketiyle birlikte)*: Tamamlandı / Başarılı `#16A34A` (koyu mod `#22C55E`), Beklemede / İsteğe Bağlı `#D97706` (koyu mod `#F59E0B`), Yüksek Öncelik / Hata `#DC2626` (koyu mod `#EF4444`).
  - *Tema Altyapısı*: Tailwind v4 sınıf tabanlı koyu tema varyantı (`@custom-variant dark`) ve eşleştirilmiş yüzey/metin tokenları kullanılarak koyu-açık geçişlerinde kontrast kopmaları önlenir; tercih tarayıcıda saklanır.
- **Tipografi ve Hiyerarşi**:
  - *Başlıklar ve Navigasyon*: `Plus Jakarta Sans` (600–700 ağırlık, dengeli satır kırılımı).
  - *Gövde ve Tablo Metinleri*: `DM Sans` (13px–15px, rahat satır aralığı).
  - *Kod, Endpoint Yolları, Zaman Damgaları ve Sayılar*: `JetBrains Mono` ve tüm metriklerde dikey hizalama için `tabular-nums`.
- **Bileşen Mimarisi ve Yerleşim**:
  - Sol tarafta 248px sabit (mobilde açılır çekmece) navigasyon kenar çubuğu: `{ }` marka monogramı ve **TASKFLOW** başlığı, 5 ana bölüm bağlantısı, alt kısımda tema değiştirme düğmesi.
  - Üstte tek satırlı sade başlık çubuğu: solda aktif sayfa yolu (breadcrumb), sağda tek ana eylem düğmesi (**Yeni Görev**).
  - **Tek Seviye Derinlik ve Sadelik**: İç içe kartlar yerine 1px ince çizgiler ve boşlukla ayrım; kalın sol vurgu çizgileri, süsleyici yanıp sönen noktalar ve yapay alt telemetri şeritleri kullanılmaz. Statik üst veriler (etiketler, tarihler, durum metinleri) hap/baloncuk kutuları yerine tipografik ayırıcılarla (`·`) sade metin olarak gösterilir; hap/sekmeli kapsayıcılar yalnızca tıklanabilir filtre düğmelerinde kullanılır.
- **Durum Bütünlüğü ve Hareket**:
  - Tüm veri görünümlerinde **dolu**, **boş** (yönlendirici aksiyon düğmesiyle), **yükleniyor** (satır boyutuna uyumlu iskelet yer tutucular) ve **filtre sonucu yok** durumları eksiksiz ele alınır.
  - Etkileşim geri bildirimleri (hover, çekmece açılışı, işlem bildirim toast'ları) 150–200ms içinde yalnızca `transform` ve `opacity` ile yumuşak biçimde tamamlanır.

---

## 3. Temel Ürün Kararları ve Tercihler

- **Doğrudan PDF Uç Noktaları + API Takma Adları**
  - *Seçilen Yaklaşım*: Backend uç noktaları hem yönergedeki birebir yollarla (`/tasks`, `/reports`) hem de standart önekle (`/api/tasks`, `/api/reports`) hizmet verecektir.
  - *Neden*: Postman ekran görüntüsü alırken PDF'teki `GET /tasks?status=completed`, `GET /tasks/search?keyword=backend`, `GET /tasks/assignee/musa`, `GET /reports/summary` gibi yollar sıfır değişiklikle çalışır. Arayüz sekmeleri sunucu yollarıyla çakışmadığı için SPA gezintisi kesintisiz kalır.
  - *Elenen Alternatif*: Yalnızca `/api/*` öneki kullanmak yönergedeki örnek URL'lerden sapmaya yol açardı.
- **Atomik Yerel JSON Depolama**
  - *Seçilen Yaklaşım*: Görevler ve loglar ayrı JSON dosyalarında tutulur; yazma işlemleri geçici dosya üzerinden sıraya alınarak (yazma kuyruğu) gerçekleştirilir.
  - *Neden*: Yönergenin *"Veri yönetimi ve JSON işlemleri"* hedefine birebir uyar, harici kurulum gerektirmez ve eşzamanlı isteklerde JSON dosyasının bozulmasını önler.
- **Ayrılmış Logger ve Validation Middleware Katmanı**
  - *Seçilen Yaklaşım*: Logger middleware tüm görev ve rapor isteklerini hem sunucu konsoluna hem de yerel log JSON dosyasına yazar (arayüzün log ekranını okuması kendi kendini sonsuz döngüde loglamaz). Validation middleware ise oluşturma ve güncelleme uç noktalarında `title`, `description`, `priority` ve `assignee` (ayrıca isteğe bağlı `status` / `project` / `dueDate`) alanlarını denetleyip eksik/geçersiz durumda açık Türkçe hata listesiyle `400 Bad Request` döndürür.
  - *Neden*: Değerlendirme kriterlerindeki *"Kod Kalitesi"*, *"Routing Yapısı"* ve *"Temel Middleware (Logger)"* maddeleri temiz, okunabilir ve kolayca savunulabilir bir katmanlı mimariyle karşılanır.

---

## 4. Teknik Mimari ve Veri Stratejisi *(Teknik Referans)*

### Sistem ve Bileşen Mimarisi

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                    TASKFLOW Web Arayüzü (React + Tailwind)              │
│  ┌────────────────┐  ┌───────────────────────────────────────────────┐  │
│  │ Kenar Çubuğu   │  │ Üst Çubuk (Breadcrumb · Birincil Eylem)       │  │
│  │ - Görevler     │  ├───────────────────────────────────────────────┤  │
│  │ - Raporlar     │  │ Aktif Çalışma Alanı                           │  │
│  │ - API Testi    │  │  • Görev Tablosu / Kanban + Detay Çekmecesi   │  │
│  │ - İstek Logları│  │  • Görev Oluştur / Düzenle Modalı             │  │
│  │ - Dokümanlar   │  │  • Raporlama Özetleri ve SVG Grafikler        │  │
│  │ - Tema Geçişi  │  │  • Canlı HTTP İstek / Yanıt Konsolu           │  │
│  │                │  │  • Logger Kayıt Tablosu                       │  │
│  │                │  │  • Dokümantasyon ve Teslim İndirme Merkezi    │  │
│  └────────────────┘  └───────────────────────────────────────────────┘  │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ HTTP / JSON (fetch · Postman · curl)
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                     Express.js REST API Sunucusu                        │
│                                                                         │
│  JSON Body Parser ─► Logger Middleware ─► Rotalar & Yönlendirme         │
│                      (Konsol + Log JSON)   ├── /tasks (+ /api/tasks)    │
│                                            │    └─ Validation MW        │
│                                            │    └─ Görev Kontrolcüsü    │
│                                            ├── /reports (+ /api/reports)│
│                                            │    └─ Rapor Kontrolcüsü    │
│                                            ├── /api/logs (GET, DELETE)  │
│                                            └── /api/docs/postman (GET)  │
│                                                       │                 │
│                                            Hata Yakalama Middleware     │
│                                                       ▼                 │
│                                          JSON Depolama Servisi          │
│                                     (Görevler JSON · İstek Logları JSON)│
└─────────────────────────────────────────────────────────────────────────┘
```

### REST API Uç Nokta Sözleşmesi

- **Zorunlu CRUD (Görev Modülü)**
  - `POST /tasks` — Yeni görev oluşturur (`201 Created` veya doğrulama hatasında `400 Bad Request`).
  - `GET /tasks` — Tüm görevleri listeler (`200 OK`).
  - `GET /tasks/:id` — Tekil görevin detayını getirir (`200 OK` veya `404 Not Found`).
  - `PUT /tasks/:id` ve `PATCH /tasks/:id` — Görevi tamamen veya kısmen günceller (`200 OK`, `400`, `404`).
  - `DELETE /tasks/:id` — Görevi siler (`200 OK` veya `404 Not Found`).
- **İsteğe Bağlı 01 — Gelişmiş API Özellikleri**
  - `GET /tasks?status=completed` — Duruma göre filtreleme (`pending`, `in_progress`, `completed`).
  - `GET /tasks?priority=high` — Önceliğe göre filtreleme (`low`, `medium`, `high`).
  - `GET /tasks/search?keyword=backend` — Başlık, açıklama, proje ve atanan kişide büyük/küçük harf duyarsız arama.
  - `GET /tasks/assignee/:name` — Belirli çalışana atanmış görevleri listeleme.
  - `GET /tasks?page=1&limit=10` — Sayfalama (`pagination` üst verisiyle birlikte).
  - `GET /tasks?sort=createdAt&order=desc` — `createdAt`, `updatedAt`, `dueDate`, `priority`, `title` alanlarına göre sıralama.
  - *(Filtreler, arama parametresi, sıralama ve sayfalama birlikte de çalışır.)*
- **İsteğe Bağlı 03 — Raporlama Servisleri**
  - `GET /reports/completed` — Tamamlanan görev sayısı ve görev kayıtları.
  - `GET /reports/pending` — Henüz tamamlanmayan (bekleyen ve devam eden) görev sayısı ve dağılımı.
  - `GET /reports/summary` — Toplam görev, durum/öncelik/proje/çalışan bazlı sayılar ve tamamlanma yüzdesi.
- **Yardımcı Servisler**
  - `GET /api/logs` ve `DELETE /api/logs` — Logger middleware tarafından kaydedilen son istekleri listeler veya temizler.
  - `GET /api/docs/postman` — Tüm zorunlu ve isteğe bağlı uç noktaları içeren hazır Postman v2.1 koleksiyonunu JSON olarak indirir.

### Veri Modelleri

- **Görev (`Task`)**: `id` (benzersiz kimlik), `title` (metin, zorunlu), `description` (metin, zorunlu), `status` (`pending` | `in_progress` | `completed`), `priority` (`low` | `medium` | `high`, zorunlu), `assignee` (atanan kişi, zorunlu), `project` (proje adı, varsayılan `"Genel"`), `dueDate` (isteğe bağlı teslim tarihi, ISO tarih), `createdAt` ve `updatedAt` (ISO zaman damgası).
- **İstek Kaydı (`RequestLog`)**: `id`, `method`, `endpoint`, `statusCode`, `durationMs`, `timestamp`.

### Etkileşimli Bileşen ve Durum Eşleşmesi

- **Görev Filtre Çubuğu → Görev Listesi**: Arama metni (gecikmeli), durum/öncelik/proje/kişi seçimleri, sıralama ve sayfa değişimi doğrudan `GET /tasks` veya `GET /tasks/search` uç noktasını çağırır; yükleme iskeletlerini, sayfalama bilgisini ve boş durum ekranını günceller.
- **Yeni Görev / Düzenle Modalı → Validation & Kayıt**: Form gönderimi `POST /tasks` veya `PUT /tasks/:id` isteği yapar. Sunucudan `400` doğrulama hatası dönerse ilgili alanların altında Türkçe hata mesajları gösterilir; başarılı olduğunda modal kapanır, liste ve rapor verileri yenilenir, kısa bildirim gösterilir.
- **Detay Çekmecesi & Hızlı Durum Değişimi**: Seçilen görev `GET /tasks/:id` ile yüklenir; durum/öncelik güncellemeleri `PATCH /tasks/:id`, silme onayı `DELETE /tasks/:id` üzerinden işlenir.
- **API Test Konsolu**: Hazır şablona tıklandığında metot, URL ve örnek JSON gövdesi doldurulur; **İsteği Gönder** gerçek `fetch` çağrısı yapar, hatalı JSON gövdesini göndermeden önce uyarır ve gelen yanıtı kod/süre/gövde olarak gösterir. Mutasyon içeren bir test başarılı olduğunda diğer sekmelerdeki görev/rapor/log verileri de güncel kalır.
- **Tema Geçişi**: Kenar çubuğundaki düğme kök belge sınıfını ve yerel tercihi eşzamanlı günceller.

### Temel Güvenlik ve Sağlamlık Önlemleri

- **Katı Sunucu Tarafı Doğrulama**: Tüm görev oluşturma ve güncelleme gövdeleri tip, uzunluk ve izinli değer (`status`, `priority`) kontrolünden geçirilir; hatalı JSON biçimi gönderildiğinde sunucu çökmek yerine düzenli `400 Bad Request` JSON yanıtı verir.
- **Güvenli Dosya Erişimi ve Sınırlı Yük**: Yerel JSON dosyaları yalnızca sunucunun sabit veri dizini içinde normalleştirilmiş yollarla okunup yazılır ve kullanıcı girdisiyle dosya yolu oluşturulmaz; istek gövdesi boyutu sınırlandırılır.
- **Güvenli Arayüz Çıktısı**: Tüm görev içerikleri, hata mesajları ve API yanıtları ham HTML enjeksiyonu olmadan React'in güvenli metin bağlamalarıyla görüntülenir.

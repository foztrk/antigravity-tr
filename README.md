# 🇹🇷 Google Antigravity & Antigravity IDE Türkçe Dil Paketi
### Independent Turkish localization for Google Antigravity on Windows

<div align="center">

[![GitHub License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Tested On](https://img.shields.io/badge/Antigravity%20Desktop-v2.40.0%20verified-purple.svg)](#doğrulanmış-kapsam)
[![Tests Passing](https://img.shields.io/badge/Tests-71%2F71%20Passing-brightgreen.svg)](test/)
[![Platform](https://img.shields.io/badge/Platform-Windows-lightgrey.svg)](#kurulum)
[![GitHub stars](https://img.shields.io/github/stars/foztrk/antigravity-tr?style=social)](https://github.com/foztrk/antigravity-tr)

[⭐ **Yıldız Ver (Star)**](https://github.com/foztrk/antigravity-tr) •
[💬 **Geri Bildirim / Hata Bildir**](https://github.com/foztrk/antigravity-tr/issues) •
[📥 **Sürümler (Releases)**](https://github.com/foztrk/antigravity-tr/releases)

</div>

---

> [!TIP]
> 🌟 **Bu projeyi faydalı bulduysanız ve Antigravity'yi Türkçe kullanmaktan memnunsanız, sağ üst köşeden projeye bir Yıldız (Star ⭐) vererek destek olabilirsiniz!**
> Projeye yıldız vermeniz, çalışmanın ve Türkçe arayüz talebinin görünürlüğüne katkı sağlar.

Google Antigravity Desktop ve Antigravity IDE için topluluk tarafından geliştirilen kapsamlı Türkçe yerelleştirme araçları. Google'ın resmi ürünü veya resmi dil paketi değildir.

Mevcut IDE çevirileri, ayar sözlükleri ve Türkçe asistan kuralları korunmuştur. **Yayımlanmış son sürüm v1.0.33, Desktop 2.31.0 içindir. Güncel kaynak v1.0.34, doğrulanmış Desktop sürümlerini 2.40.0'a kadar genişletir.**


## English overview

Antigravity TR is an independent, open-source Turkish UI patch maintained by [Faruk Öztürk (@foztrk)](https://github.com/foztrk). It translates recognized interface labels in Antigravity Desktop on Windows, including menus, settings, permission dialogs, review panels, and dynamic status messages.

**Latest published release: v1.0.33 · Desktop 2.31.0. Current source: v1.0.34 · verified through Desktop 2.40.0 · 71 automated tests.** The installer backs up the application archive and supports restoration. Tests cover translation behavior, repeated installation, and preservation of controls and user content. They do not establish complete visual coverage of every screen.

This project is **not affiliated with or endorsed by Google**. It modifies local application resources and needs compatibility checks after updates. The latest release validates Desktop; the retained IDE installer has a separate, broader scope described below.

## İndir / Download

[**Download the latest Windows patch / Son Windows yamasını indir**](https://github.com/foztrk/antigravity-tr/releases/latest)

Open the latest release and download the named patch ZIP plus its SHA256SUMS file. Extract the ZIP, install Node.js 22.12 or later with npm, close Antigravity, and run `Kurulum.bat` or `install.ps1`. Turkish installation and rollback instructions follow below.

Son sürüm sayfasından yama ZIP’ini indirin; GitHub’ın otomatik kaynak ZIP’iyle karıştırmayın. SHA256SUMS dosyası indirme bütünlüğünü kontrol etmek içindir. Güncel kaynak kodundaki uyumluluk, yayımlanmış son sürümden daha ileride olabilir; sürüm ve kaynak durumu yukarıda ayrı ayrı belirtilir.

## Çeviri örnekleri / Translation examples

![Examples of interface labels before and after Turkish localization](docs/translation-examples.svg)

Bu görsel gerçek uygulama ekran görüntüsü değil, sözlükteki çevirilerden hazırlanmış bir karşılaştırmadır. / This is a comparison of translation entries, not an application screenshot.

## Katkı ve iletişim / Contribute & contact

- **Users:** report missing labels with the Desktop version and a screenshot in [Issues](https://github.com/foztrk/antigravity-tr/issues). Hide account details and private conversation content.
- **Contributors:** see [CONTRIBUTING.md](CONTRIBUTING.md) for translation and testing guidance.
- **Antigravity team:** I would welcome guidance on supported localization contributions and would be happy to share translation resources and help test an official Turkish interface. Contact me through a [GitHub issue](https://github.com/foztrk/antigravity-tr/issues) or my [profile](https://github.com/foztrk).

## Doğrulanmış kapsam

- Windows, kullanıcı dizinine kurulmuş **Antigravity Desktop 2.17.0, 2.18.1, 2.19.1, 2.21.1, 2.22.0, 2.23.0, 2.23.1, 2.24.0, 2.25.0, 2.26.0, 2.27.0, 2.28.0, 2.28.1, 2.28.2, 2.29.0, 2.30.0, 2.31.0, 2.31.2, 2.32.1, 2.32.2, 2.33.0, 2.34.0, 2.35.1, 2.35.2, 2.36.0, 2.37.0, 2.38.0, 2.39.0 ve 2.40.0**.

- Node.js **22.12 veya üstü** ve npm.
- Desktop menüleri, sözlükteki düğmeler, ayar metinleri ve araç ipuçları.
- Masaüstü uygulamasının açılması gerçek kullanıcı tarafından doğrulandı.
- DOM çevirisi, tekrar kurulum, arşivdeki diğer dosyaların korunması ve yedekten geri dönüş **71 otomatik testle** denetlenir.

IDE için mevcut kapsamlı kurucu korunmuştur; bu düzeltmede IDE'ye yeniden yama uygulanmadı. Her ekranın ve her yeni sürümün bütünüyle Türkçe olduğu iddia edilmez. macOS ve Linux bu dağıtımın desteklenen hedefleri değildir. Desktop kurucusu bilinmeyen uygulama sürümüne yazmayı reddeder.

## Kurulum

Kaynak veya sürüm ZIP dosyasını bir klasöre çıkarın. Antigravity pencerelerini tamamen kapatın; kurucu çalışan uygulamaya yazmaz. Node.js **22.12 veya üstü** ve npm kurulu olmalıdır.

### En kolay Windows kurulumu

1. Çıkardığınız klasörde `Kurulum.bat` dosyasına çift tıklayın.
2. Kurucu bağımlılıkları kilit dosyasına göre kurar, Desktop paketini yedekler ve yamayı uygular.
3. Başarılı mesajından sonra Antigravity'yi yeniden açın.

`Kurulum.bat` yalnızca Desktop yamasını uygular; IDE'yi veya kullanıcı ayarlarını değiştirmez.

### PowerShell veya komut satırı

PowerShell kullanmak isterseniz aynı klasörde:

```powershell
.\install.ps1
```

Komut satırından doğrudan çalıştırmak için:

```powershell
npm ci --ignore-scripts
node bin/antigravity-tr.js install-desktop
```

npm üzerinde yayımlanmış bir paket varsayılmaz; `npx antigravity-tr` yerine bu yerel komutları kullanın.

### Desktop arayüzünü denetleme (Windows)

Yamayı kurduktan sonra Antigravity Desktop'tan tamamen çıkın. Depo dizininde `npm run audit:desktop` çalıştırın. Betik kurulu Desktop'ı geçici bir yerel CDP bağlantısıyla başlatır. Gezinme sırasında mevcut profil kullanılır. Eklenti kataloğunun yüklenmesi için internet bağlantısı gerekir. Tarama bitince betiğin başlattığı uygulama kapanır.

- `npm run audit:desktop -- --quick` ayarları, menüleri ve kategorileri tarar. Katalogda bulunabilen CAD ve Stitch eklentilerinin ayrıntılarını ve alt sekmelerini açar. Stitch kenar çubuğunda görünüyorsa proje seçicisini de denetler. Aramada bulunamayan kartlar raporda `unavailable` alanında listelenir.
- `npm run audit:desktop -- --retry` son eksik tam taramadaki başarısız eklenti ayrıntılarını yeniden açar. Sonuçları ayrı bir `scratch/desktop-audit-retry.json` dosyasına kaydeder.
- `--attach` yerel CDP ile zaten başlatılmış bir Desktop oturumuna bağlanır. Açık sayfayı değiştirir ve uygulamayı kapatmaz. Kaydedilmemiş taslak bulunan oturumlarda kullanmayın.
- Raporlar `scratch/desktop-audit.json` ve `scratch/desktop-audit-quick.json` altında yerel kalır. Eksik tarama `.partial` uzantısıyla kaydedilir ve sıfırdan farklı çıkış kodu verir. Önceki başarılı tarama korunur.
- `pages` taranan alanları ve kaydırma adımlarını, `failed` açılamayan alanları, `candidates` olası İngilizce metinleri, `added` ve `removed` önceki başarılı rapora göre farkları gösterir. Ürün adları ve İngilizce belgeler de aday olabilir. Raporu paylaşmadan önce inceleyin.
- `probes` çalışan çeviriciye verilen örnek etiketlerin sonuçlarıdır. Gerçek bir ajan görevi başlatılmaz. Tarama çeviri sözlüğünü kendiliğinden değiştirmez.

### Eklenti çevirisi denetimi (ileri kullanım)

`node bin/antigravity-tr.js audit-plugins rapor.json` kurulu eklentilerin açıklamalarını, örnek isteklerini ve incelenmiş beceri kaynaklarını denetler. Yeni/değişen beceri kaynakları ve incelenmemiş/değişmiş README dosyaları dosya ve alan adıyla raporlanır; eksik varsa çıkış kodu 2 olur. Desktop kurulumu da denetim özetini gösterir. Rapor eklenti açıklama metinlerini içerebilir; paylaşmadan önce inceleyin.

Wix README çevirisi yalnızca eklenti ayrıntı panelinde uygulanır. Eklentilerin özgün SKILL.md, README, komut, kod ve bağlantı hedefleri değiştirilmez. Yeni metinler otomatik veya tahminî çevrilmez; kaynak değişince çeviri yeniden incelenmelidir. Android CLI, Data Agent Kit ve Modern Web Guidance README içerikleri henüz bu kapsama alınmadı ve denetimde ayrıca raporlanır.

### Eski yamadan sonra siyah ekran

Yalnızca bilinen V2 çeviri döngüsünü düzeltmek için:

```powershell
node bin/antigravity-tr.js repair-desktop
```

Bu komut mevcut çevirileri koruyarak sadece `dist/preload.js` içindeki hatalı koşulu değiştirir.

### IDE ve Desktop kapsamlı kurulum

Önceki projenin IDE dil paketi, özel bileşenler, eklenti açıklamaları ve `GEMINI.md` Türkçe iletişim kurallarını uygulayan komutu:

```powershell
node bin/antigravity-tr.js install
```

Bu geniş kapsamlı komut IDE, Desktop, bazı VS Code eklentileri ve kullanıcı dil ayarlarına da yazar. İki uygulamayı da kapatın. IDE güncellemelerinde mevcut `.bak` yedeklerinin eski sürümden kalabileceğini kontrol edin; geniş kurucu için sürümler arası güvenilirlik henüz doğrulanmadı. Yalnızca Desktop düzeltmesi gerekiyorsa `install-desktop` kullanın.

## Yedekleme ve geri alma

Desktop işlemleri, değiştirmeden önce paket yanında benzersiz `app.asar.backup-...` yedeği oluşturur. Sonuçta yedek yolu yazdırılır. Yeni arşivde tüm dosyaların içeriği doğrulanır; değişiklik kapsamı dışındaki paket içeriği ve paket dışı dosyaların türü korunur. Sohbet verileri yama paketine dahil edilmez.

En kolay geri alma için Antigravity'yi kapatıp `GeriAl.bat` dosyasına çift tıklayın. PowerShell alternatifi:

```powershell
.\restore.ps1
```

Belirli bir yedek dosyasını seçmek için:

```powershell
node bin/antigravity-tr.js restore-desktop "C:\...\resources\app.asar.backup-..."
```

Yol verilmezse varsa eski `app.asar.bak`, yoksa en eski yeni yedek seçilir. Geri alma, uygulama sürümü farklıysa veya dosya bütünlüğü doğrulanamazsa durur. Geri alma öncesindeki durum da ayrıca yedeklenir. Eski hatalı yamayı içeren bir yedek seçerseniz siyah ekran geri gelebilir; bu durumda `repair-desktop` kullanılabilir.

`node bin/antigravity-tr.js restore` önceki geniş IDE geri alma akışıdır; eklentiler ve kullanıcı ayarlarının tamamı için birebir durum geri yükleme garantisi verilmez.

## Çeviriye katkı

- Desktop sözlüğü: `scripts/desktop_full_dictionary.json`.
- IDE arayüz kuralları: `locales/tr.json`.
- IDE ayar sözlüğü: `src/settings_dictionary.js`.
- Türkçe asistan yönergeleri: `rules/GEMINI.md`.

Çeviriler yalnızca görünür etiketleri hedeflemelidir; teknik ayar değerlerini, model kimliklerini veya kullanıcı içeriklerini değiştirmeyin. Metin düğümlerindeki eşleşmeler tam metin üzerinden yapılır. Kod/editör alanları ve tanınan mesaj alanları atlanır; yeni arayüz sürümlerinde bu seçicilerin tekrar kontrol edilmesi gerekir.

```powershell
npm ci --ignore-scripts
npm test
```

Testler kurulu Antigravity dosyalarına yazmaz; geçici örnek arşivler ve DOM ortamı kullanır. Ayrıntılar: [CONTRIBUTING.md](CONTRIBUTING.md).

## Dağıtım

GitHub kaynak paketi; yama kaynakları, sözlükler, testler ve belgeleri içerir. Antigravity uygulamasının kendisi, `app.asar`, kullanıcı konuşmaları, `.memory`, yerel deneme çıktıları ve orijinal uygulama bundle'ları dağıtıma dahil edilmez. Yerel geliştirme deposunun eski geçmişini incelemeden doğrudan herkese açık depoya göndermeyin; temiz kaynak paketini kullanın.

Projenin kendi kaynak kodu [MIT](LICENSE) lisanslıdır. Antigravity, Google ve üçüncü taraf bileşenlerinin hakları kendi sahiplerine aittir.

## Sürüm geçmişi

Önceki sürümlerin ayrıntıları ve doğrulama notları için [CHANGELOG.md](CHANGELOG.md) dosyasına bakın.

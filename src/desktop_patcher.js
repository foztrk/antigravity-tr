/** Antigravity Desktop Turkish patch. Existing dictionaries are preserved. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { translateDynamic } = require('./desktop_dynamic');
const { loadSharedTranslations } = require('./translation_dictionary');
const { translateUiProperties } = require('./scanner');
const { rewriteArchive, restoreArchive } = require('./desktop_archive');

function translateStitchPicker() {
  const labels = new Map([
    ['Open a project', 'Proje Aç'], ['New project', 'Yeni Proje'],
    ['This Year', 'Bu Yıl'], ['Last Year', 'Geçen Yıl'], ['Today', 'Bugün'],
    ['Yesterday', 'Dün'], ['This Week', 'Bu Hafta'], ['Last Week', 'Geçen Hafta'],
    ['This Month', 'Bu Ay'], ['Last Month', 'Geçen Ay'], ['Older', 'Daha Eski']
  ]);
  function refresh() {
    const input = document.querySelector('input[placeholder="Search projects"]');
    if (input) input.placeholder = 'Projelerde ara';
    for (const el of document.querySelectorAll('h1, h1 + button, .text-label-md.text-secondary, span.flex.items-center > span, .flex.items-center.gap-1 > span')) {
      for (const node of el.childNodes) {
        if (node.nodeType !== 3) continue;
        const text = node.data.trim();
        if (labels.has(text)) node.data = node.data.replace(text, labels.get(text));
        else if (el.tagName === 'SPAN' && /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{1,2}, \d{4}$/.test(text)) {
          node.data = new Date(text).toLocaleDateString('tr-TR', {day:'numeric', month:'short', year:'numeric'});
        }
      }
    }
  }
  refresh();
  new MutationObserver(refresh).observe(document.body, {childList:true, subtree:true, characterData:true});
}

function watchStitchPicker(contents, script) {
  contents.on('did-frame-finish-load', (_event, main, processId, routingId) => {
    if (main || !/^http:\/\/127\.0\.0\.1:\d+\/view\/mcp-app%2Fstitch_StitchMCP%2Fproject_open(?:[?#]|$)/i.test(contents.getURL())) return;
    const frame = require('electron').webFrameMain.fromId(processId, routingId);
    if (frame && /^blob:https:\/\/[a-z0-9-]+\.scf\.usercontent\.goog\//.test(frame.url)) {
      frame.executeJavaScript(script).catch(() => {});
    }
  });
}


function loadDesktopTranslations() {
  const dictionary = require('../scripts/desktop_full_dictionary.json');
  return { ...loadSharedTranslations(), ...dictionary };
}

function transformDesktopSources(input) {
  const sources = new Map(input);
  const fileName = name => 'dist/' + name;
  const updaterPath = fileName('updater.js');
  if (sources.has(updaterPath)) {
    sources.set(updaterPath, sources.get(updaterPath)
      .replace(/'Check for Updates'/g, "'Güncellemeleri Denetle'")
      .replace(/'No updates available'/g, "'Yeni güncelleme yok'"));
  }
  const notificationPath = fileName('ipcHandlers.js');
  if (sources.has(notificationPath)) {
    sources.set(notificationPath, sources.get(notificationPath)
      .replace('title: options.title,', "title: options.title === 'Action requires your attention' ? 'İşlem için müdahaleniz gerekiyor' : options.title,")
      .replace("body: options.body === 'The agent is waiting for your input.' ? 'Ajan sizden giriş bekliyor.' : options.body,", "body: options.body === 'The agent is waiting for your input.' ? 'Ajan sizden giriş bekliyor.' : typeof options.body === 'string' && options.body.startsWith('Agent finished: ') ? 'Ajan tamamladı: ' + options.body.slice('Agent finished: '.length) : options.body,")
      .replace('body: options.body,', "body: options.body === 'The agent is waiting for your input.' ? 'Ajan sizden giriş bekliyor.' : typeof options.body === 'string' && options.body.startsWith('Agent finished: ') ? 'Ajan tamamladı: ' + options.body.slice('Agent finished: '.length) : options.body,"));
  }
  // 3. loadingOverlay.js Yamalama
  const loadingPath = fileName('loadingOverlay.js');
  if (sources.has(loadingPath)) {
    let c = sources.get(loadingPath);
    c = c.replace('Loading Antigravity', 'Antigravity Yükleniyor...');
    sources.set(loadingPath, c);
  }

  // 4. provisionSplash.js Yamalama
  const splashPath = fileName('provisionSplash.js');
  if (sources.has(splashPath)) {
    let c = sources.get(splashPath);
    c = c.replace('Setting up WSL:', 'WSL Yapılandırılıyor:');
    sources.set(splashPath, c);
  }

  // 5. tray.js ve main.js Yamalama
  const trayPath = fileName('tray.js');
  if (sources.has(trayPath)) {
    let c = sources.get(trayPath);
    c = c.replace('No agents running', 'Çalışan ajan yok').replace('Quit', 'Çıkış');
    c = c.replace(
      "(count > 0 ? `${count}` : 'No') +\n                    ' agent' +\n                    (count === 1 ? '' : 's') +\n                    ' running'",
      "(count > 0 ? `${count} ajan çalışıyor` : 'Çalışan ajan yok')"
    );
    sources.set(trayPath, c);
  }

  const mainPath = fileName('main.js');
  if (sources.has(mainPath)) {
    let c = sources.get(mainPath);
    c = c.replace("'No agents running'", "'Çalışan ajan yok'")
         .replace(/'Quit'/g, "'Çıkış'")
         .replace(/'New Window'/g, "'Yeni Pencere'")
         .replace('`Open ${electron_1.app.getName()}`', '`Antigravity’yi Aç`');
    const created = "electron_1.app.on('web-contents-created', (_event, contents) => {";
    if (!c.includes('function watchStitchPicker(')) {
      const picker = JSON.stringify('(' + translateStitchPicker.toString() + ')()');
      c = c.replace(created, () => created + '\n    (' + watchStitchPicker.toString() + ')(contents, ' + picker + ');');
    }
    sources.set(mainPath, c);
  }

  // 6. menu.js Yamalama
  const menuPath = fileName('menu.js');
  if (sources.has(menuPath)) {
    let c = sources.get(menuPath);
    if (c.trimStart().startsWith('function menuToTemplate(menu)')) {
      const originalStart = c.indexOf('"use strict";');
      if (originalStart < 0 || !c.slice(0, originalStart).includes('function rebuildLocalizedMenu(menu)')) {
        throw new Error('Eski menü yamasının sınırları doğrulanamadı.');
      }
      c = c.slice(originalStart);
    }

    c = c.replace(/'New Window'/g, "'Yeni Pencere'")
         .replace(/'Connect to WSL'/g, "'WSL\\'ye Bağlan'")
         .replace(/'Reopen Locally'/g, "'Yerel Olarak Yeniden Aç'")
         .replace(/'Docs'/g, "'Belgeler'")
         .replace(/'Check for Updates'/g, "'Güncellemeleri Denetle'");

    const rebuildCode = `
function menuToTemplate(menu) {
  if (!menu || !menu.items) return [];
  const menuMap = {
    'File': 'Dosya', 'Edit': 'Düzenle', 'View': 'Görünüm', 'Window': 'Pencere', 'Help': 'Yardım',
    'Undo': 'Geri Al', 'Redo': 'Yinele', 'Cut': 'Kes', 'Copy': 'Kopyala', 'Paste': 'Yapıştır',
    'Select All': 'Tümünü Seç', 'Reload': 'Yeniden Yükle', 'Force Reload': 'Zorla Yeniden Yükle',
    'Toggle Full Screen': 'Tam Ekranı Aç/Kapat', 'Actual Size': 'Gerçek Boyut',
    'Zoom In': 'Yakınlaştır', 'Zoom Out': 'Uzaklaştır', 'Minimize': 'Simge Durumuna Küçült',
    'Zoom': 'Büyüt', 'Close': 'Kapat',
    'New Conversation': 'Yeni Konuşma', 'Create Project': 'Proje Oluştur',
    'Command Palette': 'Komut Paleti', 'New Window': 'Yeni Pencere',
    'Quit': 'Çıkış', 'Docs': 'Belgeler', 'Check for Updates': 'Güncellemeleri Denetle',
    'Connect to WSL': "WSL'ye Bağlan", 'Reopen Locally': 'Yerel Olarak Yeniden Aç',
    'Split': 'Böl', 'Archive': 'Arşivle', 'Rename': 'Yeniden Adlandır',
    'Remote Control': 'Uzaktan Kontrol', 'Terminal': 'Terminal'
  };

  return menu.items.map(item => {
    const label = menuMap[item.label] || item.label;
    const opts = {
      label: label,
      type: item.type,
      role: item.role,
      accelerator: item.accelerator,
      click: item.click,
      enabled: item.enabled,
      visible: item.visible,
      checked: item.checked,
      id: item.id
    };
    if (item.submenu) {
      opts.submenu = menuToTemplate(item.submenu);
    }
    return opts;
  });
}

function rebuildLocalizedMenu(menu) {
  if (!menu) return menu;
  try {
    const template = menuToTemplate(menu);
    return electron_1.Menu.buildFromTemplate(template);
  } catch (e) {
    return menu;
  }
}
`;

    c = rebuildCode + '\n' + c;

    c = c.replace(
      'const submenuItem = appMenu.items.find((item) => item.label === submenuLabel);',
      "const submenuItem = appMenu.items.find((item) => item.label === submenuLabel || item.label === ({'File':'Dosya','Help':'Yardım','View':'Görünüm','Window':'Pencere','Edit':'Düzenle'}[submenuLabel] || submenuLabel));"
    );

    c = c.replace(
      /electron_1\.Menu\.setApplicationMenu\(menu\);/g,
      'electron_1.Menu.setApplicationMenu(rebuildLocalizedMenu(menu));'
    );

    sources.set(menuPath, c);
  }

  const ipcPath = fileName('ipcHandlers.js');
  if (sources.has(ipcPath)) {
    let content = sources.get(ipcPath);
    content = content.replace(/\n    \/\/ ANTIGRAVITY_TR_NATIVE_CONTEXT\n    const labels = [^\n]+;\n    items = items\.map\(item => \([^\n]*?\}\)\);/, '');
    if (!content.includes('// ANTIGRAVITY_TR_NATIVE_CONTEXT')) {
      const anchor = 'function buildContextMenuTemplate(items, onSelect) {';
      if (!content.includes(anchor)) throw new Error('Yerel sağ tık menüsü yapısı doğrulanamadı.');
      const labels = loadDesktopTranslations();
      content = content.replace(anchor, () => anchor + '\n    // ANTIGRAVITY_TR_NATIVE_CONTEXT\n    const labels = ' + JSON.stringify(labels) + ';\n    items = items.map(item => ({ ...item, label: Object.prototype.hasOwnProperty.call(labels, item.label) ? labels[item.label] : item.label }));');
    }
    sources.set(ipcPath, content);
  }

  // 7. preload.js Yamalama
  const preloadPath = fileName('preload.js');
  if (sources.has(preloadPath)) {
    const dictionary = loadDesktopTranslations();

    Object.assign(dictionary, {
      "File": "Dosya",
      "View": "Görünüm",
      "Window": "Pencere",
      "Help": "Yardım",
      "Open IDE": "IDE'yi Aç",
      "Open Antigravity IDE": "Antigravity IDE'yi Aç",
      "Create Project": "Proje Oluştur",
      "Command Palette": "Komut Paleti",
      "Rename": "Yeniden Adlandır",
      "Unpin": "Sabitlemeyi Kaldır",
      "Archive": "Arşivle",
      "Remote Control": "Uzaktan Kontrol",
      "Split": "Böl",
      "Terminal": "Terminal",
      "Model": "Model",
      "Fast": "Hızlı",
      "Slow": "Yavaş",
      "Medium": "Orta",
      "Low": "Düşük",
      "High": "Yüksek",
      "Extra": "Ekstra",
      "Max": "Maks",
      "New": "Yeni",
      "Notice": "Bilgilendirme",
      "Unavailable": "Kullanılamıyor",
      "Best of N Models": "En İyi N Model",
      "No models available": "Kullanılabilir model yok",
      "No Project": "Proje Yok",
      "Ask anything, @ to mention, / for actions": "Bir şey sorun, @ ile bahsedin, / ile eylemler",
      "Ask anything, @ to mention": "Bir şey sorun, @ ile bahsedin",
      "On": "Açık",
      "Off": "Kapalı",
      "View Usage": "Kullanımı Görüntüle",
      "View usage": "Kullanımı Görüntüle",
      "View plans": "Planları Görüntüle",
      "This account is ineligible for higher rate limits through a Google AI plan at this time.": "Bu hesap şu anda bir Google AI planı aracılığıyla daha yüksek istek limitleri için uygun değildir."
    });

    let preloadContent = sources.get(preloadPath);

    const translatorScript = `
// ═══════════════════════════════════════════════════════════════════
// ANTIGRAVITY DESKTOP TÜRKÇE CANLI ARAYÜZ ÇEVİRMENİ (V2)
// ═══════════════════════════════════════════════════════════════════
(function() {
  const dictionary = ${JSON.stringify(dictionary, null, 2)};
  const partnerReadmes = ${JSON.stringify(require('../scripts/desktop_partner_readmes.json'))};
  const pluginReadmeDictionary = ${JSON.stringify(require('../scripts/desktop_plugin_readme_dictionary.json'))};
  const translateDynamic = ${translateDynamic.toString()};
  const translatedTextParts = new WeakMap();

  function translateTextNode(node) {
    if (!node || node.nodeType !== 3) return;
    const parent = node.parentElement;
    if (!parent) return;
    const tag = parent.tagName ? parent.tagName.toLowerCase() : '';
    if (tag === 'script' || tag === 'style' || tag === 'pre' || tag === 'code') return;
    if (parent.isContentEditable) return;
    if (parent.closest && parent.closest('script,style,pre,code,textarea,input,.monaco-editor,[data-antigravity-tr-ignore]')) return;
    // Choice labels can contain inline Markdown. Leave the answer and inline code intact.
    if (node.nodeValue.includes('(Recommended)') && parent.closest('[data-testid="ask-question-option-text"],[data-testid="ask-question-entry-readonly"],[data-testid="ask-question-option-hover-card"]')) {
      node.nodeValue = node.nodeValue.replace(/^(\\s*)\\(Recommended\\)/, '$1(Önerilen)');
      return;
    }
    if (parent.closest('#plugin-detail-tabpanel [data-markdown-root]')) {
      const line = node.nodeValue.trim();
      if (line.startsWith('Design, iterate visually, and ship frontend code with Google Stitch') && dictionary[line]) {
        node.nodeValue = node.nodeValue.replace(line, () => dictionary[line]);
        return;
      }
    }
    const pluginReadme = parent.closest('#plugin-detail-tabpanel section[aria-label="Readme"] [data-markdown-root]');
    if (parent.closest('.markdown,[data-markdown-root],[data-message-author-role]') && !pluginReadme && !parent.closest('[data-testid=nux-card],[role=tooltip],[data-testid=code-block-preview-button],[data-testid=code-block-raw-button]')) return;
    const heading = pluginReadme?.querySelector('h1')?.textContent.trim();
    const textDictionary = !pluginReadme ? dictionary : heading === 'Wix' ? pluginReadmeDictionary :
      ['Blender Plugin', 'DeepJudge for Antigravity', 'Clarivate IPOne for Antigravity'].some(key => key === heading || partnerReadmes[key] === heading) ? partnerReadmes : {};

    // Markdown links can render their final letter in a separate span.
    if (textDictionary === partnerReadmes && /^[rs]$/.test(node.nodeValue) &&
        /^(official Blender Lab MCP serve|Blender Lab MCP add-on instruction|resmî Blender Lab MCP sunucusu|Blender Lab MCP eklentisi yönergelerini)/.test(parent.closest('a')?.textContent || '')) {
      node.nodeValue = '';
      return;
    }
    const val = node.nodeValue;
    if (!val) return;
    const trimmed = val.trim();
    if (!trimmed) return;
    if (parent.closest('[data-testid=plugin-detail]')) {
      const signedIn = /^Signed in as (.+)\\. To use another account, add it in the$/.exec(trimmed);
      if (signedIn) {
        node.nodeValue = val.replace(trimmed, () => signedIn[1] + ' hesabıyla oturum açtınız. Başka bir hesap kullanmak için');
        return;
      }
      const prefix = /^(Used for|Domains): (.+)$/.exec(trimmed);
      if (prefix) {
        node.nodeValue = val.replace(trimmed, () => (prefix[1] === 'Domains' ? 'Alan adları: ' : 'Kullanıldığı araçlar: ') + prefix[2]);
        return;
      }
    }
    if (/^to use Gemini models at API pricing for chats on this computer\.?$/.test(trimmed)) {
      const prefix = node.previousSibling?.previousSibling;
      if (prefix?.nodeType === 3 && /^(Add|Ekle)$/.test(prefix.nodeValue.trim())) {
        prefix.nodeValue = '';
      }
      node.nodeValue = val.replace(trimmed, 'eklendiğinde bu bilgisayardaki sohbetlerde Gemini modellerini API fiyatlandırmasıyla kullanabilirsiniz.');
      return;
    }
    if (parent.closest('[data-testid="customizations-marketplace"]')) {
      const catalogDescriptions = [
        [
          "Build and manage Whenever workflow automations",
          "Whenever iş akışı otomasyonlarını oluşturun ve yönetin."
        ],
        [
          "Draft client-ready legal documents through natural",
          "Doğal dil kullanarak müşterilere sunulabilecek hukuki belgeler hazırlayın."
        ],
        [
          "General guidance for licensed professionals facing lic",
          "Mesleki lisansla ilgili sorunlar yaşayan uzmanlara genel rehberlik sağlar."
        ],
        [
          "Legal research over national and EU law for lawyers",
          "Avukatlar için ulusal hukuk ve Avrupa Birliği hukuku araştırması."
        ],
        [
          "Work with your Ideals virtual data rooms",
          "Ideals sanal veri odalarınızdaki belgeleri bulun ve inceleyin."
        ],
        [
          "Research and note up New Zealand case law and legis",
          "Yeni Zelanda içtihatlarını ve mevzuatını araştırın, ilgili kararlara yapılan atıfları inceleyin."
        ],
        [
          "Antigravity CLI plugin for Sinch: Conversation API",
          "Sinch Conversation API için Antigravity CLI eklentisi."
        ],
        [
          "Ask questions across your contracts and get answers",
          "Sözleşmeleriniz hakkında sorular sorun ve yanıt alın."
        ],
        [
          "Reliable Polish, Lithuanian and EU legal sources",
          "Polonya, Litvanya ve Avrupa Birliği’nin güvenilir hukuk kaynaklarına erişin."
        ]
      ];
      const catalogDescription = catalogDescriptions.find(([prefix]) => trimmed.startsWith(prefix));
      if (catalogDescription) {
        node.nodeValue = val.replace(trimmed, catalogDescription[1]);
        return;
      }
      if (trimmed.startsWith('Search what LegalQuants members know about legal ')) {
        node.nodeValue = val.replace(trimmed, 'LegalQuants üyelerinin hukuki konulardaki bilgi ve deneyimlerini arayın.');
        return;
      }
      if (trimmed.startsWith('Search legislation, regulation, hearings and transcripts')) {
        node.nodeValue = val.replace(trimmed, 'Mevzuatı, düzenlemeleri, oturumları ve tutanakları arayın.');
        return;
      }
      const titles = { Science: 'Bilim', 'Science Overview': 'Bilime Genel Bakış', Genomics: 'Genomik',
        'Structural Biology': 'Yapısal Biyoloji', 'Scientific Literature': 'Bilimsel Literatür', Chemistry: 'Kimya', Robotics: 'Robotik' };
      if (Object.hasOwn(titles, trimmed)) {
        node.nodeValue = val.replace(trimmed, titles[trimmed]);
        return;
      }
    }
    if (parent.matches('span[data-screenshot-volatile="true"].min-w-4') && parent.closest('.select-none.cursor-pointer')) {
      const timestamp = /^(\\d+)(mo|d|h|m|s)$/.exec(trimmed);
      if (timestamp) {
        node.nodeValue = val.replace(trimmed, timestamp[1] + ' ' + ({mo:'ay',d:'gün',h:'sa',m:'dk',s:'sn'}[timestamp[2]]));
        return;
      }
    }

    // Match the complete React text run before translating standalone words such as "No".
    let first = node;
    while (first.previousSibling && first.previousSibling.nodeType === 3) first = first.previousSibling;
    const parts = [];
    for (let part = first; part && part.nodeType === 3; part = part.nextSibling) parts.push(part);
    if (parts.length > 1) {
      const originals = parts.map(part => {
        const previous = translatedTextParts.get(part);
        return previous && part.nodeValue === previous.translated ? previous.source : part.nodeValue;
      });
      const raw = originals.join('');
      const combined = raw.trim().replace(/\\s+/g, ' ');
      const combinedTranslation = Object.prototype.hasOwnProperty.call(textDictionary, combined) ? textDictionary[combined] : pluginReadme ? combined : translateDynamic(combined);
      if (combinedTranslation !== combined) {
        for (let i = 0; i < parts.length; i++) {
          const translated = i === 0 ? raw.replace(raw.trim(), combinedTranslation) : '';
          translatedTextParts.set(parts[i], { source: originals[i], translated });
          if (parts[i].nodeValue !== translated) parts[i].nodeValue = translated;
        }
        return;
      }
      for (let i = 0; i < parts.length; i++) {
        translatedTextParts.delete(parts[i]);
        if (parts[i].nodeValue !== originals[i]) parts[i].nodeValue = originals[i];
      }
    }
    const normalized = trimmed.replace(/\\s+/g, ' ');
    const translated = Object.prototype.hasOwnProperty.call(textDictionary, trimmed) ? textDictionary[trimmed] :
      Object.prototype.hasOwnProperty.call(textDictionary, normalized) ? textDictionary[normalized] : pluginReadme ? trimmed : translateDynamic(normalized);
    if (['Enter Queues after the turn', 'Alt+Enter Sends immediately', 'Alt+Enter On empty prompt, sends next in queue', 'Queues after the turn', 'Sends immediately', 'On empty prompt, sends next in queue'].includes(trimmed)) {
      parent.style.whiteSpace = 'normal';
      parent.style.overflowWrap = 'anywhere';
      parent.style.minWidth = '0';
    }
    if (translated !== trimmed) {
      node.nodeValue = val.replace(trimmed, translated);
    }
  }

  function translateAttributes(el) {
    if (!el || el.nodeType !== 1) return;
    if (el.placeholder && Object.prototype.hasOwnProperty.call(dictionary, el.placeholder.trim()) && dictionary[el.placeholder.trim()] !== el.placeholder) {
      el.placeholder = dictionary[el.placeholder.trim()];
    }
    if (el.title && Object.prototype.hasOwnProperty.call(dictionary, el.title.trim()) && dictionary[el.title.trim()] !== el.title) {
      el.title = dictionary[el.title.trim()];
    } else if (el.title && /^(?:\\d+ questions?$|Open Subagent: )/.test(el.title.trim())) {
      el.title = translateDynamic(el.title.trim());
    }
    const aria = el.getAttribute('aria-label');
    if (aria && Object.prototype.hasOwnProperty.call(dictionary, aria.trim()) && dictionary[aria.trim()] !== aria) {
      el.setAttribute('aria-label', dictionary[aria.trim()]);
    } else if (aria && aria.startsWith('Open Subagent: ')) {
      el.setAttribute('aria-label', translateDynamic(aria));
    } else if (aria && el.closest('[data-testid="customizations-marketplace"],[data-testid="plugin-detail"],[data-testid="workspace-customizations-view"]')) {
      const action = /^(Install|More actions for) (.+)$/.exec(aria);
      if (action) {
        const name = dictionary[action[2]] || action[2];
        el.setAttribute('aria-label', name + (action[1] === 'Install' ? ' eklentisini yükle' : ' için diğer işlemler'));
      }
    }
    const dataPh = el.getAttribute('data-placeholder');
    if (dataPh && Object.prototype.hasOwnProperty.call(dictionary, dataPh.trim()) && dictionary[dataPh.trim()] !== dataPh) {
      el.setAttribute('data-placeholder', dictionary[dataPh.trim()]);
    }
    const ariaPh = el.getAttribute('aria-placeholder');
    if (ariaPh && Object.prototype.hasOwnProperty.call(dictionary, ariaPh.trim()) && dictionary[ariaPh.trim()] !== ariaPh) {
      el.setAttribute('aria-placeholder', dictionary[ariaPh.trim()]);
    }
  }

  function translateTree(root) {
    if (!root) return;
    // The consent sentence can be split across inline elements before its policy links.
    if (root.querySelectorAll) {
      const candidates = Array.from(root.querySelectorAll('label,div,p,span')).reverse();
      for (const el of candidates) {
        if (el.closest('.markdown,[data-message-author-role],[data-antigravity-tr-ignore]')) continue;
        const link = el.querySelector('a');
        if (!link || !/^Yes, I agree to help improve Antigravity/.test(el.textContent.trim())) continue;
        const range = document.createRange();
        range.selectNodeContents(el);
        range.setEndBefore(link);
        const prefix = range.toString().replace(/\\s+/g, ' ').trim();
        if (!prefix.includes('Interactions data, subject to the')) continue;
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        const beforeLink = [];
        let part;
        while ((part = walker.nextNode())) {
          if (link.contains(part)) break;
          if (!part.parentElement.closest('button,input,a')) beforeLink.push(part);
        }
        if (beforeLink.length) {
          beforeLink[0].nodeValue = 'Evet, Google Antigravity Hizmet Şartları ve Google Gizlilik Politikası kapsamında Google’ın etkileşim verilerimi toplamasına ve kullanmasına izin vererek Antigravity’nin geliştirilmesine katkıda bulunmayı kabul ediyorum. İlgili koşullar: ';
          for (let i = 1; i < beforeLink.length; i++) beforeLink[i].nodeValue = '';
        }
      }
    }
    if (root.nodeType === 3) {
      translateTextNode(root);
      return;
    }
    if (root.nodeType === 1) {
      translateAttributes(root);
    }

    try {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
      let n;
      while ((n = walker.nextNode())) {
        translateTextNode(n);
      }
    } catch (e) {}

    if (root.querySelectorAll) {
      try {
        const els = root.querySelectorAll('[placeholder],[title],[aria-label],[data-placeholder],[aria-placeholder]');
        for (let i = 0; i < els.length; i++) {
          translateAttributes(els[i]);
        }
      } catch (e) {}
    }
  }

  function initTranslator() {
    if (document.body) {
      translateTree(document.body);
    }

    const options = { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label', 'data-placeholder', 'aria-placeholder'] };
    const observedRoot = document.documentElement || document.body;
    if (!observedRoot) return;
    const observer = new MutationObserver((mutations) => {
      observer.disconnect();
      try {
      for (let i = 0; i < mutations.length; i++) {
        const m = mutations[i];
        if (m.type === 'childList') {
          for (let j = 0; j < m.addedNodes.length; j++) {
            translateTree(m.addedNodes[j]);
          }
        } else if (m.type === 'characterData') {
          translateTextNode(m.target);
        } else if (m.type === 'attributes') {
          translateAttributes(m.target);
        }
      }
      } finally { observer.observe(observedRoot, options); }
    });
    observer.observe(observedRoot, options);
    window.addEventListener('pagehide', () => observer.disconnect(), { once: true });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initTranslator);
  } else {
    initTranslator();
  }
})();
`;

    const marker = 'ANTIGRAVITY DESKTOP TÜRKÇE CANLI ARAYÜZ ÇEVİRMENİ';
    const markerIndex = preloadContent.indexOf(marker);
    if (markerIndex >= 0) {
      const start = preloadContent.lastIndexOf('// ═', markerIndex);
      const end = preloadContent.indexOf('\n})();', markerIndex);
      if (start < 0 || end < 0 || preloadContent.slice(end + 6).trim()) {
        throw new Error('Eski çeviri katmanının sınırları doğrulanamadı.');
      }
      preloadContent = preloadContent.slice(0, start).trimEnd();
    }

    preloadContent = preloadContent.trimEnd() + '\n' + translatorScript;
    sources.set(preloadPath, preloadContent);
  }

  const dialogs = {
    'Connect a device': 'Cihaz bağla',
    'Select Download Folder': 'İndirme Klasörünü Seç',
    'Open workspace': 'Çalışma Alanını Aç',
    'Open workspaces': 'Çalışma Alanlarını Aç',
    'Folder is on the Windows filesystem': 'Klasör Windows dosya sisteminde',
    'WSL distro not found': 'WSL dağıtımı bulunamadı',
    'Confirm Quit': 'Çıkışı Onayla',
    'Are you sure you want to quit?': 'Çıkmak istediğinizden emin misiniz?',
    'There may be agents or background tasks running.': 'Ajanlar veya arka plan görevleri çalışıyor olabilir.',
    'Choose a Passkey': 'Geçiş Anahtarı Seç',
    'Sign in to ${rpLabel}': '${rpLabel} hesabında oturum aç',
    'Select a passkey account to continue:': 'Devam etmek için bir geçiş anahtarı hesabı seçin:',
    'Antigravity opened on Windows instead.': 'Antigravity Windows üzerinde açıldı.',
    'The WSL distro "${WSL_DISTRO}" is no longer installed.': '"${WSL_DISTRO}" WSL dağıtımı artık yüklü değil.'
  };
  for (const name of ['deviceChooser.js', 'webauthn.js', 'main.js', 'ipcHandlers.js']) {
    const key = fileName(name);
    if (sources.has(key)) sources.set(key, translateUiProperties(sources.get(key), dialogs));
  }
  const securityPath = fileName('webviewPopupSecurity.js');
  if (sources.has(securityPath)) {
    let source = sources.get(securityPath);
    const labels = {
      'Not secure': 'Güvenli Değil', '⚠ Not secure': '⚠ Güvenli Değil',
      'Connection info…': 'Bağlantı Bilgileri…', 'Connection info': 'Bağlantı Bilgileri',
      'Your connection to this site is not secure': 'Bu siteyle bağlantınız güvenli değil',
      'You should not enter any sensitive information on this site (for ': 'Bu siteye hassas bilgilerinizi (örneğin ',
      'example, passwords or credit cards), because it could be stolen by ': 'parolalarınızı veya kredi kartı bilgilerinizi) girmeyin. ',
      'attackers.': 'Saldırganlar bu bilgileri çalabilir.',
      'Connection is secure': 'Bağlantı güvenli',
      'Your information (for example, passwords or credit card numbers) is ': 'Parola veya kredi kartı numarası gibi bilgileriniz ',
      'private when it is sent to this site.': 'bu siteye gönderilirken gizli kalır.',
      'Connection security information is not available for this page': 'Bu sayfa için bağlantı güvenliği bilgisi yok',
      'Certificate is valid': 'Sertifika geçerli', 'Certificate details': 'Sertifika Ayrıntıları',
      'This page': 'Bu Sayfa', unknown: 'bilinmiyor'
    };
    for (const [from, to] of Object.entries(labels)) source = source.replaceAll("'" + from + "'", JSON.stringify(to));
    const fields = { Error: 'Hata', 'Issued to': 'Sertifika Sahibi', 'Issued by': 'Sertifika Veren Kuruluş',
      'Valid from': 'Geçerlilik Başlangıcı', 'Valid until': 'Geçerlilik Sonu', Protocol: 'Protokol' };
    for (const [from, to] of Object.entries(fields)) source = source.replaceAll('`' + from + ': ${', '`' + to + ': ${');
    sources.set(securityPath, source);
  }
  for (const [name, source] of sources) new vm.Script(source, { filename: name });
  return sources;
}

async function patchDesktopApp(paths) {
  try {
    const asar = await import('@electron/asar');
    const archive = path.join(paths.desktop.appPath, 'resources', 'app.asar');
    asar.uncacheAll();
    const version = JSON.parse(asar.extractFile(archive, 'package.json').toString()).version;
    if (!['2.17.0', '2.18.1', '2.19.1', '2.21.1', '2.22.0', '2.23.0', '2.23.1', '2.24.0', '2.25.0', '2.26.0', '2.27.0', '2.28.0', '2.28.1', '2.28.2', '2.29.0', '2.30.0', '2.31.0', '2.31.2', '2.32.1', '2.32.2', '2.33.0', '2.34.0', '2.35.1', '2.35.2', '2.36.0', '2.37.0', '2.38.0', '2.39.0', '2.40.0', '2.40.1', '2.41.1', '2.41.3', '2.42.0', '2.43.0', '2.43.1'].includes(version)) throw new Error(`Desktop ${version} henüz doğrulanmadı; desteklenen sürümler: 2.17.0, 2.18.1, 2.19.1, 2.21.1, 2.22.0, 2.23.0, 2.23.1, 2.24.0, 2.25.0, 2.26.0, 2.27.0, 2.28.0, 2.28.1, 2.28.2, 2.29.0, 2.30.0, 2.31.0, 2.31.2, 2.32.1, 2.32.2, 2.33.0, 2.34.0, 2.35.1, 2.35.2, 2.36.0, 2.37.0, 2.38.0, 2.39.0, 2.40.0, 2.40.1, 2.41.1, 2.41.3, 2.42.0, 2.43.0, 2.43.1.`);
    const names = ['loadingOverlay.js', 'provisionSplash.js', 'tray.js', 'menu.js', 'preload.js', 'main.js', 'ipcHandlers.js', 'updater.js'];
    const sources = new Map();
    for (const name of names) {
      const key = 'dist/' + name;
      sources.set(key, asar.extractFile(archive, path.normalize(key)).toString('utf8'));
    }
    const entries = new Set(asar.listPackage(archive).map(entry => entry.replace(/^[/\\]/, '').replaceAll('\\', '/')));
    for (const key of ['dist/deviceChooser.js', 'dist/webauthn.js', 'dist/webviewPopupSecurity.js']) {
      if (entries.has(key)) sources.set(key, asar.extractFile(archive, path.normalize(key)).toString('utf8'));
    }
    const next = transformDesktopSources(sources);
    const changes = new Map([...next].filter(([name, value]) => value !== sources.get(name)).map(([name, value]) => [name, Buffer.from(value)]));
    if (!changes.size) return { success: true, changedFiles: [], message: 'Yama zaten güncel.' };
    return await rewriteArchive(archive, changes);
  } catch (error) {
    return { success: false, reason: error.message };
  }
}

async function restoreDesktopApp(paths, selectedBackup) {
  const archive = path.join(paths.desktop.appPath, 'resources', 'app.asar');
  const backup = selectedBackup || (fs.existsSync(archive + '.bak') ? archive + '.bak' :
    fs.readdirSync(path.dirname(archive)).filter(n => /^app\.asar\.backup-\d+-[a-f0-9]+$/.test(n)).sort().map(n => path.join(path.dirname(archive), n))[0]);
  if (!backup) return { restored: false, reason: 'Yedek bulunamadı.' };
  try { return await restoreArchive(archive, path.resolve(backup)); }
  catch (error) { return { restored: false, reason: error.message }; }
}

module.exports = { patchDesktopApp, restoreDesktopApp, transformDesktopSources };

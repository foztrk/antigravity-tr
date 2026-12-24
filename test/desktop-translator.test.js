const { test } = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { transformDesktopSources } = require('../src/desktop_patcher');

function fixture() {
  return new Map([
    ['dist/preload.js', '"use strict";'],
    ['dist/menu.js', '"use strict"; const electron_1 = {}; const menu = {}; electron_1.Menu.setApplicationMenu(menu);'],
    ['dist/tray.js', 'const label = "No agents running";'],
    ['dist/loadingOverlay.js', 'const label = "Loading Antigravity";'],
    ['dist/provisionSplash.js', 'const label = "Setting up WSL:";']
  ]);
}

test('plugin README translates inline text while preserving links, code and user Markdown', async () => {
  const dom = new JSDOM(`<body><div id="plugin-detail-tabpanel"><section aria-label="Readme"><div data-markdown-root class="markdown"><h2>What you can do</h2><p>These skills target the new <a href="https://dev.wix.com/docs/wix-cli/guides/about-the-wix-cli">Wix CLI</a>. They don't generate legacy Velo or Corvid code.</p><p><strong>Build Wix app extensions:</strong> dashboard pages and modals, site widgets and plugins, backend APIs and events, service plugins (shipping, tax, discounts), embedded scripts, and data collections.</p><code>What you can do</code></div></section></div><article data-markdown-root><h2>What you can do</h2><p>Accounts</p></article><textarea>What you can do</textarea></body>`, { runScripts: 'outside-only' });
  try {
    const doc = dom.window.document;
    const heading = doc.createElement('h1');
    heading.textContent = 'Wix';
    doc.querySelector('[data-markdown-root]').prepend(heading);
    dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));
    await new Promise(resolve => dom.window.setTimeout(resolve, 20));
    const readme = doc.querySelector('section');
    assert.equal(readme.querySelector('h2').textContent, 'Yapabilecekleriniz');
    assert.match(readme.querySelector('p').textContent, /Eski Velo veya Corvid kodu üretmezler/);
    assert.equal(readme.querySelector('a').href, 'https://dev.wix.com/docs/wix-cli/guides/about-the-wix-cli');
    assert.equal(readme.querySelector('strong').textContent, 'Wix uygulama uzantıları geliştirin:');
    assert.equal(readme.querySelector('code').textContent, 'What you can do');
    assert.equal(doc.querySelector('article h2').textContent, 'What you can do');
    assert.equal(doc.querySelector('article p').textContent, 'Accounts');
    assert.equal(doc.querySelector('textarea').value, 'What you can do');
    const p = doc.createElement('p');
    p.textContent = 'Requirements';
    readme.querySelector('[data-markdown-root]').append(p);
    await new Promise(resolve => dom.window.setTimeout(resolve, 20));
    assert.equal(p.textContent, 'Gereksinimler');
  } finally { dom.window.close(); }
});

test('customization budget translates split React text nodes and copy tooltip', async () => {
  const dom = new JSDOM('<body><div id="budget"></div><button title="Copy Path">Copy Path</button></body>', { runScripts: 'outside-only' });
  try {
    const budget = dom.window.document.getElementById('budget');
    for (const value of ['1.148', ' / ', '20.000', ' tokens (', '5.7', '%)']) budget.append(dom.window.document.createTextNode(value));
    dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));
    await new Promise(resolve => dom.window.setTimeout(resolve, 20));
    assert.equal(budget.textContent, '1.148 / 20.000 token (5.7%)');
    assert.equal(dom.window.document.querySelector('button').title, 'Yolu Kopyala');
  } finally { dom.window.close(); }
});

test('repeated installation produces identical valid JavaScript and exactly one translator', () => {
  const first = transformDesktopSources(fixture());
  const second = transformDesktopSources(first);
  assert.deepEqual(second, first);
  assert.equal((first.get('dist/preload.js').match(/const dictionary =/g) || []).length, 1);
  assert.equal((first.get('dist/menu.js').match(/function menuToTemplate/g) || []).length, 1);
});

test('DOM translation settles, follows added UI and attribute changes, preserves code and message content', { timeout: 5000 }, async () => {
  const dom = new JSDOM('<body><button>Save</button><span>Antigravity</span><pre><span>Save</span></pre><div class="markdown">Save</div><textarea>Save</textarea><input value="Save"></body>', { runScripts: 'outside-only' });
  try {
    dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));
    await new Promise(resolve => dom.window.setTimeout(resolve, 20));
    const doc = dom.window.document;
    assert.equal(doc.querySelector('button').textContent, 'Kaydet');
    assert.equal(doc.querySelector('pre').textContent, 'Save');
    assert.equal(doc.querySelector('.markdown').textContent, 'Save');
    assert.equal(doc.querySelector('textarea').value, 'Save');
    assert.equal(doc.querySelector('input').value, 'Save');
    const button = doc.createElement('button'); button.textContent = 'Cancel'; doc.body.append(button);
    doc.querySelector('input').setAttribute('aria-label', 'Save');
    await new Promise(resolve => dom.window.setTimeout(resolve, 20));
    assert.equal(button.textContent, 'İptal');
    assert.equal(doc.querySelector('input').getAttribute('aria-label'), 'Kaydet');
    let mutations = 0;
    const observer = new dom.window.MutationObserver(ms => { mutations += ms.length; });
    observer.observe(doc.body, { characterData: true, subtree: true, attributes: true });
    await new Promise(resolve => dom.window.setTimeout(resolve, 30));
    assert.equal(mutations, 0);
    observer.disconnect();
  } finally { dom.window.close(); }
});

test('custom menu items and select labels translate without changing option values', async () => {
  const dom = new JSDOM('<body><div role="menu"><span>Zoom In</span><span>Zoom Out</span><span>Reset Zoom</span><span>Minimize</span><span>Maximize</span></div><select><option value="always">Always</option><option value="never">Never</option></select></body>', { runScripts: 'outside-only' });
  try {
    dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));
    await new Promise(resolve => dom.window.setTimeout(resolve, 20));
    assert.deepEqual([...dom.window.document.querySelectorAll('[role="menu"] span')].map(n => n.textContent), ['Yakınlaştır', 'Uzaklaştır', 'Yakınlaştırmayı Sıfırla', 'Simge Durumuna Küçült', 'Ekranı Kapla']);
    assert.deepEqual([...dom.window.document.querySelectorAll('option')].map(n => [n.value, n.textContent]), [['always', 'Her Zaman'], ['never', 'Asla']]);
  } finally { dom.window.close(); }
});

test('reported settings screens translate initial and asynchronously added labels', async () => {
  const labels = ['New', 'Search tasks...', 'No scheduled tasks configured.', 'Five Hour Limit Remaining', 'Inherit Global', 'Full machine', 'Windows Subsystem for Linux', 'Connect', 'Version', 'App version', 'Automatic Check for Updates', 'Upgrade', 'Model Credits', 'Enable AI Credit Overages', 'Back', 'File Permissions', 'File Reads', 'File Writes', 'Allow', 'Deny'];
  const dom = new JSDOM('<body><div role="dialog"></div></body>', { runScripts: 'outside-only' });
  try {
    dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));
    await new Promise(resolve => dom.window.setTimeout(resolve, 10));
    const container = dom.window.document.querySelector('[role="dialog"]');
    for (const text of labels) { const node = dom.window.document.createElement('span'); node.textContent = text; container.append(node); }
    const quota = dom.window.document.createElement('span'); quota.textContent = 'Resets in 16h 24m'; container.append(quota);
    await new Promise(resolve => dom.window.setTimeout(resolve, 20));
    labels.forEach((text, index) => assert.notEqual(container.children[index].textContent, text, text));
    assert.equal(quota.textContent, '16 saat 24 dakika sonra yenilenir');
    quota.textContent = 'Resets in 16h 23m';
    await new Promise(resolve => dom.window.setTimeout(resolve, 20));
    assert.equal(quota.textContent, '16 saat 23 dakika sonra yenilenir');
  } finally { dom.window.close(); }
});
test('sidebar status and shortcut tooltip fit while message text stays intact', async () => {
  const dom = new JSDOM('<body><div class="markdown">Copy<div role="tooltip">Copy</div></div><div id="shortcut" style="white-space:nowrap">Alt+Enter On empty prompt, sends next in queue</div><span id="updated">Updated 3 Eki, 14:09</span><span>Archived Only</span></body>', {runScripts:'outside-only'});
  try {
    dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));
    await new Promise(resolve => dom.window.setTimeout(resolve,20));
    const doc=dom.window.document;
    assert.equal(doc.querySelector('.markdown').firstChild.nodeValue,'Copy');
    assert.equal(doc.querySelector('[role="tooltip"]').textContent,'Kopyala');
    assert.equal(doc.querySelector('#shortcut').style.whiteSpace,'normal');
    assert.equal(doc.querySelector('#shortcut').style.overflowWrap,'anywhere');
    assert.equal(doc.querySelector('#shortcut').textContent,'Alt+Enter: Alan boşsa sıradaki iletiyi gönderir');
    assert.equal(doc.querySelector('#updated').textContent,'Güncellendi: 3 Eki, 14:09');
  } finally {dom.window.close();}
});
test('native context menu translates nested labels and preserves actions and IDs', () => {
  const vm=require('node:vm');
  const input=fixture();
  input.set('dist/ipcHandlers.js', 'function buildContextMenuTemplate(items, onSelect) { return items.map(item => ({id:item.id,label:item.label,submenu:item.submenu?buildContextMenuTemplate(item.submenu,onSelect):undefined,click:()=>onSelect(item.id)})); }');
  const output=transformDesktopSources(input);
  assert.deepEqual(transformDesktopSources(output),output);
  const context={};vm.createContext(context);vm.runInContext(output.get('dist/ipcHandlers.js'),context);
  let selected;
  const result=context.buildContextMenuTemplate([{id:'rename',label:'Rename'},{id:'read',label:'Mark Unread'},{id:'copy',label:'Copy',submenu:[{id:'unknown',label:'Custom project title'},{id:'name',label:'Conversation Name'},{id:'cid',label:'Conversation ID'},{id:'project',label:'Project Name'},{id:'right',label:'Split Right'},{id:'down',label:'Split Down'}]},{id:'split',label:'Split'},{id:'archive',label:'Archive'},{id:'delete',label:'Delete'}],id=>selected=id);
  assert.deepEqual(Array.from(result,x=>x.label),['Yeniden Adlandır','Okunmadı Olarak İşaretle','Kopyala','Böl','Arşivle','Sil']);
  assert.deepEqual(Array.from(result[2].submenu,x=>x.label),['Custom project title','Konuşma Adı','Konuşma Kimliği','Proje Adı','Sağa Böl','Aşağı Böl']);result[0].click();assert.equal(selected,'rename');
});
test('consent split across inline elements translates without changing checkbox or policy link', async () => {
  const dom = new JSDOM('<body><label><input type="checkbox" checked><span>Yes, I agree to help improve Antigravity by allowing Google to collect and use my </span><span>Interactions data, subject to the Google Antigravity </span><a href="https://example.test/terms">Terms of Service</a></label></body>', {runScripts:'outside-only'});
  try {
    dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));
    await new Promise(resolve=>dom.window.setTimeout(resolve,20));
    assert.ok(!dom.window.document.querySelector('label').textContent.includes('Interactions data'));
    assert.ok(dom.window.document.querySelector('label').textContent.includes('etkileşim verilerimi'));
    assert.equal(dom.window.document.querySelector('input').checked,true);
    assert.equal(dom.window.document.querySelector('a').href,'https://example.test/terms');
  } finally {dom.window.close();}
});
test('new marketplace and automation UI preserves product names, form values and button behavior', async () => {
  const catalog=require('./marketplace-oct8.json');
  const dom=new JSDOM('<body><input placeholder="Search automations..." value="My automation"><button id="add">Add Automation</button><h2>New Automation</h2><span>Installed</span><span>Worktree</span></body>',{runScripts:'outside-only'});
  try {
    const doc=dom.window.document;
    for(const item of catalog){const card=doc.createElement('div');const title=doc.createElement('h3');title.textContent=item.name;const description=doc.createElement('p');description.textContent=item.description;card.append(title,description);doc.body.append(card);}
    let clicked=false;doc.querySelector('#add').onclick=()=>clicked=true;
    dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));
    await new Promise(r=>dom.window.setTimeout(r,20));
    assert.equal(doc.querySelector('input').value,'My automation');assert.equal(doc.querySelector('input').placeholder,'Otomasyonlarda ara...');
    assert.equal(doc.querySelector('#add').textContent,'Otomasyon Ekle');doc.querySelector('#add').click();assert.equal(clicked,true);
    [...doc.querySelectorAll('h3')].forEach((el,i)=>assert.equal(el.textContent,catalog[i].name));
    [...doc.querySelectorAll('p')].forEach((el,i)=>assert.notEqual(el.textContent,catalog[i].description,catalog[i].name));
  }finally{dom.window.close();}
});

test('notification labels translate exactly and preserve other notification options',()=>{
 const vm=require('node:vm');const input=fixture();input.set('dist/ipcHandlers.js','function buildContextMenuTemplate(items, onSelect) { return items.map(item => ({id:item.id,label:item.label})); } function notify(options){ return {title: options.title, body: options.body, silent: options.silent,};}');
 const output=transformDesktopSources(input);assert.deepEqual(transformDesktopSources(output),output);const context={};vm.createContext(context);vm.runInContext(output.get('dist/ipcHandlers.js'),context);
 const n=context.notify({title:'Action requires your attention',body:'The agent is waiting for your input.',silent:true});assert.equal(n.title,'İşlem için müdahaleniz gerekiyor');assert.equal(n.body,'Ajan sizden giriş bekliyor.');assert.equal(n.silent,true);
 const custom=context.notify({title:'My task',body:'User content',silent:false});assert.equal(custom.title,'My task');assert.equal(custom.body,'User content');
});
test('URL approval translates labels while preserving URL and permission values',async()=>{
 const labels=['Yes, allow this time','Yes, and always allow in this conversation','Yes, and always allow when not in a project','Yes, and always allow','No (tell the agent what to do instead)'];
 const dom=new JSDOM('<body><h2>Allow reading this URL?</h2><code>evren.ssyz.org.tr</code>'+labels.map((s,i)=>`<label><input type="radio" name="permission" value="${i}" ${i===0?'checked':''}>${s}</label>`).join('')+'<button>Skip</button></body>',{runScripts:'outside-only'});
 try{dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));await new Promise(r=>dom.window.setTimeout(r,20));const d=dom.window.document;assert.equal(d.querySelector('h2').textContent,'Bu URL’nin okunmasına izin verilsin mi?');assert.equal(d.querySelector('code').textContent,'evren.ssyz.org.tr');assert.equal(d.querySelector('input:checked').value,'0');assert.deepEqual([...d.querySelectorAll('input')].map(x=>x.value),['0','1','2','3','4']);assert.equal(d.querySelector('button').textContent,'Atla');for(const label of d.querySelectorAll('label'))assert.ok(!label.textContent.startsWith('Yes')&&!label.textContent.startsWith('No'));}finally{dom.window.close();}
});


test('question modal translates shared labels and recommended prefix without changing answers',async()=>{
 const dom=new JSDOM('<body><h2>Hangi konuyu seçiyorsunuz?</h2><label><input type="radio" name="q" value="first" checked>(Recommended) Evet, sayfayı oku ve özetle</label><label><input type="radio" name="q" value="no">Hayır, okuma</label><label>Other (write your answer)<textarea>My own answer</textarea></label><button title="Skip (esc), Skip All (Ctrl+esc)">Skip</button><button title="Cancel questionnaire and stop the agent (Ctrl+D)">Submit</button><div class="markdown">(Recommended) Original message</div></body>',{runScripts:'outside-only'});
 try{dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));await new Promise(r=>dom.window.setTimeout(r,20));const d=dom.window.document;assert.equal(d.querySelector('h2').textContent,'Hangi konuyu seçiyorsunuz?');assert.equal(d.querySelector('label').textContent,'(Önerilen) Evet Sayfayı Oku ve Özetle');assert.equal(d.querySelectorAll('label')[1].textContent,'Hayır, Okuma');assert.ok(d.querySelectorAll('label')[2].textContent.startsWith('Diğer (Yanıtınızı Yazın)'));assert.equal(d.querySelector('textarea').value,'My own answer');assert.equal(d.querySelector('input:checked').value,'first');assert.equal(d.querySelector('.markdown').textContent,'(Recommended) Original message');assert.equal(d.querySelectorAll('button')[0].title,'Atla (Esc), Tümünü Atla (Ctrl+Esc)');assert.equal(d.querySelectorAll('button')[1].title,'Soruları İptal Et ve Ajanı Durdur (Ctrl+D)');}finally{dom.window.close();}
});

test('question status counts and unanswered UI translate without changing message content',async()=>{
 const dom=new JSDOM('<body><span>Asked 1 question</span><span>Asked 3 questions</span><span>Asking 2 questions</span><span>No answer provided</span><span>just now</span><div class="markdown">No answer provided</div></body>',{runScripts:'outside-only'});
 try{dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));await new Promise(r=>dom.window.setTimeout(r,20));assert.deepEqual([...dom.window.document.querySelectorAll('span')].map(x=>x.textContent),['1 Soru Soruldu','3 Soru Soruldu','2 Soru Soruluyor','Yanıt Verilmedi','Az Önce']);assert.equal(dom.window.document.querySelector('.markdown').textContent,'No answer provided');}finally{dom.window.close();}
});

test('split question status and native count tooltip translate without replacing controls',async()=>{
 const dom=new JSDOM('<body><button id="split" title="1 question"></button><button id="nested">Asked <span>2 questions</span><svg></svg></button></body>',{runScripts:'outside-only'});
 try{const d=dom.window.document;for(const t of ['Asked ','1',' question'])d.querySelector('#split').append(d.createTextNode(t));dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));await new Promise(r=>dom.window.setTimeout(r,20));assert.equal(d.querySelector('#split').title,'1 Soru');assert.ok(!d.querySelector('#split').textContent.includes('Asked'));assert.ok(!d.querySelector('#nested').textContent.includes('questions'));assert.ok(d.querySelector('#nested svg'));}finally{dom.window.close();}
});

test('task status fragments translate and preserve task names and command text',async()=>{
 const dom=new JSDOM('<body><span>1 task running</span><span>3 tasks running</span><div><span>Checked task</span> <b>llama.cpp CUDA paketleri indiriliyor</b></div><div><span>Killed task</span> <b>llama.cpp CUDA paketleri indiriliyor</b></div><span>Çoklu bağlantı hızı ölçülüyor finished</span><code>python download_engine.py</code><div class="markdown">My task finished</div></body>',{runScripts:'outside-only'});
 try{dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));await new Promise(r=>dom.window.setTimeout(r,20));const d=dom.window.document;assert.deepEqual([...d.querySelectorAll('span')].map(x=>x.textContent),['1 Görev Çalışıyor','3 Görev Çalışıyor','Görev Kontrol Edildi:','Görev Sonlandırıldı:','Çoklu bağlantı hızı ölçülüyor Tamamlandı']);for(const b of d.querySelectorAll('b'))assert.equal(b.textContent,'llama.cpp CUDA paketleri indiriliyor');assert.equal(d.querySelector('code').textContent,'python download_engine.py');assert.equal(d.querySelector('.markdown').textContent,'My task finished');}finally{dom.window.close();}
});

test('file panels translate menus, comments, elapsed time and diff labels while preserving code and paths',async()=>{
 const values=['Overview','Copy Content','Search','Show in File Explorer','Leave a comment','Add Comment','View Diff','Comment (Ctrl+Alt+M)','Add inline comment','(all agent edits)','Subagents','Files Changed','Artifacts','Uploads','Background Tasks','Cancel All Tasks','Terminals','Skills Used','Open File','New Terminal','See all (97)','+155 more lines','Worked for 17m','Worked for 1h 8m','2m ago','find_vars2.cjs (all agent edits)'];
 const expected=['Genel Bakış','İçeriği Kopyala','Ara','Dosya Gezgini’nde Göster','Yorum Yazın','Yorum Ekle','Farkı Görüntüle','Yorum Ekle (Ctrl+Alt+M)','Satıra Yorum Ekle','(Tüm Ajan Düzenlemeleri)','Alt Ajanlar','Değiştirilen Dosyalar','Çıktılar','Yüklenen Dosyalar','Arka Plan Görevleri','Tüm Görevleri İptal Et','Terminaller','Kullanılan Beceriler','Dosya Aç','Yeni Terminal','Tümünü Gör (97)','+155 Satır Daha','17 dakika çalıştı','1 saat 8 dakika çalıştı','2 Dakika Önce','find_vars2.cjs (Tüm Ajan Düzenlemeleri)'];
 const dom=new JSDOM('<body>'+values.map(t=>'<span>'+t+'</span>').join('')+'<textarea placeholder="Leave a comment">My comment</textarea><code>Copy Content</code><div class="markdown">Worked for 17m</div></body>',{runScripts:'outside-only'});
 try{dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));await new Promise(r=>dom.window.setTimeout(r,20));const d=dom.window.document;assert.deepEqual([...d.querySelectorAll('span')].map(x=>x.textContent),expected);assert.equal(d.querySelector('textarea').placeholder,'Yorum Yazın');assert.equal(d.querySelector('textarea').value,'My comment');assert.equal(d.querySelector('code').textContent,'Copy Content');assert.equal(d.querySelector('.markdown').textContent,'Worked for 17m');}finally{dom.window.close();}
});

test('review toolbar and find controls translate while retaining query, code and handlers',async()=>{
 const pairs=[['For Turn','Bu Tur İçin'],['Agent Edits','Ajan Düzenlemeleri'],['View Split Diff','Farkları Yan Yana Görüntüle'],['Hide Whitespace Changes','Boşluk Değişikliklerini Gizle'],['Collapse All','Tümünü Daralt'],['No Results','Sonuç Yok']];
 const dom=new JSDOM('<body>'+pairs.map(([text])=>'<button>'+text+'</button>').join('')+'<input placeholder="Find" value="my query"><button id="case" title="Match Case (Aa)">Aa</button><code>Find</code></body>',{runScripts:'outside-only'});
 try{const d=dom.window.document;let clicked=false;d.querySelector('button').onclick=()=>clicked=true;dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));await new Promise(r=>dom.window.setTimeout(r,20));pairs.forEach(([,expected],i)=>assert.equal(d.querySelectorAll('button')[i].textContent,expected));assert.equal(d.querySelector('input').placeholder,'Bul');assert.equal(d.querySelector('input').value,'my query');assert.equal(d.querySelector('#case').title,'Büyük/Küçük Harf Eşleştir (Aa)');assert.equal(d.querySelector('code').textContent,'Find');d.querySelector('button').click();assert.equal(clicked,true);}finally{dom.window.close();}
});

test('find bar option tooltips translate together without changing search settings',async()=>{
 const pairs=[['Match Whole Word (ab)','Tam Sözcük Eşleştir (ab)'],['Use Regular Expression (.*)','Düzenli İfade Kullan (.*)'],['Close (Escape)','Kapat (Escape)'],['Previous Match (Shift+Enter)','Önceki Eşleşme (Shift+Enter)'],['Next Match (Enter)','Sonraki Eşleşme (Enter)']];
 const dom=new JSDOM('<body><input value="a.*b">'+pairs.map(([text])=>'<button title="'+text+'" aria-label="'+text+'" aria-pressed="false">icon</button>').join('')+'</body>',{runScripts:'outside-only'});
 try{dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));await new Promise(r=>dom.window.setTimeout(r,20));const d=dom.window.document;pairs.forEach(([,expected],i)=>{const b=d.querySelectorAll('button')[i];assert.equal(b.title,expected);assert.equal(b.getAttribute('aria-label'),expected);assert.equal(b.getAttribute('aria-pressed'),'false');});assert.equal(d.querySelector('input').value,'a.*b');}finally{dom.window.close();}
});

test('split negative URL approval preserves radio selection and URL',async()=>{
 const dom=new JSDOM('<body><label><input type="radio" value="deny"><span>No</span> <span>(tell the agent what to do instead)</span></label><code>memories.ai</code><div class="markdown">No</div></body>',{runScripts:'outside-only'});
 try{dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));await new Promise(r=>dom.window.setTimeout(r,20));const d=dom.window.document;assert.equal(d.querySelector('label').textContent,'Hayır (Bunun Yerine Ne Yapılacağını Belirtin)');assert.equal(d.querySelector('input').value,'deny');assert.equal(d.querySelector('input').checked,false);assert.equal(d.querySelector('code').textContent,'memories.ai');assert.equal(d.querySelector('.markdown').textContent,'No');}finally{dom.window.close();}
});

test('Gemini model recommendation tooltip tolerates wrapped text without changing model name',async()=>{
 const english='Use Gemini 3.8 Flash! As a newer model, it delivers more intelligence at 2x the speed for 70% less cost than Gemini 3.1 Pro.';
 const dom=new JSDOM('<body><span>Gemini 3.1 Pro</span><div role="tooltip">'+english.replace('As a newer','As a\nnewer')+'</div><button title="'+english+'">Model</button></body>',{runScripts:'outside-only'});
 try{dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));await new Promise(r=>dom.window.setTimeout(r,20));const d=dom.window.document;assert.equal(d.querySelector('span').textContent,'Gemini 3.1 Pro');assert.ok(d.querySelector('[role=tooltip]').textContent.startsWith('Gemini 3.8 Flash’ı Kullanın!'));assert.ok(d.querySelector('button').title.includes('%70'));assert.ok(d.querySelector('[role=tooltip]').textContent.includes('2 kat'));}finally{dom.window.close();}
});

test('2.23 settings and history labels translate without changing permissions or plugin identifiers',async()=>{
 const pairs=[['Folder','Klasör'],['Search Conversations Ctrl+K','Konuşmalarda Ara Ctrl+K'],['Every command requires approval.','Her komut için onay gerekir.'],['Ask before sensitive operations.','Hassas işlemlerden önce onay iste.'],['Run all commands without restrictions.','Tüm komutları kısıtlama olmadan çalıştır.'],['Use Global Settings','Genel Ayarları Kullan'],['This page is going away soon','Bu Sayfa Yakında Kaldırılacak'],['Sort By','Sıralama Ölçütü'],['Mark All as Read','Tümünü Okundu Olarak İşaretle'],['Create','Oluştur'],['No description available.','Açıklama Yok.'],['Skills & Rules','Beceriler ve Kurallar'],['Custom Agents','Özel Ajanlar'],['No custom agents yet.','Henüz Özel Ajan Yok.'],['MCP Servers','MCP Sunucuları'],['Fix with Agent','Ajanla Düzelt']];
 const dom=new JSDOM('<body>'+pairs.map(([s])=>'<button>'+s+'</button>').join('')+'<input type="radio" value="turbo" checked><b>googlecloudtools.datacloud_tools</b><code>connect ENOENT</code><div class="markdown">Folder</div></body>',{runScripts:'outside-only'});
 try{dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));await new Promise(r=>dom.window.setTimeout(r,20));const d=dom.window.document;pairs.forEach(([,expected],i)=>assert.equal(d.querySelectorAll('button')[i].textContent,expected));assert.equal(d.querySelector('input').value,'turbo');assert.equal(d.querySelector('input').checked,true);assert.equal(d.querySelector('b').textContent,'googlecloudtools.datacloud_tools');assert.equal(d.querySelector('code').textContent,'connect ENOENT');assert.equal(d.querySelector('.markdown').textContent,'Folder');}finally{dom.window.close();}
});

test('reported twelve screens cover search, archive fragments, source filters and MCP controls',async()=>{
 const pairs=[['Search for conversations...','Konuşmalarda Ara...'],['Commands','Komutlar'],['Files','Dosyalar'],['Create a Plugin with the Agent','Ajanla Eklenti Oluştur'],['No projects found','Proje Bulunamadı'],['Hayır projects found','Proje Bulunamadı'],['See 6 more','6 Tane Daha Göster'],['+ See 19 more','+ 19 Tane Daha Göster'],['Source','Kaynak'],['Built In','Yerleşik'],['Copy Config File Path','Dosya Yolunu Kopyala'],['Add MCP Server','MCP Sunucusu Ekle'],['Restart','Yeniden Başlat'],['Custom Order','Özel Sıralama']];
 const dom=new JSDOM('<body>'+pairs.map(([t])=>'<button title="'+t+'">'+t+'</button>').join('')+'<p><span>View archived in the sidebar (</span><svg></svg><span> menu).</span></p><input placeholder="Search for conversations..." value="my search"><code>Restart</code></body>',{runScripts:'outside-only'});
 try{dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));await new Promise(r=>dom.window.setTimeout(r,20));const d=dom.window.document;pairs.forEach(([,expected],i)=>assert.equal(d.querySelectorAll('button')[i].textContent,expected));assert.ok(!d.querySelector('p').textContent.includes('View archived'));assert.ok(!d.querySelector('p').textContent.includes('menu'));assert.ok(d.querySelector('p svg'));assert.equal(d.querySelector('input').value,'my search');assert.equal(d.querySelector('input').placeholder,'Konuşmalarda Ara...');assert.equal(d.querySelector('code').textContent,'Restart');}finally{dom.window.close();}
});

test('MCP enabled tool counts remain dynamic and config path tooltip stays short',async()=>{
 const dom=new JSDOM('<body><span>4 tools enabled</span><span>11 tools enabled</span><span>1 tool enabled</span><button title="Copy Config File Path">icon</button><b>data-agent-kit</b></body>',{runScripts:'outside-only'});
 try{dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));await new Promise(r=>dom.window.setTimeout(r,20));const d=dom.window.document;assert.deepEqual([...d.querySelectorAll('span')].map(x=>x.textContent),['4 Araç Etkin','11 Araç Etkin','1 Araç Etkin']);assert.equal(d.querySelector('button').title,'Dosya Yolunu Kopyala');assert.equal(d.querySelector('b').textContent,'data-agent-kit');}finally{dom.window.close();}
});

test('overview section customization and model availability translate without toggling sections',async()=>{
 const pairs=[['Unavailable','Kullanılamıyor'],['Implementation Plan','Uygulama Planı'],['Modified Files','Değiştirilen Dosyalar'],['Customize Sections','Bölümleri Özelleştir'],['Goals','Hedefler'],['Documents','Belgeler'],['Links','Bağlantılar'],['No plugins available','Kullanılabilir Eklenti Yok']];
 const dom=new JSDOM('<body>'+pairs.map(([t])=>'<button aria-checked="true" title="'+t+'">'+t+'</button>').join('')+'<span>Gemini 4 Argon</span><div role="tooltip">Gemini 4 Argon is currently available\nto Ultra plan subscribers.</div><code>Documents</code><div class="markdown">Implementation Plan</div></body>',{runScripts:'outside-only'});
 try{dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));await new Promise(r=>dom.window.setTimeout(r,20));const d=dom.window.document;pairs.forEach(([,expected],i)=>{const b=d.querySelectorAll('button')[i];assert.equal(b.textContent,expected);assert.equal(b.title,expected);assert.equal(b.getAttribute('aria-checked'),'true');});assert.equal(d.querySelector('span').textContent,'Gemini 4 Argon');assert.equal(d.querySelector('[role=tooltip]').textContent,'Gemini 4 Argon şu anda Ultra planı abonelerinin kullanımına açıktır.');assert.equal(d.querySelector('code').textContent,'Documents');assert.equal(d.querySelector('.markdown').textContent,'Implementation Plan');}finally{dom.window.close();}
});

test('feedback categories translate descriptions and placeholders without changing report or log consent',async()=>{
 const labels=require('./feedback-labels.json');const dom=new JSDOM('<body>'+Object.keys(labels).map(s=>'<p>'+s+'</p>').join('')+'<textarea placeholder="Enter your feedback here...">My English report</textarea><input type="checkbox" id="logs"><label>Send feedback as example@example.test</label><a href="https://support.google.com/legal">Legal Help</a></body>',{runScripts:'outside-only'});
 try{dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));await new Promise(r=>dom.window.setTimeout(r,20));const d=dom.window.document;Object.values(labels).forEach((t,i)=>assert.equal(d.querySelectorAll('p')[i].textContent,t));assert.equal(d.querySelector('textarea').value,'My English report');assert.equal(d.querySelector('textarea').placeholder,'Geri Bildiriminizi Buraya Yazın...');assert.equal(d.querySelector('#logs').checked,false);assert.equal(d.querySelector('label').textContent,'example@example.test Hesabıyla Geri Bildirim Gönder');assert.equal(d.querySelector('a').href,'https://support.google.com/legal');}finally{dom.window.close();}
});

test('queued message labels and artifact headings translate without sending queued content',async()=>{
 const pairs=[['Sends after agent finishes working','Ajan İşini Bitirdikten Sonra Gönderilir'],['Empty message','Boş İleti'],['Send Now','Şimdi Gönder'],['Walkthrough','Uygulama Özeti'],['Task','Görev']];
 const dom=new JSDOM('<body>'+pairs.map(([t])=>'<button title="'+t+'">'+t+'</button>').join('')+'<textarea>My queued message</textarea><code>Task</code><div class="markdown">Walkthrough</div></body>',{runScripts:'outside-only'});
 try{const d=dom.window.document;let sent=0;for(const b of d.querySelectorAll('button'))b.onclick=()=>sent++;dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));await new Promise(r=>dom.window.setTimeout(r,20));pairs.forEach(([,expected],i)=>{const b=d.querySelectorAll('button')[i];assert.equal(b.textContent,expected);assert.equal(b.title,expected);});assert.equal(sent,0);assert.equal(d.querySelector('textarea').value,'My queued message');assert.equal(d.querySelector('code').textContent,'Task');assert.equal(d.querySelector('.markdown').textContent,'Walkthrough');}finally{dom.window.close();}
});

test('quota upgrade sentence keeps date separate and translates application version menu',async()=>{
 const original="Your plan's baseline quota will refresh on 23.10.2026 11:19:10. You can upgrade to a Google AI Ultra plan to receive higher rate limits.";
 const dom=new JSDOM('<body><p>'+original+'</p><a>See plans.</a><span>Gemini 4 Argon Weekly Limit</span><button>Version 2.23.1</button><button>Check for Updates</button></body>',{runScripts:'outside-only'});
 try{dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));await new Promise(r=>dom.window.setTimeout(r,20));const d=dom.window.document;assert.equal(d.querySelector('p').textContent,'Planınızın temel kotası 23.10.2026 11:19:10 tarihinde yenilenecek. Daha yüksek kullanım limitleri için Google AI Ultra planına geçebilirsiniz.');assert.equal(d.querySelector('a').textContent,'Planları Görüntüle.');assert.equal(d.querySelector('span').textContent,'Gemini 4 Argon Haftalık Limiti');assert.equal(d.querySelectorAll('button')[0].textContent,'Sürüm 2.23.1');assert.equal(d.querySelectorAll('button')[1].textContent,'Güncellemeleri Denetle');}finally{dom.window.close();}
});

 test('tool statuses follow live updates while commands and messages remain unchanged', async () => {
  const dom = new JSDOM('<body><span id="status">Running command</span><pre>Running command</pre><div class="markdown">Searching</div><div data-message-author-role="user">Generating image</div><input value="Searching"></body>', {runScripts:'outside-only'});
  try {
    dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));
    await new Promise(r=>dom.window.setTimeout(r,20));
    const d=dom.window.document;
    assert.equal(d.querySelector('#status').textContent,'Komut çalıştırılıyor');
    assert.equal(d.querySelector('pre').textContent,'Running command');
    assert.equal(d.querySelector('.markdown').textContent,'Searching');
    assert.equal(d.querySelector('[data-message-author-role]').textContent,'Generating image');
    assert.equal(d.querySelector('input').value,'Searching');
    d.querySelector('#status').textContent='Searching the web for "Antigravity 2.24.0"';
    await new Promise(r=>dom.window.setTimeout(r,20));
    assert.equal(d.querySelector('#status').textContent,'Web’de aranıyor: "Antigravity 2.24.0"');
  } finally {dom.window.close();}
});

test('completed activity summaries translate whole and split labels without changing generated titles', async () => {
  const dom = new JSDOM('<body><span id="summary"></span><span id="commands">Ran commands</span><span id="title">tool-action-labels.js içeriğinin okunması</span><div class="markdown">Explored files, ran commands</div><pre>Ran commands</pre></body>', {runScripts:'outside-only'});
  try {
    const d=dom.window.document;
    for(const text of ['Explored files', ', ', 'ran commands']) d.querySelector('#summary').append(d.createTextNode(text));
    dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));
    await new Promise(r=>dom.window.setTimeout(r,20));
    assert.equal(d.querySelector('#summary').textContent,'Dosyalar İncelendi, Komutlar Çalıştırıldı');
    assert.equal(d.querySelector('#commands').textContent,'Komutlar Çalıştırıldı');
    assert.equal(d.querySelector('#title').textContent,'tool-action-labels.js içeriğinin okunması');
    assert.equal(d.querySelector('.markdown').textContent,'Explored files, ran commands');
    assert.equal(d.querySelector('pre').textContent,'Ran commands');
  } finally {dom.window.close();}
});

test('notification settings labels translate without changing toggle and volume values', async () => {
 const labels=require('./notification-labels.json');
 const dom=new JSDOM('<body><section></section><input type="checkbox" checked><input type="range" min="0" max="100" value="100"><textarea></textarea></body>',{runScripts:'outside-only'});
 try {
  const d=dom.window.document;
  for(const label of Object.keys(labels)){const p=d.createElement('p');p.textContent=label;d.querySelector('section').append(p);}
  d.querySelector('textarea').value='Manage your notification preferences.';
  dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));
  await new Promise(r=>dom.window.setTimeout(r,20));
  assert.deepEqual([...d.querySelectorAll('p')].map(p=>p.textContent),Object.values(labels));
  assert.equal(d.querySelector('[type="checkbox"]').checked,true);
  assert.equal(d.querySelector('[type="range"]').value,'100');
  assert.equal(d.querySelector('textarea').value,'Manage your notification preferences.');
 }finally{dom.window.close();}
});

test('updated marketplace descriptions translate while product names stay unchanged', async () => {
 const labels=['Core tools and knowledge required to develop for Android.','Google Cloud guidance for coding agents: first-project onboarding, authentication and credential selection, and safety-critical validation for gcloud CLI commands. Includes the Google Developer Knowledge MCP server for grounded, up-to-date Google Cloud documentation.'];
 const dom=new JSDOM('<body><h3>Android CLI</h3><h3>Google Cloud Developer</h3><section></section></body>',{runScripts:'outside-only'});
 try{const d=dom.window.document;for(const text of labels){const p=d.createElement('p');p.textContent=text;d.querySelector('section').append(p);}
 dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));
 await new Promise(r=>dom.window.setTimeout(r,20));
 assert.equal(d.querySelector('p').textContent,'Android geliştirmek için gereken temel araçlar ve bilgiler.');
 assert.match(d.querySelectorAll('p')[1].textContent,/^Kodlama ajanları için Google Cloud rehberi:/);
 assert.deepEqual([...d.querySelectorAll('h3')].map(n=>n.textContent),['Android CLI','Google Cloud Developer']);
 }finally{dom.window.close();}
});

test('attachment error labels translate while attached media and typed content stay intact', async () => {
 const dom=new JSDOM('<body><div role="alert"><strong>Invalid Media</strong><p>Maximum number of attachments reached</p><button aria-label="Close">×</button></div><img src="attachment.png"><textarea>Invalid Media</textarea></body>',{runScripts:'outside-only'});
 try{const d=dom.window.document;
 dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));
 await new Promise(r=>dom.window.setTimeout(r,20));
 assert.equal(d.querySelector('strong').textContent,'Geçersiz Medya');
 assert.equal(d.querySelector('p').textContent,'En fazla ek sayısına ulaşıldı');
 assert.equal(d.querySelector('img').getAttribute('src'),'attachment.png');
 assert.equal(d.querySelector('textarea').value,'Invalid Media');
 assert.equal(d.querySelector('button').textContent,'×');
 }finally{dom.window.close();}
});

test('conversation permission labels and linked fragments translate without changing permissions', async () => {
 const labels={"Permission Settings":"İzin Ayarları","Permission Preset":"İzin Ön Ayarı","Give Feedback":"Geri Bildirimde Bulun","Auto (Preview)":"Otomatik (Önizleme)","Automatically decide if commands run.":"Komutların çalıştırılıp çalıştırılmayacağına otomatik karar verir.","Inherits your Global Permissions when working in these conversations.":"Bu konuşmalarda çalışırken genel izinlerinizi kullanır.","when working in these conversations.":"bu konuşmalarda çalışırken de geçerlidir.","No MCP servers yet. Use Add to browse the store.":"Henüz MCP sunucusu yok. Mağazaya göz atmak için Ekle düğmesini kullanın.","Also includes Global Permissions when working in these conversations. Learn more.":"Bu konuşmalarda çalışırken Genel İzinler de geçerlidir. Daha fazla bilgi edinin."};
 const dom=new JSDOM('<body><section></section><p id="linked">Also includes <a href="/permissions">Global Permissions</a> when working in these conversations. <a href="/help">Learn more.</a></p><select><option value="turbo" selected>Turbo</option><option value="auto">Auto (Preview)</option></select><div data-message-author-role="user">Give Feedback</div></body>',{runScripts:'outside-only'});
 try{const d=dom.window.document;for(const text of Object.keys(labels)){const p=d.createElement('p');p.textContent=text;d.querySelector('section').append(p);}
 dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));
 await new Promise(r=>dom.window.setTimeout(r,20));
 assert.deepEqual([...d.querySelectorAll('section p')].map(n=>n.textContent),Object.values(labels));
 assert.doesNotMatch(d.querySelector('#linked').textContent,/when working|Also includes|Global Permissions/);
 assert.equal(d.querySelector('#linked a').getAttribute('href'),'/permissions');
 assert.equal(d.querySelector('select').value,'turbo');
 assert.equal(d.querySelector('[data-message-author-role]').textContent,'Give Feedback');
 }finally{dom.window.close();}
});

test('permission suffix translates with punctuation in a separate React node', async () => {
 const dom=new JSDOM('<body><p>Also includes <a href="/permissions">Global Permissions</a><span id="suffix"></span> <a href="/help">Learn more.</a></p></body>',{runScripts:'outside-only'});
 try{const d=dom.window.document;for(const text of [' when working in these conversations','.'])d.querySelector('#suffix').append(d.createTextNode(text));
 dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));
 await new Promise(r=>dom.window.setTimeout(r,20));
 assert.equal(d.querySelector('#suffix').textContent,' bu konuşmalarda çalışırken de geçerlidir.');
 assert.equal(d.querySelector('a').getAttribute('href'),'/permissions');
 }finally{dom.window.close();}
});

test('permission sentence split into adjacent React nodes around inline links translates', async () => {
 const dom=new JSDOM('<body><p id="row">Also includes <span id="link">Global Permissions</span></p></body>',{runScripts:'outside-only'});
 try{const d=dom.window.document,row=d.querySelector('#row');for(const text of [' ','when working ','in these conversations','. '])row.append(d.createTextNode(text));const a=d.createElement('a');a.href='/permissions';a.textContent='Learn more';row.append(a);
 dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));
 await new Promise(r=>dom.window.setTimeout(r,20));
 assert.doesNotMatch(row.textContent,/when working|in these conversations/);
 assert.match(row.textContent,/bu konuşmalarda çalışırken de geçerlidir/);
 assert.equal(d.querySelector('a').getAttribute('href'),'/permissions');
 assert.equal(d.querySelector('#link').textContent,'Genel İzinler');
 }finally{dom.window.close();}
});

test('October screenshots translate labels, split project text and usage without changing data', async () => {
 const labels=require('./oct28-labels.json');
 const dom=new JSDOM('<body><section></section><div id="row" class="select-none cursor-pointer"><span data-screenshot-volatile="true" class="min-w-4">5d</span></div><span id="plain">5d</span><code>16h</code><p id="split"></p><span id="count">3 projects</span><span id="remaining">81% left</span><input value="android-cli-plugin/compose-preview"><input type="checkbox" checked></body>',{runScripts:'outside-only'});
 try{const d=dom.window.document;for(const text of Object.keys(labels)){const p=d.createElement('p');p.textContent=text;d.querySelector('section').append(p);}
 const split=d.querySelector('#split');split.append(d.createTextNode('This project was created for the '));const name=d.createElement('strong');name.textContent='Android Device Hub';split.append(name,d.createTextNode(' automation.'));
 dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));
 await new Promise(r=>dom.window.setTimeout(r,30));
 assert.deepEqual([...d.querySelectorAll('section p')].map(n=>n.textContent),Object.values(labels));
 assert.equal(d.querySelector('#row span').textContent,'5 gün');assert.equal(d.querySelector('#plain').textContent,'5d');assert.equal(d.querySelector('code').textContent,'16h');
 assert.doesNotMatch(split.textContent,/This project|automation/);
 assert.equal(d.querySelector('#count').textContent,'3 proje');assert.equal(d.querySelector('#remaining').textContent,'%81 kaldı');
 assert.equal(d.querySelector('input').value,'android-cli-plugin/compose-preview');assert.equal(d.querySelector('[type="checkbox"]').checked,true);
 d.querySelector('#row span').textContent='2mo';await new Promise(r=>dom.window.setTimeout(r,20));assert.equal(d.querySelector('#row span').textContent,'2 ay');
 }finally{dom.window.close();}
});

test('file and artifact panels translate controls while preserving code, paths and document content', async () => {
 const labels=require('./panel-labels.json');const dom=new JSDOM('<body><section></section><input id="search"><button title="Toggle sidebar" aria-label="Copy Image">⋮</button><pre>Export Artifact</pre><div class="markdown">Artifact</div><span id="path">C:/Users/Work-D/Preview/Raw.txt</span><p id="error"></p></body>',{runScripts:'outside-only'});
 try{const d=dom.window.document;for(const text of Object.keys(labels)){const p=d.createElement('p');p.textContent=text;d.querySelector('section').append(p);}d.querySelector('input').placeholder='Search tabs, files, extensions, subagents, artifacts, tasks...';
 d.querySelector('#error').textContent='Uri: "C:/Users/Work-D/.gemini/config/skills/computer-use/SKILL.md": unknown uri scheme (error ID: 0be98680751d45e5a1d01e0d10006652)';
 dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));await new Promise(r=>dom.window.setTimeout(r,20));
 assert.deepEqual([...d.querySelectorAll('section p')].map(n=>n.textContent),Object.values(labels));assert.equal(d.querySelector('input').placeholder,labels['Search tabs, files, extensions, subagents, artifacts, tasks...']);assert.equal(d.querySelector('button').title,'Kenar Çubuğunu Aç/Kapat');assert.equal(d.querySelector('button').getAttribute('aria-label'),'Görseli Kopyala');
 assert.equal(d.querySelector('pre').textContent,'Export Artifact');assert.equal(d.querySelector('.markdown').textContent,'Artifact');assert.equal(d.querySelector('#path').textContent,'C:/Users/Work-D/Preview/Raw.txt');assert.match(d.querySelector('#error').textContent,/bilinmeyen URI şeması/);assert.match(d.querySelector('#error').textContent,/0be98680751d45e5a1d01e0d10006652/);
 }finally{dom.window.close();}
});

test('new shortcut and browser labels preserve key bindings and preference values', async () => {
 const labels=require('./shortcut-browser-labels.json');const dom=new JSDOM('<body><section></section><input placeholder="Search shortcuts..."><kbd>Ctrl + Shift + T</kbd><select><option value="external">External Browser</option><option value="builtin" selected>Built-in Browser</option></select><p id="chrome">Requires <a href="/chrome">Google Chrome</a> to be installed. The browser subagent can be invoked by typing /browser in the conversation input box.</p><pre>Reopen Closed Tab</pre></body>',{runScripts:'outside-only'});
 try{const d=dom.window.document;for(const text of Object.keys(labels)){const p=d.createElement('p');p.textContent=text;d.querySelector('section').append(p);}
 dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));await new Promise(r=>dom.window.setTimeout(r,20));
 assert.deepEqual([...d.querySelectorAll('section p')].map(n=>n.textContent),Object.values(labels));assert.equal(d.querySelector('input').placeholder,'Kısayollarda ara...');assert.equal(d.querySelector('kbd').textContent,'Ctrl + Shift + T');assert.equal(d.querySelector('select').value,'builtin');assert.equal(d.querySelector('#chrome a').textContent,'Google Chrome');assert.doesNotMatch(d.querySelector('#chrome').textContent,/to be installed|can be invoked/);assert.equal(d.querySelector('pre').textContent,'Reopen Closed Tab');
 }finally{dom.window.close();}
});

test('IDE v2.6.0 agy right sidebar project selector, prompt placeholder and model dropdown translate while preserving model names', async () => {
 const dom=new JSDOM('<body><button id="proj"><span>No Project</span></button><div id="prompt" data-placeholder="Ask anything, @ to mention, / for actions">Ask anything, @ to mention, / for actions</div><div id="menu"><span id="m1">Gemini 4 Argon</span><span id="t1">High</span><span id="b1">New</span><span id="m2">Gemini 3.8 Flash</span><span id="t2">Medium</span><span id="m3">GPT-OSS 120B (Medium)</span><span id="b2">Notice</span><button id="usage">View Usage</button></div><input id="psearch" placeholder="Search projects..."></body>',{runScripts:'outside-only'});
 try{const d=dom.window.document;
 dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));await new Promise(r=>dom.window.setTimeout(r,20));
 assert.equal(d.querySelector('#proj span').textContent,'Proje Yok');
 assert.equal(d.querySelector('#prompt').textContent,'Bir şey sorun, @ ile bahsedin, / ile eylemler');
 assert.equal(d.querySelector('#prompt').getAttribute('data-placeholder'),'Bir şey sorun, @ ile bahsedin, / ile eylemler');
 assert.equal(d.querySelector('#m1').textContent,'Gemini 4 Argon');
 assert.equal(d.querySelector('#t1').textContent,'Yüksek');
 assert.equal(d.querySelector('#b1').textContent,'Yeni');
 assert.equal(d.querySelector('#m2').textContent,'Gemini 3.8 Flash');
 assert.equal(d.querySelector('#t2').textContent,'Orta');
 assert.equal(d.querySelector('#m3').textContent,'GPT-OSS 120B (Orta)');
 assert.equal(d.querySelector('#b2').textContent,'Bilgilendirme');
 assert.equal(d.querySelector('#usage').textContent,'Kullanımı Görüntüle');
 assert.equal(d.querySelector('#psearch').placeholder,'Projelerde ara...');
 }finally{dom.window.close();}
});

test('IDE v2.6.0 selection options and tab settings translate correctly', async () => {
 const dom=new JSDOM('<body><div id="model-lbl">Model</div><div id="opt-fast">Fast</div><div id="opt-slow">Slow</div><div id="opt-on">On</div><div id="opt-off">Off</div><div id="opt-vu">View usage</div></body>',{runScripts:'outside-only'});
 try{const d=dom.window.document;
 dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));await new Promise(r=>dom.window.setTimeout(r,20));
 assert.equal(d.querySelector('#model-lbl').textContent,'Model');
 assert.equal(d.querySelector('#opt-fast').textContent,'Hızlı');
 assert.equal(d.querySelector('#opt-slow').textContent,'Yavaş');
 assert.equal(d.querySelector('#opt-on').textContent,'Açık');
 assert.equal(d.querySelector('#opt-off').textContent,'Kapalı');
 assert.equal(d.querySelector('#opt-vu').textContent,'Kullanımı Görüntüle');
 }finally{dom.window.close();}
});


test('code block view controls translate without translating markdown or raw code', async () => {
 const dom=new JSDOM('<body><h3>Background Commands</h3><div class="markdown"><button data-testid="code-block-preview-button">Preview</button><button data-testid="code-block-raw-button">Raw</button><p>Preview</p><pre>Raw</pre><div role="tooltip">At Mention Code Block</div></div></body>',{runScripts:'outside-only'});
 try{dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));await new Promise(r=>dom.window.setTimeout(r,20));const d=dom.window.document;assert.equal(d.querySelector('h3').textContent,'Arka Plan Komutları');assert.equal(d.querySelector('[data-testid="code-block-preview-button"]').textContent,'Önizleme');assert.equal(d.querySelector('[data-testid="code-block-raw-button"]').textContent,'Ham Metin');assert.equal(d.querySelector('p').textContent,'Preview');assert.equal(d.querySelector('pre').textContent,'Raw');assert.equal(d.querySelector('[role="tooltip"]').textContent,'Kod Bloğunu @ ile Ekle');}finally{dom.window.close();}
});
test('finished notification translates prefix only and upgrades older installed patch',()=>{
 const vm=require('node:vm');const input=fixture();input.set('dist/ipcHandlers.js',"function buildContextMenuTemplate(items, onSelect) { return items.map(item => ({id:item.id,label:item.label})); } function notify(options){return {body: options.body === 'The agent is waiting for your input.' ? 'Ajan sizden giriş bekliyor.' : options.body,};}");const output=transformDesktopSources(input);assert.deepEqual(transformDesktopSources(output),output);const context={};vm.createContext(context);vm.runInContext(output.get('dist/ipcHandlers.js'),context);assert.equal(context.notify({body:'Agent finished: Zcode Ödül Kredisi Sorunu'}).body,'Ajan tamamladı: Zcode Ödül Kredisi Sorunu');assert.equal(context.notify({body:'Custom body'}).body,'Custom body');assert.equal(context.notify({body:null}).body,null);
});

test('marketplace categories and delete confirmation translate without changing links, names or actions', async () => {
 const labels=require('./marketplace-labels.json');const dom=new JSDOM('<body><section></section><div role="dialog"><p id="confirm">Are you sure you want to delete <strong>data-agent-kit</strong>? This will remove it from your MCP configuration.</p><button disabled>Delete</button></div><a href="https://policies.google.com/privacy">https://policies.google.com/privacy</a><code>node:internal/modules/cjs/loader:1603:15</code></body>',{runScripts:'outside-only'});
 try{const d=dom.window.document;for(const text of Object.keys(labels)){const p=d.createElement('p');p.textContent=text;d.querySelector('section').append(p);}
 dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));await new Promise(r=>dom.window.setTimeout(r,20));
 assert.deepEqual([...d.querySelectorAll('section p')].map(n=>n.textContent),Object.values(labels));assert.doesNotMatch(d.querySelector('#confirm').textContent,/Are you sure|This will/);assert.equal(d.querySelector('strong').textContent,'data-agent-kit');assert.equal(d.querySelector('button').disabled,true);assert.equal(d.querySelector('a').getAttribute('href'),'https://policies.google.com/privacy');assert.equal(d.querySelector('code').textContent,'node:internal/modules/cjs/loader:1603:15');
 }finally{dom.window.close();}
});

test('automation labels translate without changing time, timezone or model values', async () => {
 const dom=new JSDOM('<body><label>Trigger</label><label>Time Zone</label><select><option value="09:00" selected>9:00 AM</option></select><input value="Europe/Istanbul"><button>Flash</button></body>',{runScripts:'outside-only'});
 try{dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));await new Promise(r=>dom.window.setTimeout(r,20));const d=dom.window.document;assert.deepEqual([...d.querySelectorAll('label')].map(n=>n.textContent),['Tetikleyici','Saat Dilimi']);assert.equal(d.querySelector('select').value,'09:00');assert.equal(d.querySelector('input').value,'Europe/Istanbul');assert.equal(d.querySelector('button').textContent,'Flash');}finally{dom.window.close();}
});

test('Desktop translates announcements and model hints without translating user Markdown', async () => {
  const description = 'The next evolution of Gemini models for efficient, fast tasks.';
  const dom = new JSDOM('<body><article data-markdown-root></article><div data-testid="nux-card"><p data-markdown-root></p></div><div role="tooltip"></div></body>', { runScripts: 'outside-only' });
  try {
    const doc = dom.window.document;
    doc.querySelector('article').textContent = description;
    dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));
    doc.querySelector('p').textContent = description;
    doc.querySelector('[role=tooltip]').textContent = 'The precursor to Helium for speed and efficiency';
    await new Promise(resolve => dom.window.setTimeout(resolve, 30));
    assert.match(doc.querySelector('p').textContent, /yeni nesli/);
    assert.match(doc.querySelector('[role=tooltip]').textContent, /Helium’dan önce geliştirilen/);
    assert.equal(doc.querySelector('article').textContent, description);
  } finally { dom.window.close(); }
});

test('Stitch project picker translates UI only in its own frame and keeps project names', async () => {
  const sources = fixture();
  sources.set('dist/main.js', "electron_1.app.on('web-contents-created', (_event, contents) => {});");
  const main = transformDesktopSources(sources).get('dist/main.js');
  let listener;
  let url = 'http://127.0.0.1:4321/';
  const dom = new JSDOM('<body><header><h1>Open a project</h1><button>New project</button></header><input placeholder="Search projects"><article>New project</article></body>', {runScripts:'outside-only'});
  let observer;
  dom.window.MutationObserver = class extends dom.window.MutationObserver {
    constructor(callback) { super(callback); observer = this; }
  };
  try {
    const frame = {url:'blob:https://example.scf.usercontent.goog/id', executeJavaScript: async code => dom.window.eval(code)};
    const contents = {getURL:()=>url, on:(_, fn)=>{listener=fn;}};
    require('node:vm').runInNewContext(main, {
      electron_1:{app:{on:(_,fn)=>fn(null,contents)}},
      require:()=>({webFrameMain:{fromId:()=>frame}})
    });
    listener(null,false,1,2);
    const doc=dom.window.document;
    assert.equal(doc.querySelector('h1').textContent,'Open a project');
    url+='view/mcp-app%2Fstitch_StitchMCP%2Fproject_open';
    listener(null,false,1,2);
    assert.equal(doc.querySelector('h1').textContent,'Proje Aç');
    assert.equal(doc.querySelector('input').placeholder,'Projelerde ara');
    assert.equal(doc.querySelector('button').textContent,'Yeni Proje');
    assert.equal(doc.querySelector('article').textContent,'New project');
    observer.disconnect();
  } finally { dom.window.close(); }
});

test('slash descriptions and Stitch loading translate without modifying command names or messages', async () => {
  const dom = new JSDOM('<body><main></main><article data-markdown-root>Loading project_open</article></body>', { runScripts: 'outside-only' });
  try {
    const doc = dom.window.document;
    const dict = require('../scripts/desktop_full_dictionary.json');
    const rows = Object.entries(dict).filter(([key]) => /^(Ask a quick question without|Trace a feature through|Compare two shipped application|Evaluate a finite reconstruction|Correlate a crash symptom|Review current residual-unknown|Choose a command, inputs)/.test(key));
    assert.equal(rows.length, 7);
    dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));
    const main = doc.querySelector('main');
    main.innerHTML = '<span data-testid="menu-option-label">mcp:rea:trace_crash</span><span class="shimmer-text-content">Loading project_open</span>';
    for (const [source] of rows) main.appendChild(doc.createElement('div')).textContent = source;
    await new Promise(resolve => dom.window.setTimeout(resolve, 50));
    assert.equal(main.firstChild.textContent, 'mcp:rea:trace_crash');
    assert.equal(main.querySelector('.shimmer-text-content').textContent, 'Stitch projeleri yükleniyor…');
    assert.deepEqual([...main.querySelectorAll('div')].map(el => el.textContent), rows.map(([, tr]) => tr));
    assert.equal(doc.querySelector('article').textContent, 'Loading project_open');
  } finally { dom.window.close(); }
});

test('subagent panel preserves names, split labels and message bodies', async () => {
  const dom = new JSDOM('<body><main></main><article data-markdown-root>Message from Parent Agent</article></body>', { runScripts: 'outside-only' });
  try {
    const doc = dom.window.document;
    dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));
    const main = doc.querySelector('main');
    main.innerHTML = '<div>Message from Parent Agent</div><div>Message from Denetim (DeepCoderWorkerL0)</div><div>Started <b>Denetim</b></div><div>(2 subagents)</div><div>1 subagent</div><div>Message from <span>Parent Agent</span></div><div>(<span>3</span> subagents)</div>';
    await new Promise(resolve => dom.window.setTimeout(resolve, 60));
    assert.deepEqual([...main.children].map(el => el.textContent), [
      'Gönderen: Üst Ajan', 'Gönderen: Denetim (DeepCoderWorkerL0)', 'Başlatıldı Denetim',
      '(2 alt ajan)', '1 alt ajan', 'Gönderen: Üst Ajan', '(3 alt ajan)'
    ]);
    assert.equal(doc.querySelector('article').textContent, 'Message from Parent Agent');
  } finally { dom.window.close(); }
});

test('agent lifecycle and multi-agent summaries keep counts and ignore unrelated prose', () => {
  const { translateDynamic } = require('../src/desktop_dynamic');
  for (const [source, expected] of [
    ['Starting 3 subagents', '3 alt ajan başlatılıyor'],
    ['Started 1 subagent', '1 alt ajan başlatıldı'],
    ['2 subagents running, 1 blocked', '2 alt ajan çalışıyor, 1 engellendi'],
    ['4 subagents/tasks running', '4 alt ajan veya görev çalışıyor'],
    ['1 subagent blocked', '1 alt ajan engellendi'],
    ['Waiting for 2 timers, 1 subagent running', '2 zamanlayıcı bekleniyor, 1 alt ajan çalışıyor'],
    ['I started 2 subagents running', 'I started 2 subagents running']
  ]) assert.equal(translateDynamic(source), expected);
});

test('live agent labels, Markdown choices and tooltip updates preserve identifiers and messages', async () => {
  const dom = new JSDOM(`<body><main></main>
    <div data-testid="ask-question-entry-readonly"><p data-markdown-root>(Recommended) İncele <code>(Recommended)</code></p></div>
    <article data-markdown-root>(Recommended) Running test</article>
    <button title="Open Subagent: Task Interviewer (teamwork_interviewer)" aria-label="Open Subagent: Worker">Proceed</button>
    </body>`, { runScripts: 'outside-only' });
  try {
    const doc = dom.window.document;
    dom.window.eval(transformDesktopSources(fixture()).get('dist/preload.js'));
    const main = doc.querySelector('main');
    main.innerHTML = '<span>Thinking for 4s</span><span>Running mevcut dosyaları bul</span><span>Learning Proposal</span><span>Message from Task Interviewer (teamwork_interviewer)</span>';
    const tick = () => new Promise(resolve => dom.window.setTimeout(resolve, 35));
    await tick();
    assert.deepEqual([...main.children].map(x => x.textContent), ['4 saniyedir düşünüyor', 'Çalıştırılıyor: mevcut dosyaları bul', 'Öğrenme Önerisi', 'Gönderen: Görev Görüşmecisi (teamwork_interviewer)']);
    const btn = doc.querySelector('button');
    assert.equal(btn.title, 'Alt ajanı aç: Görev Görüşmecisi (teamwork_interviewer)');
    assert.equal(btn.getAttribute('aria-label'), 'Alt ajanı aç: Worker');
    assert.equal(btn.textContent, 'Devam Et');
    assert.equal(doc.querySelector('p').textContent, '(Önerilen) İncele (Recommended)');
    assert.equal(doc.querySelector('article').textContent, '(Recommended) Running test');
    main.firstChild.firstChild.data = 'Thinking (31s)…';
    await tick();
    assert.equal(main.firstChild.textContent, '31 saniyedir düşünüyor');
  } finally { dom.window.close(); }
});

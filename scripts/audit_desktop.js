'use strict';

// Run against the installed Desktop renderer. Never click install, prompt or permission controls.
const { chromium } = require('playwright-core');
const { spawn, execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: wait } = require('node:timers/promises');

const dir = path.resolve(__dirname, '../scratch');
const quick = process.argv.includes('--quick');
const retry = process.argv.includes('--retry');
const pending = retry ? JSON.parse(fs.readFileSync(path.join(dir,'desktop-audit.json.partial'),'utf8')).failed.filter(x=>x.name.startsWith('/customizations/')).map(x=>x.name) : [];
const output = path.join(dir, retry ? 'desktop-audit-retry.json' : quick ? 'desktop-audit-quick.json' : 'desktop-audit.json');
const active = path.join(process.env.APPDATA, 'Antigravity', 'DevToolsActivePort');
const exe = path.join(process.env.LOCALAPPDATA, 'Programs/Antigravity/Antigravity.exe');
const report = { date: new Date(), pages: [], failed: [], candidates: {} };
const previous = fs.existsSync(output) ? JSON.parse(fs.readFileSync(output)) : {};

function record(name, texts) {
  for (const raw of texts) {
    if (/^Signed in as /i.test(raw.trim())) {
      report.candidates['Signed in as …'] = [name];
      continue;
    }
    const text = raw.trim().replace(/\s+/g, ' ');
    if (/^(Added|Connected|API key|Move Up|Move Down|Collapse Plugins|Expand Plugins|Get API key)$/i.test(text)) {
      (report.candidates[text] ??= []).push(name);
      continue;
    }
    if (!/^[A-Za-z]/.test(text) || /[ğüşöçıİĞÜŞÖÇ@\\]|https?:|[\w-]{32}/.test(text)) continue;
    if (!/\b(the|and|or|of|in|is|are|with|for|on|from|your|you|this|to|use|open|show|create|edit|run|build|search|add|settings|enable|manage|view|allow|select|new|default|learn|click|can|when|how|a|an)\b/i.test(text) && !/^[A-Za-z]+( [A-Za-z]+){1,6}$/.test(text)) continue;
    const key = text.slice(0, 600);
    if (Object.hasOwn(Object.prototype,key)) continue;
    const locations = report.candidates[key] ??= [];
    if (!locations.includes(name)) locations.push(name);
  }
}

async function audit(p) {
  p.setDefaultTimeout(4000);
  const id = key => p.getByTestId(key);
  const click = async l => {
    await l.waitFor({state:'visible'});
    await l.evaluate(e => e.click());
    await wait(250);
  };
  const escape = async () => { await p.keyboard.press('Escape'); await wait(450); };
  async function check(name, action) {
    try { await action(); }
    catch (err) { report.failed.push({name, reason:err.message.split('\n')[0].slice(0,120)}); }
  }
  async function scan(name, root) {
    await root.waitFor({state:'visible'});
    const data = await root.evaluate(async el => {
      const pause = ms => new Promise(resolve => setTimeout(resolve,ms));
      const texts = new Set(), prompts = new Set(), docs = new Set();
      let steps = 0;
      const read = () => {
        const walker = document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
        let n;
        while ((n=walker.nextNode())) {
          const parent=n.parentElement;
          if (parent.closest('pre,code,script,style,textarea,[contenteditable=true],[data-message-author-role],[data-testid=conversation-row-sidebar]') || !parent.getClientRects().length) continue;
          if (parent.closest('[data-testid=plugin-suggested-prompt-row]')) prompts.add(n.textContent);
          else if (parent.closest('#plugin-detail-tabpanel [data-markdown-root]')) docs.add(n.textContent);
          else texts.add(n.textContent);
        }
        for (const x of el.querySelectorAll('[title],[aria-label],[placeholder]')) {
          if (!x.getClientRects().length) continue;
          for (const key of ['title','aria-label','placeholder']) if (x.hasAttribute(key)) texts.add(x.getAttribute(key));
        }
      };
      read();
      const areas=[el,...el.querySelectorAll('*')].filter(x=>x.clientHeight && x.scrollHeight>x.clientHeight+2 && /auto|scroll/.test(getComputedStyle(x).overflowY));
      for (const x of areas) {
        const original=x.scrollTop;
        try {
          x.scrollTop=0;
          for (;;) {
            if (++steps>350 || !x.isConnected) throw Error('Kaydırma tamamlanamadı');
            await pause(100);
            read();
            if (x.scrollTop+x.clientHeight>=x.scrollHeight-2) {
              // The marketplace appends another batch after reaching the bottom.
              await pause(el.querySelector('[data-testid=customizations-marketplace]') ? 2200 : 300);
              read();
              if (x.scrollTop+x.clientHeight>=x.scrollHeight-2) break;
            }
            x.scrollTop+=Math.ceil(x.clientHeight*0.85);
          }
        } finally { x.scrollTop=original; }
      }
      return {texts:[...texts], prompts:[...prompts], docs:[...docs], steps};
    });
    record(name,data.texts);
    record(name+' / Örnek istem',data.prompts);
    record(name+' / Belge',data.docs);
    report.pages.push({name,steps:data.steps,count:data.texts.length+data.prompts.length+data.docs.length});
  }
  await id('settings-button').waitFor({timeout:30000});
  if (await p.locator('[role=dialog]:visible').count()) throw Error('Açık pencere var');
  if (await id('nux-card').count()) await scan('Duyuru',id('nux-card').first());
  // Observe only known activity labels, never transcript bodies or command text.
  const activity = await p.evaluate(() => [...document.querySelectorAll('button, [role=button]')]
    .filter(e => !e.closest('[data-markdown-root],pre,code,[contenteditable=true]'))
    .map(e => (e.innerText||'').trim()).filter(t => /^(?:explored|ran commands?|edited files?|running commands?|exploring files?|editing files?|show \d+ more|waiting for approval)(?:, (?:ran commands?|edited files?))*$/i.test(t)));
  report.activityMatches = activity.length;
  for (const text of activity) report.candidates[text] = ['Ajan etkinliği'];
  // Test the installed MutationObserver without posting a message or running an agent.
  await check('Ajan örnekleri', async()=>{
    // Exercise current renderer templates, even when no agent is active.
    const templates = await p.evaluate(() => [
      ['5961430860466365337',['4']], ['184321626656491481',['8']],
      ['2068374725948074906',['teamwork_interviewer','Task Interviewer']],
      ['9079782240930179949',['Worker']], ['5088202713164541060',[]]
    ].map(([id,args]) => window.chrome?.i18n?.getMessage(id,args)).filter(Boolean));
    const samples = [...templates,'Running örnek görev','Thinking for 4s','Learning Proposal','Proceed','(Recommended) Yanıtla','Open Subagent: Task Interviewer (teamwork_interviewer)','Ran commands, edited file','Explored, ran command','Show 180 More','Started','Completed','Starting 3 subagents','Started 2 subagents','2 subagents running, 1 blocked','Message from Parent Agent','Message from Worker (DeepCoder)','(2 subagents)','Loading project_open','Available AI credits: 1,234'];
    report.probes = await p.evaluate(async labels=>{
      const box=document.createElement('div');
      box.hidden=true;
      const untouched=document.createElement('div');
      untouched.dataset.markdownRoot='';
      untouched.textContent=labels[0];
      box.append(untouched);
      document.body.append(box);
      try {
        for(const label of labels) {
          const span=document.createElement('span');
          span.textContent=label;
          box.append(span);
        }
        await new Promise(r=>setTimeout(r,250));
        if(untouched.textContent!==labels[0]) throw Error('Markdown değişti');
        return [...box.querySelectorAll('span')].map(s=>s.textContent);
      } finally { box.remove(); }
    },samples);
    if(report.probes.some((s,i)=>s===samples[i])) throw Error('Örnek çevrilmedi');
  });
  await click(id('new-conversation-button'));
  await scan('Ana ekran / Model seçimi',id('model-selector-trigger'));
  await check('Kenar çubuğu',async()=>{
    await click(p.locator('button[aria-label="Kenar Çubuğunu Özelleştir"]').first());
    try {
      const menu=p.locator('[role=menu]:visible').first();
      await scan('Kenar çubuğu',menu);
      const advanced=menu.getByText('Gelişmiş',{exact:true});
      if(await advanced.count() && !await menu.getByText('Filtreler',{exact:true}).count()) await click(advanced);
      for(const label of ['Gruplama','Filtreler','Alt Başlık','Görsel İşaretler']) {
        const item=menu.getByText(label,{exact:true});
        if(!await item.isVisible()) continue;
        await item.hover({force:true});
        await wait(450);
        if(await p.locator('[role=menu]:visible').count()>1) await scan(label,p.locator('[role=menu]:visible').last());
      }
    } finally { for(let i=0;i<3 && await p.locator('[role=menu]:visible').count();i++) await escape(); }
  });
  for (const trigger of ['model-selector-trigger','permissions-selector-trigger']) {
    await check(trigger,async()=>{
      await click(id(trigger));
      try {
        await scan(trigger,p.locator('[role=menu]:visible').first());
        for (const row of await id('model-selector-effort-group-row').all()) {
          const model=await row.getAttribute('data-model-base');
          await row.hover({force:true});
          await wait(350);
          const info=row.locator('[data-tooltip-id][aria-label]').first();
          if (await info.isVisible()) {
            await scan(model+' / bilgi',info);
            await info.hover({force:true});
            await wait(650);
            for (const tip of await p.locator('[role=tooltip]:visible').all()) await scan(model,tip);
          }
          if (await p.locator('[role=menu]:visible').count()>1) await scan(model+' / menü',p.locator('[role=menu]:visible').last());
        }
      } finally { for(let i=0;i<3 && await p.locator('[role=menu]:visible').count();i++) await escape(); }
    });
  }
  await click(id('settings-button'));
  const settings=id('settings-main-scroller');
  const dialog=p.locator('[role=dialog]').filter({has:id('settings-sidebar')});
  try {
    for (const key of ['General','Appearance','Voice','Shortcuts','Notifications','Models','Permissions','Browser','Credentials','Account','Conversations']) {
      await check(key,async()=>{
        await click(id('settings-nav-item-'+key));
        await wait(400);
        if (key==='Conversations') {
          const skills=settings.locator('button').filter({hasText:/^(Beceriler|Skills)/}).first();
          if (await skills.isVisible() && !(await settings.getByText('automation',{exact:true}).count())) await click(skills);
        }
        await scan(key,settings);
      });
    }
    await click(id('settings-nav-item-Permissions'));
    const tools = id('tool-permissions-row').locator('button').first();
    if (!await tools.isVisible()) {
      await click(settings.getByText(/^(Gelişmiş|Advanced)$/).first());
    }
    await click(tools);
    await scan('Araç izinleri',dialog);
    for (const label of ['Dosya Erişim Kuralları','Terminal Komutları','MCP araçları','Eklenti İzinleri']) {
      await check(label,async()=>{
        const open=dialog.locator('button:visible').filter({hasText:/^(Aç|Open)$/});
        for(const button of await open.all()) {
          if (!(await button.evaluate((b,text)=>b.parentElement.parentElement.innerText.startsWith(text),label))) continue;
          await click(button);
          try { await scan(label,dialog); }
          finally { await click(dialog.getByText('Geri',{exact:true}).first()); }
          return;
        }
        throw Error('Alt sayfa bulunamadı');
      });
    }
  } finally { await escape(); await dialog.waitFor({state:'hidden'}); }

  await check('Otomasyonlar',async()=>{
    await click(id('automations-button'));
    const section=id('sidecar-create-with-prompt').locator('xpath=../../..');
    await scan('Otomasyonlar',section);
    await click(section.getByText('Yeni',{exact:true}));
    await scan('Yeni otomasyon',p.locator('div.overflow-y-auto').filter({has:p.locator('textarea')}).last());
  });
  const stitch=p.locator('a[href*="stitch_StitchMCP%2Fproject_open"]').first();
  if(await stitch.isVisible()) {
    await check('Stitch proje listesi',async()=>{
      const options=stitch.locator('..').getByTestId('plugin-sidebar-more-button');
      await click(options);
      try { await scan('Stitch menüsü',p.locator('[role=menu]:visible').first()); }
      finally { await escape(); }
      await click(stitch);
      const frame=p.frameLocator('iframe[data-testid=mcp-app-view][title=project_open]');
      await frame.locator('h1').waitFor({timeout:12000});
      await wait(500);
      const labels=await frame.locator('h1,h1 + button,input[placeholder],.text-label-md.text-secondary').evaluateAll(es=>es.map(e=>e.placeholder||e.innerText));
      record('Stitch proje listesi',labels);
      if (!labels.includes('Proje Aç') || !labels.includes('Projelerde ara') || !labels.some(t=>t.includes('Yeni Proje'))) throw Error('Stitch başlıkları eksik');
      report.pages.push({name:'Stitch proje listesi',count:labels.length,steps:0});
    });
  }
  await click(id('plugins-button'));
  await scan('Eklenti menüsü',id('plugins-button').locator('..'));

  const market=id('customizations-marketplace');
  const scroll=id('customizations-search').locator('xpath=ancestor::div[contains(@class,"overflow-y-auto")][1]');
  const clear=id('customizations-search').locator('..').locator('button[aria-label="Clear category"],button[aria-label="Kategoriyi temizle"]');
  await id('customizations-search').fill('');
  if(await clear.isVisible()) await click(clear);
  const links=new Map();
  const ready=()=>market.locator('a[href*="/plugins/"]').first().waitFor({timeout:10000});
  async function catalog(name) {
    if (!name.startsWith('Arama / ')) await ready();
    await wait(500);
    await scan(name,scroll);
    for(const [href,title] of await market.locator('a[href*="/plugins/"]').evaluateAll(es=>es.map(e=>[e.getAttribute('href'),e.innerText]))) {
      if (/^\/customizations\/(?:marketplaces\/[\w-]+\/)?plugins\/[\w.-]+(?:\?|$)/.test(href)) links.set(href,title);
    }
  }
  await catalog('Pazar Yeri');
  const more=market.locator('button').filter({hasText:/Daha (Fazla )?Göster|Show (?:\d+ )?More/i});
  const count=await more.count();
  for(let i=0;i<count;i++) {
    await check('Kategori '+i,async()=>{
      const button=more.nth(i);
      const title=await button.evaluate(e=>e.parentElement.parentElement.innerText.split('\n')[0]);
      await click(button);
      await clear.waitFor();
      try { await catalog('Kategori / '+title); }
      finally { await click(clear); await ready(); }
    });
  }
  const search=id('customizations-search');
  for(const term of ['GitHub','Google Cloud','Stitch Design']) {
    await check('Arama / '+term,async()=>{
      await search.fill(term);
      const expected=term==='Google Cloud' ? 'Google Cloud: Antigravity Apps' : term;
      await wait(1600);
      if(!await market.getByText(expected,{exact:true}).first().isVisible()) {
        (report.unavailable ??= []).push(expected);
        return;
      }
      await catalog('Arama / '+term);
    });
  }
  await search.fill('');
  await ready();
  await click(id('plugins-tab-installed'));
  await check('Yüklü',()=>scan('Yüklü',scroll));
  await click(id('plugins-tab-browse'));
  report.plugins=links.size;
  report.pluginPaths=[...links.keys()].map(h=>h.split('?')[0]);
  const installed=report.pluginPaths.filter(h=>h.startsWith('/customizations/plugins/'));
  const missing=(previous.pluginPaths||[]).filter(h=>!report.pluginPaths.includes(h) && !installed.includes('/customizations/plugins/'+h.split('/').pop()));
  if(missing.length) report.failed.push({name:'Katalog değişikliği',missing});
  console.log('Eklenti sayısı',links.size);
  const paths=new Set([...links.keys()].map(h=>h.split('?')[0]));
  for(const name of pending) if(!paths.has(name)) report.failed.push({name,reason:'Katalogda bulunamadı'});
  for(const [href,title] of links) {
    if(retry && !pending.includes(href.split('?')[0])) continue;
    if(quick && !/\/plugins\/(cad|stitch)\?/.test(href)) continue;
    await check(href.split('?')[0],async()=>{
      await ready();
      const a=market.locator('a[href='+JSON.stringify(href)+']:visible').first();
      if(!retry && await a.count()) await click(a);
      else await p.goto(new URL(href,p.url()).href,{waitUntil:'domcontentloaded'});
      try {
        await id('plugin-detail').locator('button:visible').first().waitFor({timeout:20000});
        if(new URL(p.url()).pathname!==href.split('?')[0]) throw Error('Yanlış eklenti sayfası');
        const detail=id('plugin-detail');
        const heading='Eklenti / '+(title || href.split('?')[0].split('/').pop());
        await scan(heading,detail);
        const tabs=detail.locator('button[role=tab][aria-controls=plugin-detail-tabpanel]');
        for(const tab of await tabs.all()) {
          const key=await tab.getAttribute('id');
          if(key==='plugin-detail-tab-overview') continue;
          await check(heading+' / '+key,async()=>{
            await click(tab);
            await detail.locator('button[role=tab][aria-selected=true]').filter({hasText:(await tab.innerText()).split('\n')[0]}).first().waitFor();
            const panel=detail.locator('#plugin-detail-tabpanel');
            await panel.waitFor();
            // Keep account identifiers and service credentials out of reports.
            if(key==='plugin-detail-tab-accounts') {
              const labels=await panel.evaluate(el=>el.innerText.split('\n').filter(t=>/^(Services this plugin|Credentials stay|If you add multiple|Authenticate with|Get API key|API KEY|CONNECTED|Bu eklentinin|BAĞLI|API ANAHTARI)/i.test(t)));
              record(heading+' / Hesaplar',labels);
              report.pages.push({name:heading+' / Hesaplar',count:labels.length,steps:0});
            } else await scan(heading+' / '+key,detail);
          });
        }
        if (!quick && report.pages.length%10===0) {
          fs.writeFileSync(output+'.partial',JSON.stringify(report,null,2));
          console.log(report.pages.length,'ekran');
        }
      } finally {
        await click(id('plugins-button'));
      }
    });
  }
  await click(id('new-conversation-button'));
}

async function main() {
  fs.mkdirSync(dir,{recursive:true});
  let child,browser;
  try {
    if (!process.argv.includes('--attach')) {
      const start=Date.now();
      if(!fs.existsSync(exe)) throw Error('Antigravity Desktop kurulu değil');
      child=spawn(exe,['--disable-background-timer-throttling','--disable-renderer-backgrounding','--remote-debugging-port=0','--remote-debugging-address=127.0.0.1'],{windowsHide:true,stdio:'ignore'});
      for(let i=0;i<100;i++) {
        await wait(150);
        if(child.exitCode!==null) throw Error('Önce Antigravity Desktop uygulamasından tamamen çıkın.');
        if(fs.existsSync(active) && fs.statSync(active).mtimeMs>=start) break;
        if(i===99) throw Error('CDP başlatılamadı');
      }
    }
    const [port,ws]=fs.readFileSync(active,'utf8').trim().split(/\r?\n/);
    if(!/^\d+$/.test(port)||!/^\/devtools\/browser\/[a-f0-9-]+$/.test(ws)) throw Error('CDP adresi geçersiz');
    browser=await chromium.connectOverCDP('ws://127.0.0.1:'+port+ws,{timeout:10000});
    const ctx=browser.contexts()[0];
    for(let i=0;i<60;i++) {
      const page=ctx.pages().find(p=>/^http:\/\/127\.0\.0\.1:\d+\//.test(p.url()));
      if(page) {
        if(child) {
          await page.getByTestId('settings-button').waitFor({timeout:30000});
          execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',`
            Add-Type -Namespace Audit -Name Window -MemberDefinition '[DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr hWnd, int command);'
            $window=(Get-Process -Id ${child.pid}).MainWindowHandle
            if ($window -ne 0) { [Audit.Window]::ShowWindowAsync($window, 7) }
          `],{windowsHide:true});
        }
        return await audit(page);
      }
      await wait(250);
    }
    throw Error('Desktop bulunamadı');
  } catch(e) {
    console.error(e.message.slice(0,190));
    report.failed.push({name:'Desktop',reason:e.message.split('\n')[0]});
  } finally {
    if(browser && child) {
      const session=await browser.newBrowserCDPSession().catch(()=>null);
      if(session) await Promise.race([session.send('Browser.close').catch(()=>{}),wait(1500)]);
      await wait(1200);
    }
    if(browser) await Promise.race([browser.close().catch(()=>{}),wait(1000)]);
    if(child && child.exitCode===null) child.kill();
    report.added=Object.keys(report.candidates).filter(k=>!Object.hasOwn(previous.candidates||{},k));
    report.removed=Object.keys(previous.candidates||{}).filter(k=>!Object.hasOwn(report.candidates,k));
    const target=report.failed.length ? output+'.partial' : output;
    fs.writeFileSync(target,JSON.stringify(report,null,2));
    if(!report.failed.length && fs.existsSync(output+'.partial')) fs.unlinkSync(output+'.partial');
    if(report.unavailable?.length) console.log('Aramada bulunamadı',report.unavailable);
    console.log(target,report.pages.length,'ekran',report.added.length,'yeni aday',report.failed.length,'eksik');
    if(report.failed.length) process.exitCode=1;
  }
}
main();

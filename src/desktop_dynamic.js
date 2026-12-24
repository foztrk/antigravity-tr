// Only recognized UI sentences are transformed; arbitrary numbers and content are untouched.
function translateDynamic(text) {
  const launch = /^(Starting|Started) (\d+) subagents?$/.exec(text);
  if (launch) return launch[2] + ' alt ajan ' + (launch[1] === 'Starting' ? 'başlatılıyor' : 'başlatıldı');
  if (/subagent| blocked| timers/.test(text) && text.split(', ').every(part =>
    /^(?:\d+ (?:subagents?(?:\/tasks)?|tasks?) (?:running|blocked)|\d+ blocked|Waiting for \d+ timers)$/.test(part))) {
    return text.replace(/Waiting for (\d+) timers/, '$1 zamanlayıcı bekleniyor')
      .replace(/subagents\/tasks/g, 'alt ajan veya görev').replace(/subagents?/g, 'alt ajan')
      .replace(/tasks?/g, 'görev').replace(/running/g, 'çalışıyor').replace(/blocked/g, 'engellendi');
  }
  const agent = /^(Message from|Open Subagent:|Sent message to) (.+)$/.exec(text);
  if (agent) {
    const label = { 'Message from': 'Gönderen: ', 'Open Subagent:': 'Alt ajanı aç: ', 'Sent message to': 'Mesaj gönderildi: ' };
    const name = agent[2].replace(/^Parent Agent(?= \(|$)/, 'Üst Ajan').replace(/^Task Interviewer(?= \(|$)/, 'Görev Görüşmecisi');
    return label[agent[1]] + name;
  }
  if (text === 'subagent)' || text === 'subagents)') return 'alt ajan)';
  const subagents = /^(\(?)(\d+) subagents?(\)?)$/.exec(text);
  if (subagents) return subagents[1] + subagents[2] + ' alt ajan' + subagents[3];
  const availableCredits = /^Available AI credits:\s*([0-9][0-9.,\u00a0\u202f ]*)$/.exec(text);
  if (availableCredits) return 'Kullanılabilir AI kredisi: ' + availableCredits[1];
  const cookieCount = /^(\d+) cookies?$/.exec(text);
  if (cookieCount) return cookieCount[1] + ' çerez';
  const scheduledModel = /^((?:Gemini|Claude) [\w. -]+) \((Extra High|High|Medium|Low)\)$/.exec(text);
  if (scheduledModel) return scheduledModel[1] + ' (' + ({'Extra High':'Çok Yüksek', High:'Yüksek', Medium:'Orta', Low:'Düşük'}[scheduledModel[2]]) + ')';
  const noSettings = /^No settings match (?:“(.*)”|"(.*)")$/s.exec(text);
  if (noSettings) return '“' + (noSettings[1] ?? noSettings[2]) + '” ile eşleşen ayar yok.';
  const pluginBadge = /^Plugin: ([\w.-]+)$/.exec(text);
  if (pluginBadge) return 'Eklenti: ' + pluginBadge[1];
  const uploadPrompt = /^Allow upload "(.+)" to (https?:\/\/\S+)\?$/.exec(text);
  if (uploadPrompt) return '“' + uploadPrompt[1] + '” dosyasının ' + uploadPrompt[2] + ' adresine yüklenmesine izin verilsin mi?';
  const uploadDetails = /^File: (.+?) To: (https?:\/\/\S+)$/.exec(text);
  if (uploadDetails) return 'Dosya: ' + uploadDetails[1] + ' · Hedef: ' + uploadDetails[2];
  if (text.startsWith('Your plan: ')) return 'Planınız: ' + text.slice('Your plan: '.length);
  const modelEffort = /^(?:(Orchestrator|Orkestratör) )?((?:Gemini|Claude) [\w. -]+?) (Extra High|High|Medium|Low)$/.exec(text);
  if (modelEffort) return (modelEffort[1] ? 'Orkestratör ' : '') + modelEffort[2] + ' ' + ({ 'Extra High': 'Çok Yüksek', High: 'Yüksek', Medium: 'Orta', Low: 'Düşük' }[modelEffort[3]]);
  const editingFile = /^Editing (\S+\.[\w-]+)$/.exec(text);
  if (editingFile) return editingFile[1] + ' düzenleniyor';
  const buildGreeting = /^Hey ([^\r\n]+), what should we build today\?$/.exec(text);
  if (buildGreeting) return 'Merhaba ' + buildGreeting[1] + ', bugün ne geliştirelim?';
  const resumeGreeting = /^Welcome back, ([^\r\n]+)\. Where should we pick up\?$/.exec(text);
  if (resumeGreeting) return 'Tekrar hoş geldiniz, ' + resumeGreeting[1] + '. Nereden devam edelim?';
  const nextGreeting = /^Good to see you, ([^\r\n]+)\. What's next\?$/.exec(text);
  if (nextGreeting) return 'Sizi görmek güzel, ' + nextGreeting[1] + '. Sırada ne var?';
  const modelGroup = /^Models within this group: (.+)$/.exec(text);
  if (modelGroup) return 'Bu gruptaki modeller: ' + modelGroup[1];
  const shortGreeting = /^(Hi |Hello, |Welcome back, |Good to see you, )([^\r\n]+)\.$/.exec(text);
  if (shortGreeting) return ({'Hi ':'Merhaba ', 'Hello, ':'Merhaba ', 'Welcome back, ':'Tekrar hoş geldiniz, ', 'Good to see you, ':'Sizi görmek güzel, '}[shortGreeting[1]]) + shortGreeting[2] + '.';
  const useVoice = /^Use (Fola|Arlo|Cleo|Finn|Gero|Lora|Neno|Olin|Tari)$/.exec(text);
  if (useVoice) return useVoice[1] + ' Sesini Kullan';
  const greeting = /^Hi ([^\r\n]+), what can we get done today\?$/.exec(text);
  if (greeting) return 'Merhaba ' + greeting[1] + ', bugün neler yapalım?';
  const connectorCount = /^(\d+) on( for this conversation)?$/.exec(text);
  if (connectorCount) return connectorCount[2] ? 'Bu konuşmada ' + connectorCount[1] + ' etkin' : connectorCount[1] + ' etkin';
  const toolCount = /^(\d+) tools?$/.exec(text);
  if (toolCount) return toolCount[1] + ' araç';
  const deleteMcp = /^Are you sure you want to delete (.+)\? This will remove it from your MCP configuration\.$/.exec(text);
  if (deleteMcp) return deleteMcp[1] + ' adlı sunucuyu silmek istediğinizden emin misiniz? Bu işlem sunucuyu MCP yapılandırmanızdan kaldırır.';
  const uriError = /^Uri: ("[^"\r\n]+")[:] unknown uri scheme \(error ID: ([A-Za-z0-9-]+)\)$/.exec(text);
  if (uriError) return 'URI: ' + uriError[1] + ': bilinmeyen URI şeması (hata kimliği: ' + uriError[2] + ')';
  const projectCount = /^(\d+) projects?$/.exec(text);
  if (projectCount) return projectCount[1] + ' proje';
  const remaining = /^(\d+(?:[.,]\d+)?)% left$/.exec(text);
  if (remaining) return '%' + remaining[1] + ' kaldı';
  // Translate known tool status templates, preserving their paths and queries verbatim.
  const toolLabels = { 'Running command': 'Komut çalıştırılıyor', 'Searching': 'Aranıyor', 'Generating image': 'Görsel oluşturuluyor' };
  if (Object.prototype.hasOwnProperty.call(toolLabels, text)) return toolLabels[text];
  let toolStatus = /^Finding files in (.+)$/.exec(text);
  if (toolStatus) return 'Dosyalar aranıyor: ' + toolStatus[1];
  toolStatus = /^Searching the web for ("(?:[^"\\]|\\.)*")$/.exec(text);
  if (toolStatus) return 'Web’de aranıyor: ' + toolStatus[1];
  toolStatus = /^Searching (.+) for ("(?:[^"\\]|\\.)*")$/.exec(text);
  if (toolStatus) return toolStatus[1] + ' içinde aranıyor: ' + toolStatus[2];
  const versionLabel = /^Version (\d+\.\d+\.\d+)$/.exec(text);
  if (versionLabel) return 'Sürüm ' + versionLabel[1];
  const ultraQuota = /^Your plan's baseline quota will refresh on (.+?)\. You can upgrade to a Google AI Ultra plan to receive higher rate limits\.(?: See plans\.)?$/.exec(text);
  if (ultraQuota) return 'Planınızın temel kotası ' + ultraQuota[1] + ' tarihinde yenilenecek. Daha yüksek kullanım limitleri için Google AI Ultra planına geçebilirsiniz.' + (text.endsWith('See plans.') ? ' Planları Görüntüle.' : '');
  const feedbackAccount = /^Send feedback as (.+@[^ ]+)$/.exec(text);
  if (feedbackAccount) return feedbackAccount[1] + ' Hesabıyla Geri Bildirim Gönder';
  const enabledTools = /^(\d+) tools? enabled$/.exec(text);
  if (enabledTools) return enabledTools[1] + ' Araç Etkin';
  const seeMore = /^(\+\s*)?See (\d+) more$/.exec(text);
  if (seeMore) return (seeMore[1] || '') + seeMore[2] + ' Tane Daha Göster';
  const workedDuration = /^Worked for (\d+h(?: \d+m)?|\d+m(?: \d+s)?)$/.exec(text);
  if (workedDuration) return workedDuration[1].replace(/[hms]/g, unit => ({h:' saat',m:' dakika',s:' saniye'}[unit])) + ' çalıştı';
  const ago = /^(\d+)(s|m|h|d) ago$/.exec(text);
  if (ago) return ago[1] + ' ' + ({s:'Saniye',m:'Dakika',h:'Saat',d:'Gün'}[ago[2]]) + ' Önce';
  const seeAll = /^See all \((\d+)\)$/.exec(text);
  if (seeAll) return 'Tümünü Gör (' + seeAll[1] + ')';
  const moreLines = /^(\+?\d+) more lines$/.exec(text);
  if (moreLines) return moreLines[1] + ' Satır Daha';
  const agentEdits = /^(.+) \(all agent edits\)$/.exec(text);
  if (agentEdits) return agentEdits[1] + ' (Tüm Ajan Düzenlemeleri)';
  const runningTasks = /^(\d+) tasks? running$/.exec(text);
  if (runningTasks) return runningTasks[1] + ' Görev Çalışıyor';
  const completedTask = /^(.+) finished$/.exec(text);
  if (completedTask) return completedTask[1] + ' Tamamlandı';
  const questionCount = /^(\d+) questions?$/.exec(text);
  if (questionCount) return questionCount[1] + ' Soru';
  const asked = /^Asked (\d+) questions?$/.exec(text);
  if (asked) return asked[1] + ' Soru Soruldu';
  const asking = /^Asking (\d+) questions?$/.exec(text);
  if (asking) return asking[1] + ' Soru Soruluyor';
  if (/^\(Recommended\)(?=\s|$)/.test(text)) return text.replace(/^\(Recommended\)/, '(Önerilen)');
  const worked = /^Worked for (\d+)s$/.exec(text);
  if (worked) return worked[1] + ' saniye çalıştı';
  const stepProgress = /^(\d+\/\d+) steps?$/.exec(text);
  if (stepProgress) return stepProgress[1] + ' adım';
  const showMore = /^Show (\d+) More$/.exec(text);
  if (showMore) return showMore[1] + ' Tane Daha Göster';
  const completedActivities = {
    explored: 'İnceleme Yapıldı', 'explored files': 'Dosyalar İncelendi',
    'ran command': 'Komut Çalıştırıldı', 'ran commands': 'Komutlar Çalıştırıldı',
    'edited file': 'Dosya Düzenlendi', 'edited files': 'Dosyalar Düzenlendi',
  };
  const completedParts = text.toLowerCase().split(', ');
  if (completedParts.every(part => Object.prototype.hasOwnProperty.call(completedActivities, part))) return completedParts.map(part => completedActivities[part]).join(', ');
  const activityParts = text.split(', ');
  const activities = { 'Exploring file': 'Dosya inceleniyor', 'Exploring files': 'Dosyalar inceleniyor', 'running commands': 'komutlar çalıştırılıyor', 'editing file': 'dosya düzenleniyor', 'editing files': 'dosyalar düzenleniyor' };
  if (activityParts.length && activityParts.every(part => Object.prototype.hasOwnProperty.call(activities, part))) return activityParts.map(part => activities[part]).join(', ');
  const explored = /^Explored (\d+ files?(?:, \d+ tasks?)?)(?:, ran (\d+) commands?)?$/.exec(text);
  if (explored) return explored[1].replace(/files?/g, 'dosya').replace(/tasks?/g, 'görev') + ' incelendi' + (explored[2] ? ', ' + explored[2] + ' komut çalıştırıldı' : '');
  const runningCommands = /^Running (\d+) commands?$/.exec(text);
  if (runningCommands) return runningCommands[1] + ' komut çalıştırılıyor';
  const ranCommands = /^Ran (\d+) commands?$/.exec(text);
  if (ranCommands) return ranCommands[1] + ' komut çalıştırıldı';
  const commandAction = /^(Ran|Run|Canceled) ((?:python|node|npm|git|powershell|pwsh|Get-ChildItem|Get-Content|Select-String) .+)$/.exec(text);
  if (commandAction) return ({ Ran: 'Çalıştırıldı: ', Run: 'Çalıştır: ', Canceled: 'İptal edildi: ' }[commandAction[1]]) + commandAction[2];
  const taskAction = /^(Checked|Killed) task (.+)$/.exec(text);
  if (taskAction) return (taskAction[1] === 'Checked' ? 'Görev kontrol edildi: ' : 'Görev sonlandırıldı: ') + taskAction[2];
  const analyzed = /^Analyzed (.+)$/.exec(text);
  if (analyzed) return 'İncelendi: ' + analyzed[1];
  const retry = /^Model unavailable, retrying in (\d+)s \(attempt (\d+)\/(\d+)\)(\.\.\.|…)$/.exec(text);
  if (retry) return 'Model kullanılamıyor; ' + retry[1] + ' saniye sonra yeniden denenecek (deneme ' + retry[2] + '/' + retry[3] + ')' + retry[4];
  const thought = /^(Thinking for|Thought for|Thinking \()\s*(\d+(?:[.,]\d+)?)s(?:\)(?:…|\.\.\.)?)?$/.exec(text);
  if (thought) return thought[2] + (thought[1] === 'Thought for' ? ' saniye düşündü' : ' saniyedir düşünüyor');
  if (/^Running\s+\S/.test(text)) return text.replace(/^Running/, 'Çalıştırılıyor:');
  const updatedTime = /^Updated (\d{1,2}:\d{2})$/.exec(text);
  if (updatedTime) return 'Güncellendi: ' + updatedTime[1];
  const consentPrefix = /^Yes, I agree to help improve Antigravity by allowing Google to collect and use my\s+Interactions data, subject to the(?=\s|$)/;
  if (consentPrefix.test(text)) return text.replace(consentPrefix, 'Evet, Google’ın etkileşim verilerimi aşağıdaki koşullara tabi olarak toplamasına ve kullanmasına izin vererek Antigravity’nin geliştirilmesine katkıda bulunmayı kabul ediyorum:');

  const updated = /^Updated (\d{1,2} [A-Za-zÇçĞğİıÖöŞşÜü.]+, \d{1,2}:\d{2})$/.exec(text);
  if (updated) return 'Güncellendi: ' + updated[1];
  const baselineQuota = /^Your plan's baseline quota will refresh on (.+?)\.(?: To continue using this model now, enable AI Credit overages\.)?$/.exec(text);
  if (baselineQuota) return 'Planınızın temel kotası ' + baselineQuota[1] + ' tarihinde yenilenecek.' + (text.endsWith('enable AI Credit overages.') ? ' Bu modeli şimdi kullanmaya devam etmek için AI kredisiyle kota aşımını etkinleştirin.' : '');
  if (text === 'tokens (') return 'token (';
  const breakdown = /^Show (\d+) breakdowns?$/.exec(text);
  if (breakdown) return breakdown[1] + ' Ayrıntıyı Göster';
  const tokenBudget = /^([\d.,]+\s*\/\s*[\d.,]+) tokens (\([\d.,]+%\))$/.exec(text);
  if (tokenBudget) return tokenBudget[1] + ' token ' + tokenBudget[2];
  const changedFiles = /^(\d+) files? changed$/.exec(text);
  if (changedFiles) return changedFiles[1] + ' Dosya Değiştirildi';
  const readAll = /^Mark all (\d+) conversations as read$/.exec(text);
  if (readAll) return readAll[1] + ' Konuşmanın Tümünü Okundu Olarak İşaretle';
  const credits = /^Available AI Credits:\s*([\d.,]+)$/.exec(text);
  if (credits) return 'Kullanılabilir AI Kredisi: ' + credits[1];
  if (text === 'tokens)') return 'token)';
  function duration(value) {
    if (!/^(?:\d+\s*(?:days?|hours?|minutes?|seconds?|d|h|m|s)(?:,?\s*|$))+$/.test(value)) return null;
    value = value.replace(/([dhms])(?=\d)/g, '$1 ');
    return value.replace(/(\d+)\s*(days?|hours?|minutes?|seconds?|d|h|m|s)\b/g,
      (_, n, unit) => n + ' ' + ({ d: 'gün', h: 'saat', m: 'dakika', s: 'saniye' }[unit[0]]));
  }
  const quotaReached = /^(Error\s+)?Individual quota reached\. Please upgrade your subscription to increase your limits\. Resets in (.+)\.$/.exec(text);
  const fiveHourQuota = /^(?:(Error|Hata)\s*:?\s+)?5-hour third-party usage limit reached\. Switch to Gemini models or wait for your limit to reset\.?(?: Resets in (.+)\.)?$/i.exec(text);
  if (fiveHourQuota) {
    const time = fiveHourQuota[2];
    return (fiveHourQuota[1] ? 'Hata: ' : '') + 'Üçüncü taraf modeller için beş saatlik kullanım limitine ulaştınız. Gemini modellerine geçin veya limitinizin yenilenmesini bekleyin.' + (time ? ' Limit ' + (duration(time) || time) + ' sonra yenilenir.' : '');
  }
  const thirdPartyQuota = /^(?:(Error|Hata)\s+)?Third-party quota reached\. Please switch to Gemini models or upgrade your subscription to increase your limits\.(?: Resets in (.+)\.)?$/.exec(text);
  if (thirdPartyQuota) {
    const time = thirdPartyQuota[2] && duration(thirdPartyQuota[2]);
    if (!thirdPartyQuota[2] || time) return (thirdPartyQuota[1] ? 'Hata: ' : '') + 'Üçüncü taraf model kotasına ulaştınız. Gemini modellerine geçin veya kullanım limitlerinizi artırmak için aboneliğinizi yükseltin.' + (time ? ' Kota ' + time + ' sonra yenilenir.' : '');
  }
  if (quotaReached) {
    const time = duration(quotaReached[2]);
    if (time) return (quotaReached[1] ? 'Hata: ' : '') + 'Kişisel kotanıza ulaştınız. Kullanım limitlerinizi artırmak için aboneliğinizi yükseltin. Kota ' + time + ' sonra yenilenir.';
  }
  const workSummary = /^Worked for (.+?)\s*[·•]\s*(\d+) updates?$/.exec(text);
  if (workSummary) {
    const time = duration(workSummary[1]);
    if (time) return time + ' çalıştı · ' + workSummary[2] + ' güncelleme';
  }
  const updates = /^(\d+) updates?$/.exec(text);
  if (updates) return updates[1] + ' güncelleme';
  if (/^Error ID: [\w-]+$/.test(text)) return 'Hata Kimliği: ' + text.slice('Error ID: '.length);
  const weeklyReset = /^Weekly limit, resets in (.+)$/.exec(text);
  if (weeklyReset) {
    const time = duration(weeklyReset[1]);
    if (time) return 'Haftalık limit, ' + time + ' sonra yenilenir';
  }
  let match = /^Resets in (.+)$/.exec(text);
  if (match) { const time = duration(match[1]); return time ? time + ' sonra yenilenir' : text; }
  match = /^You have hit your weekly limit, the 5-hour limit does not currently apply\. Your weekly limit will fully refresh in (.+)\.$/.exec(text);
  if (match) { const time = duration(match[1]); return time ? 'Haftalık limitinize ulaştınız; beş saatlik limit şu anda geçerli değil. Haftalık limitiniz ' + time + ' sonra tamamen yenilenir.' : text; }
  match = /^(Claude (?:Sonnet|Opus) [\d.]+|GPT-OSS \d+B) \((Thinking|Medium|High|Low)\)$/.exec(text);
  if (match) return match[1] + ' (' + ({ Thinking: 'Düşünme', Medium: 'Orta', High: 'Yüksek', Low: 'Düşük' }[match[2]]) + ')';
  match = /^You have used some of your (weekly|5-hour) limit, it will fully refresh in (.+)\.$/.exec(text);
  if (match) {
    const time = duration(match[2]);
    return time ? (match[1] === 'weekly' ? 'Haftalık' : 'Beş saatlik') + ' limitinizin bir kısmını kullandınız. Limit ' + time + ' sonra tamamen yenilenir.' : text;
  }
  match = /^You have hit your 5-hour limit, so the weekly limit does not currently apply\. Your 5-hour limit will refresh in (.+)\.$/.exec(text);
  if (match) { const time = duration(match[1]); return time ? 'Beş saatlik limitinize ulaştınız; haftalık limit şu anda geçerli değil. Beş saatlik limitiniz ' + time + ' sonra yenilenir.' : text; }
  match = /^You have hit your (weekly|5-hour) limit, it (?:will refresh|refreshes) in (.+)\. If on a supported paid plan, you can use AI credits in the interim( or upgrade to a higher tier)?\.$/.exec(text);
  if (match) {
    const time = duration(match[2]);
    return time ? (match[1] === 'weekly' ? 'Haftalık' : 'Beş saatlik') + ' limitinize ulaştınız. Limit ' + time + ' sonra yenilenir. Desteklenen ücretli bir plandaysanız bu sırada AI kredilerini kullanabilirsiniz' + (match[3] ? ' veya daha yüksek bir plana geçebilirsiniz.' : '.') : text;
  }
  match = /^(\(?[\d.,]+) tokens(\)?)$/.exec(text);
  if (match) return match[1] + ' token' + match[2];
  return text;
}
module.exports = { translateDynamic };

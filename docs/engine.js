/* ScamShield MY v1.6: local, explainable heuristics. No network requests. */
(function (root) {
  'use strict';
  const rules = [
    { title: 'Sensitive information mentioned', detail: 'Requests for OTPs, TACs, passwords or banking PINs deserve caution. Never disclose these to someone who contacts you.', pattern: /\b(?:otp|tac|pin|password|passcode|verification code|security code|kata laluan|kod pengesahan|kod keselamatan|nombor pin)\b/i, weight: 2 },
    { title: 'Pressure or urgency', detail: 'Scammers may rush you into acting before you have time to verify the request.', pattern: /\b(?:urgent|immediately|act now|right now|within \d+ (?:hours?|minutes?)|limited time|last chance|segera|sekarang|terakhir|dalam masa \d+ (?:jam|minit)|jangan berlengah)\b/i, weight: 1 },
    { title: 'Prize, reward or easy money', detail: 'Unexpected prizes or promises of effortless income may be used to attract victims.', pattern: /\b(?:congratulations|you (?:have )?won|claim (?:your|a) (?:prize|reward)|lottery|guaranteed returns?|easy money|free money|tahniah|menang|hadiah|cabutan bertuah|pulangan dijamin|duit mudah)\b/i, weight: 1 },
    { title: 'Payment or transfer mentioned', detail: 'Verify any payment request independently, especially fees for jobs, rewards or parcel delivery.', pattern: /\b(?:deposit|upfront fee|processing fee|transfer|payment|pay now|bank in|bayaran|pindahan|pindah wang|yuran|wang pendahuluan|bayar)\b/i, weight: 1 },
    { title: 'Link or click instruction', detail: 'Do not open unexpected links. Go to the organization using an address or app you already trust.', pattern: /https?:\/\/|www\.|\b(?:click|tap the link|open the link|klik|pautan|tekan link)\b/i, weight: 1 },
    { title: 'Threat or account restriction', detail: 'Scammers can imitate authorities or banks and threaten consequences. Verify independently.', pattern: /\b(?:account (?:suspended|blocked|frozen)|suspend your account|arrest warrant|legal action|police case|akaun (?:disekat|dibekukan|digantung)|waran tangkap|tindakan undang-undang|tangkap anda)\b/i, weight: 2 },
    { title: 'Unusual app or remote access request', detail: 'Do not install APK files or grant remote control because a stranger tells you to.', pattern: /\b(?:apk|anydesk|teamviewer|remote access|remote control|screen sharing|install (?:this|the) app|pasang aplikasi|akses jauh|kongsi skrin)\b/i, weight: 2 },
    { title: 'Secrecy or isolation', detail: 'A request to hide an interaction from trusted people is a warning sign.', pattern: /\b(?:don.t tell anyone|do not tell anyone|keep this secret|jangan beritahu|jangan bagitahu|rahsiakan)\b/i, weight: 1 }
  ];
  // Category hints are separate from the warning count; avoid double-counting them.
  const categories = [
    { id: "job", title: "Possible job or task scam", advice: "Verify the vacancy using the employer's official website. Do not pay to get a job, unlock tasks or release commissions.", context: /\b(?:job|vacancy|recruit(?:er|ment)?|part[ -]time|task[s]?|commission[s]?|internship|kerja|jawatan|tugasan|komisen|gaji|pendapatan sambilan)\b/i, signal: /\b(?:upfront|registration fee|training fee|deposit|top[ -]?up|unlock|pay first|easy money|guaranteed income|yuran|bayaran pendahuluan|bayar dahulu|bayar dulu|modal|tambah nilai|buka tugasan)\b/i },
    { id: "parcel", title: "Possible parcel or delivery scam", advice: "Check your tracking number in the courier's official app or website. Do not pay through a message link.", context: /\b(?:parcel|package|courier|delivery|shipping|customs|bungkusan|kurier|penghantaran|kastam|pos laju|j&t)\b/i, signal: /\b(?:fee|pay|payment|held|failed|reschedule|redelivery|update address|verify address|bayar|bayaran|yuran|ditahan|gagal|alamat|kemas kini|klik|pautan)\b/i },
    { id: "bank", title: "Possible bank or account impersonation", advice: "Contact your bank through its official app or the number on your card. Never disclose security codes or approve unfamiliar transactions.", context: /\b(?:bank|banking|maybank|cimb|rhb|ambank|bsn|bank islam|account|akaun|kad kredit|credit card|debit card)\b/i, signal: /\b(?:otp|tac|password|pin|blocked|frozen|suspended|verify|update|security code|disekat|dibekukan|digantung|sahkan|kata laluan|kod pengesahan|kemas kini)\b/i },
    { id: "investment", title: "Possible investment scam", advice: "Do not transfer money based on promised profits. Independently verify the provider using the Securities Commission Malaysia Investment Checker.", context: /\b(?:invest(?:ment|or|ing)?|trading|forex|crypto(?:currency)?|profit|pelabur(?:an)?|melabur|saham|keuntungan|pulangan)\b/i, signal: /\b(?:guaranteed|risk[ -]free|zero risk|no risk|double your money|high returns?|fast profit|guaranteed profit|dijamin|jaminan untung|tanpa risiko|takkan rugi|tidak akan rugi|untung cepat|pulangan tinggi|deposit|yuran pengeluaran|withdrawal fee)\b/i },
    { id: "authority", title: "Possible authority impersonation", advice: "End the conversation and independently contact the relevant authority. Do not transfer money to avoid arrest or an alleged investigation.", context: /\b(?:police|court|tax officer|lhdn|pdrm|officer|polis|mahkamah|pegawai|suruhanjaya|kastam)\b/i, signal: /\b(?:arrest|warrant|investigation|money laundering|legal action|fine|deposit|transfer|tangkap|waran|siasatan|pengubahan wang|denda|pindahan|bayar)\b/i },
    { id: "family", title: "Possible family or friend impersonation", advice: "Call your relative or friend on their usual number before sending any money. Ask someone you trust if you cannot reach them.", context: /\b(?:new number|new phone|lost my phone|broken phone|old number|nombor baru|nombor baharu|telefon rosak|telefon hilang|nombor lama|anak awak|anak mak|anak ayah|hi mum|hi mom|hi dad|mak ini|ayah ini)\b/i, signal: /\b(?:money|transfer|pay|bank in|urgent|help me|wang|duit|bayar|pindah|tolong|segera|pinjam)\b/i },
    { id: "loan", title: "Possible advance-fee loan scam", advice: "Do not pay to release a loan. Verify the lender independently using the appropriate regulator and official contact details.", context: /\b(?:loan|lender|financing|pinjaman|pembiayaan|kredit)\b/i, signal: /\b(?:upfront|advance fee|processing fee|release fee|deposit|insurance fee|yuran pemprosesan|bayar dahulu|bayar dulu|yuran|wang pendahuluan|bayaran pendahuluan)\b/i },
    { id: "recovery", title: "Possible scam recovery fraud", advice: "Do not pay someone who claims they can recover lost money for a fee. Contact your bank and official reporting channels.", context: /\b(?:recover (?:your|lost|stolen) (?:money|funds)|recover losses|refund scam losses|get your money back|dapatkan semula wang|pulangkan wang yang hilang|wang scam|wang ditipu|pulih wang)\b/i, signal: /\b(?:fee|deposit|upfront|pay|tax|bayar|yuran|cukai|bayaran)\b/i },
    { id: "prize", title: "Possible prize or reward scam", advice: "Do not pay or share codes to claim an unexpected prize. Verify the promotion through the organizer's official channel.", context: /\b(?:prize|reward|lottery|giveaway|winner|won|hadiah|ganjaran|menang|cabutan bertuah)\b/i, signal: /\b(?:fee|pay|payment|deposit|otp|tac|click|claim|bayar|yuran|pautan|klik|tuntut)\b/i },
    { id: "malware", title: "Possible malicious app or remote-access scam", advice: "Do not install unknown apps, APKs or remote-access tools on request. Verify with the organization first using its official app or website.", context: /\b(?:apk|anydesk|teamviewer|remote access|remote control|screen sharing|akses jauh|kongsi skrin)\b/i, signal: /\b(?:install|download|enable|allow|grant|open|send|click|pasang|muat turun|benarkan|buka|klik|tekan)\b/i }
  ];
  function normalizeMessage(text) {
    return text.normalize('NFKC').replace(/[\u200b-\u200d\u2060\ufeff]/g, '').replace(/[\t\r\n]+/g, ' ').replace(/ +/g, ' ');
  }
  const extraRules = [
    { title: 'Direct request for sensitive information', detail: 'A request to send or enter an OTP, PIN or password is particularly concerning. Verify independently before taking any action.', pattern: /\b(?:please\s+(?:send|provide|share|enter|give)|(?:send|provide|enter|give|share)\s+(?:me|us|your)|sila\s+(?:beri(?:kan)?|hantar|masukkan|kongsi)|(?:beri(?:kan)?|hantar|masukkan)\s+(?:nombor|kod|otp|tac|pin|kata laluan))\b[^.!?;]{0,42}\b(?:otp|tac|pin|password|passcode|verification code|kata laluan|kod pengesahan)\b|\b(?:masukkan|hantar|berikan|kongsi|enter|send|share)\s+(?:otp|tac|pin|password|kata laluan)\b/i, weight: 4 },
    { title: 'Advance payment or release fee', detail: 'Demands for money before you can receive a job, loan, prize or withdrawal should be independently verified.', pattern: /\b(?:upfront fee|advance fee|registration fee|withdrawal fee|release fee|pay first|pay before|bayar dahulu|bayar dulu|yuran pendaftaran|yuran pengeluaran|bayaran pendahuluan|wang pendahuluan)\b/i, weight: 2 },
    { title: 'Promise of unusually low risk or guaranteed income', detail: 'Promises of guaranteed profit or no risk can be misleading. Do not send money based on a promise.', pattern: /\b(?:guaranteed (?:income|profit|returns?)|risk[ -]free|no risk|zero risk|double your money|untung dijamin|keuntungan dijamin|pulangan dijamin|tanpa risiko|takkan rugi|tidak akan rugi)\b/i, weight: 2 }
  ];
  function classify(findings) {
    const points = findings.reduce((sum, f) => sum + f.weight, 0);
    return points >= 4 ? 'high' : points > 0 ? 'caution' : 'none';
  }
  function scanMessage(message) {
    if (typeof message !== 'string' || !message.trim()) return { error: 'Please enter a message to analyze.' };
    // Reject oversized inputs instead of silently skipping the end.
    if (message.length > 10000) return { error: 'Enter a message of 10,000 characters or fewer.' };
    const normalized = normalizeMessage(message);
    const direct = extraRules[0];
    // Exclude a few common negative instructions from the stronger direct-request rule.
    // This is not a full natural-language negation parser.
    const directMatch = [...normalized.matchAll(new RegExp(direct.pattern.source,'gi'))].some(m =>
      !/\b(?:never|do not|don['’]t|jangan|usah|tidak perlu)(?:\s+[\w'-]+){0,2}\s*$/i.test(normalized.slice(Math.max(0,m.index-35),m.index)));
    const findings = [...rules, ...extraRules.slice(1)].filter(rule => rule.pattern.test(normalized) && !(directMatch && rule === rules[0])).map(({ title, detail, weight }) => ({ title, detail, weight }));
    if (directMatch) findings.unshift({title:direct.title,detail:direct.detail,weight:direct.weight});
    const patterns = categories.filter(c => c.context.test(normalized) && c.signal.test(normalized)).map(({id,title,advice}) => ({id,title,advice}));
    // Parse only explicit links, never fetch or follow them. Report the aggregate, not private URL tokens.
    const urls = [...new Set((normalized.match(/https?:\/\/[^\s<>"']+/gi) || []).map(u => u.replace(/[),.!?;]+$/, '')))];
    const inspected = urls.slice(0,5).map(scanURL);
    const flagged = inspected.some(r => r.error || r.findings.length > 0);
    if (flagged) findings.push({ title:'Embedded link has structural warnings', detail:'At least one web address in the message triggered structural warnings or could not be parsed. Use the URL checker to inspect each address separately. No links were opened.', weight:1 });
    if (/[\u061c\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/.test(message)) findings.push({title:'Hidden formatting characters',detail:'Invisible or direction-changing characters can disguise text. Review the original message carefully.',weight:1});
    const level = classify(findings);
    return { level: level === 'none' && patterns.length ? 'caution' : level, findings, patterns, linkCount: inspected.length, moreLinks: urls.length > 5 };
  }
  const shorteners = new Set(['bit.ly', 'tinyurl.com', 't.co', 'is.gd', 'cutt.ly', 'rb.gy', 'ow.ly', 'shorturl.at', 'rebrand.ly', 'buff.ly']);
  function scanURL(value) {
    if (typeof value !== 'string' || !value.trim()) return { error: 'Please enter a web address.' };
    if (/[\u0000-\u001f\u007f]/.test(value)) return { error: 'Enter just one URL, without spaces or control characters.' };
    const raw = value.trim();
    if (raw.length > 4096) return { error: 'Enter a web address of 4,096 characters or fewer.' };
    if (/\s|[\u0000-\u001f\u007f]/.test(raw)) return { error: 'Enter just one URL, without spaces or control characters.' };
    if (/^[a-z][a-z\d+.-]*:/i.test(raw) && !/^https?:\/\//i.test(raw) && !/^[a-z\d.-]+\.([a-z\d-]+):\d+(?:[/?#]|$)/i.test(raw)) return { error: 'Only HTTP and HTTPS web addresses can be checked. Do not open unfamiliar links.' };
    let parsed;
    try {
      parsed = new URL(/^https?:\/\//i.test(raw) ? raw : 'https://' + raw);
      if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname || (!parsed.hostname.includes('.') && !parsed.hostname.includes(':'))) throw new Error('Invalid address');
    } catch (_) { return { error: 'This does not look like a valid public web address. Check the format and try again.' }; }
    const hostname = parsed.hostname.toLowerCase();
    const findings = [];
    const add = (title, detail, weight=1) => findings.push({ title, detail, weight });
    if (!/^https?:\/\//i.test(raw)) add('Protocol not provided', 'The scheme was omitted. The checker assumed HTTPS only to parse the address; it did not verify a connection.');
    if (parsed.protocol === 'http:') add('Unencrypted HTTP address', 'HTTP does not provide HTTPS transport encryption. HTTPS alone does not establish trust either.');
    if (parsed.username || parsed.password || /@/.test(raw.split(/[?#]/)[0].split('/').slice(0,3).join('/'))) add('User-information or @ symbol', 'Text before @ can disguise the actual destination. Inspect the hostname shown below.', 2);
    if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname) || hostname.startsWith('[')) add('IP address instead of a named domain', 'An IP address may be legitimate but can make it harder to identify the organization.');
    if (hostname.split('.').some(part => part.startsWith('xn--')) || /[^\x00-\x7f]/.test(raw.split(/[/?#]/).slice(0,3).join('/'))) add('Internationalized or unusual characters', 'Some characters can resemble other letters. Internationalized domains may also be legitimate.', 2);
    if (shorteners.has(hostname.replace(/^www\./,''))) add('Shortened link', 'The final destination is hidden. This checker will not follow or expand the link.');
    if (hostname.split('.').length >= 5) add('Many hostname labels', 'Long or complex hostnames can hide the actual organization. Verify the address independently.');
    if (raw.length > 120) add('Long web address', 'Long links can be difficult to inspect. Length alone does not indicate fraud.');
    if (parsed.port) add('Non-default port', 'An unusual port may be legitimate but should be checked if the link is unexpected.');
    if (/\b(?:verify|login|secure|claim|update|hadiah|semak|banking)\b/i.test(hostname + parsed.pathname)) add('Account or reward wording', 'Words such as verify, login or claim may appear in phishing links and also in legitimate sites.');
    if (/\\/.test(raw)) add('Backslash in address', 'Browsers may interpret backslashes differently from what you expect. Check the displayed hostname.', 2);
    if (/\.(?:apk|exe|msi|scr)(?:$|\/)/i.test(parsed.pathname)) add('Potential executable download', 'Avoid installing software obtained from unexpected links.', 2);
    if (/%(?:0[0-9a-f]|1[0-9a-f]|7f|e2%80%(?:8[bcdef]|a[abcde]))|[\u200b-\u200f\u202a-\u202e\u2066-\u2069]/i.test(raw)) add('Encoded or invisible characters', 'Encoded control characters or invisible text can make addresses harder to inspect. Do not open an unexpected address.', 2);
    if ([...parsed.searchParams.values()].some(v => { try { return /^https?:\/\//i.test(v) && new URL(v).hostname.toLowerCase() !== hostname; } catch (_) { return false; } })) add('External destination in URL parameters', 'This address contains an explicit link to another hostname in its query parameters. It may be legitimate, but the checker does not follow redirects.');
    if (/\.(?:mobileconfig|ipa|xapk|apks)(?:$|\/)/i.test(parsed.pathname)) add('Potential mobile configuration download', 'Unexpected mobile configuration or application packages may change device settings or install software. Verify the source independently.', 2);
    return { level: classify(findings), findings, hostname };
  }
  const api = { scanMessage, scanURL };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ScamShield = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

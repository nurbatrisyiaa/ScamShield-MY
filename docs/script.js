'use strict';
const $ = id => document.getElementById(id);
const root = document.documentElement;
const getPref = key => { try { return localStorage.getItem(key); } catch (_) { return null; } };
const savePref = (key, value) => { try { localStorage.setItem(key, value); } catch (_) { /* preferences are optional */ } };

// Preferences: only theme, text size and language are persisted, never scanned content.
let language = getPref('scamshield-language') === 'ms' ? 'ms' : 'en';
const t = text => language === 'ms' && Object.hasOwn(BM, text) ? BM[text] : text;
// Remember the original static text nodes, keeping icons and markup intact.
const staticText = [];
const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
while (walker.nextNode()) {
  const node = walker.currentNode;
  const original = node.nodeValue;
  if (!node.parentElement.closest('script, style') && Object.hasOwn(BM, original.trim())) {
    staticText.push({node, original});
  }
}
const staticAttrs = [];
document.querySelectorAll('[aria-label], [title], [placeholder], [alt]').forEach(el => {
  if (['theme-toggle', 'text-toggle', 'language-toggle'].includes(el.id)) return;
  for (const name of ['aria-label', 'title', 'placeholder', 'alt']) {
    const original = el.getAttribute(name);
    if (original && Object.hasOwn(BM, original)) staticAttrs.push({el, name, original});
  }
});
function updatePreferenceLabels() {
  $('theme-toggle').setAttribute('aria-label', t(root.dataset.theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'));
  $('theme-toggle').title = t('Switch theme');
  $('text-toggle').setAttribute('aria-label', t(root.dataset.large === 'true' ? 'Use standard text size' : 'Use larger text'));
  $('text-toggle').title = $('text-toggle').getAttribute('aria-label');
}

function setTheme(theme) {
  root.dataset.theme = theme;
  const light = theme === 'light';
  $('theme-icon').setAttribute('href', light ? '#moon' : '#sun');
  updatePreferenceLabels();
  savePref('scamshield-theme', theme);
}
const storedTheme = getPref('scamshield-theme');
setTheme(storedTheme === 'light' || storedTheme === 'dark' ? storedTheme : (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));
$('theme-toggle').addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'));
function setLarge(large) {
  root.dataset.large = String(large);
  $('text-toggle').setAttribute('aria-pressed', String(large));
  updatePreferenceLabels();
  savePref('scamshield-large', String(large));
}
setLarge(getPref('scamshield-large') === 'true');
$('text-toggle').addEventListener('click', () => setLarge(root.dataset.large !== 'true'));

// Navigation: each section has an addressable hash; browser back/forward works.
const pages = ['home','scan','qr','url','learn','help'];
function showPage(focus = false) {
  const requested = location.hash.slice(1);
  const page = pages.includes(requested) ? requested : 'home';
  pages.forEach(name => { $('page-' + name).hidden = name !== page; });
  document.querySelectorAll('[data-nav]').forEach(link => {
    if (link.dataset.nav === page) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  if (focus) { $('main').focus({ preventScroll: true }); window.scrollTo(0,0); }
}
window.addEventListener('hashchange', () => { if (location.hash !== '#main') showPage(true); });
showPage();

// Results are built using textContent, not HTML interpolation of user input.
function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = t(text);
  if (className) el.className = className;
  return el;
}
const titles = { high:'Multiple or serious warning signs', caution:'Potential warning signs', none:'No matching warning signs' };
function renderResult(target, result, kind) {
  target.replaceChildren();
  target.hidden = false;
  target.dataset.level = result.error ? 'caution' : result.level;
  target.append(element('p', 'Screening result', 'result-label'));
  if (result.error) { target.append(element('h2','Check your input'),element('p',result.error)); return; }
  target.append(element('h2',titles[result.level]));
  if (result.hostname) target.append(element('p',t('Hostname: ') + result.hostname,'hostname'));
  target.append(element('p', language === 'ms' ? `${result.findings.length} tanda amaran umum dikesan. Ini bukan pengesahan bahawa sesuatu itu scam.` : `${result.findings.length} general warning sign${result.findings.length === 1 ? '' : 's'} identified. This is not a verified scam verdict.`));
  if (result.findings.length) {
    const list = element('ul');
    result.findings.forEach(f => {
      const li = element('li'); li.append(element('strong',t(f.title) + ': '),document.createTextNode(t(f.detail))); list.append(li);
    });
    target.append(list);
  } else if (!result.patterns?.length) target.append(element('p','The screening rules did not find a match. A scam can still pass this check.'));
  if (result.patterns?.length) {
    const patterns = element('section',undefined,'pattern-panel');
    patterns.append(element('h3','Possible scam patterns'),element('p','Patterns are matched by combinations of words, not confirmed identities or verified scam reports.','hint'));
    result.patterns.forEach(p => { const item = element('div',undefined,'pattern-item'); item.append(element('strong',p.title),element('p',p.advice)); patterns.append(item); });
    target.append(patterns);
  }
  if (result.linkCount) target.append(element('p',t('Embedded links checked locally')+': '+result.linkCount,'hint'));
  if (result.moreLinks) target.append(element('p','Only up to five explicit HTTP(S) links are inspected. Copy any others into the URL checker separately.','hint'));
  const next = element('div',undefined,'next-step');
  next.append(element('strong','Recommended next step'), element('p',kind === 'url' ? 'Do not open an unexpected link. Verify the address through the official app or a trusted contact method.' : 'Do not reply, click, pay or share credentials until you have independently verified the sender.'));
  const help = element('a','See what to do if you suspect a scam','text-button'); help.href = '#help'; next.append(help); target.append(next);
}
const messageInput = $('message-input'), urlInput = $('url-input');
const practiceExamples = [["Everyday conversation", "Hi, see you tomorrow at the library.", "Hai, jumpa esok di perpustakaan."], ["Possible job or task scam", "Part-time job: pay a registration fee to unlock tasks and earn commission.", "Kerja sambilan: bayar yuran pendaftaran untuk buka tugasan dan dapatkan komisen."], ["Possible parcel or delivery scam", "Your parcel is held. Pay a redelivery fee at http://parcel-claim.example.invalid/pay.", "Bungkusan anda ditahan. Bayar yuran penghantaran di http://parcel-claim.example.invalid/pay."], ["Possible bank or account impersonation", "Your bank account is blocked. Please send your OTP immediately.", "Akaun bank anda disekat. Sila berikan OTP dengan segera."], ["Possible investment scam", "Investment offer: guaranteed profit with no risk. Deposit RM500 now.", "Tawaran pelaburan: keuntungan dijamin tanpa risiko. Bayar deposit RM500 sekarang."], ["Possible authority impersonation", "Police officer: transfer money to avoid an arrest warrant.", "Pegawai polis: bayar wang untuk mengelakkan waran tangkap."], ["Possible family or friend impersonation", "Hi mum, this is my new number. Please transfer money urgently.", "Mak, ini nombor baru saya. Tolong pindah duit segera."], ["Possible advance-fee loan scam", "Loan approved. Pay a processing fee before your loan is released.", "Pinjaman diluluskan. Bayar yuran pemprosesan dahulu."], ["Possible scam recovery fraud", "We can recover your money for an upfront fee.", "Kami boleh dapatkan semula wang anda jika bayar yuran."], ["Possible prize or reward scam", "You won a prize! Pay a fee to claim it and share your OTP.", "Anda menang hadiah! Bayar yuran untuk tuntut dan kongsi OTP."], ["Possible malicious app or remote-access scam", "Install this APK and enable remote access to verify your account.", "Pasang APK ini dan benarkan akses jauh untuk sahkan akaun."]];
$('message-example').addEventListener('change', () => { const i = $('message-example').value; if(i !== '' && Number.isInteger(Number(i)) && practiceExamples[Number(i)]) { messageInput.value = practiceExamples[Number(i)][language === 'ms' ? 2 : 1]; messageChanged(); messageInput.focus(); $('message-example').value = ''; } });
function messageChanged() { $('char-count').textContent = `${messageInput.value.length.toLocaleString('en-US')} / 10,000`; $('message-result').hidden = true; $('message-result').replaceChildren(); }
function urlChanged() { $('url-result').hidden = true; $('url-result').replaceChildren(); }
messageInput.addEventListener('input',messageChanged);
urlInput.addEventListener('input',urlChanged);
$('sample-message').addEventListener('click', () => { messageInput.value = language === 'ms' ? 'Tahniah! Anda menang hadiah RM5,000. Klik pautan sekarang dan berikan OTP anda. Bayar yuran segera.' : 'Congratulations! You have won RM5,000. Click the link now and provide your OTP to claim your reward. Pay a processing fee immediately.'; messageChanged(); messageInput.focus(); });
$('sample-url').addEventListener('click', () => { urlInput.value = 'http://secure-login.example.invalid/claim'; urlChanged(); urlInput.focus(); });
$('clear-message').addEventListener('click', () => { messageInput.value = ''; messageChanged(); messageInput.focus(); });
$('clear-url').addEventListener('click', () => { urlInput.value = ''; urlChanged(); urlInput.focus(); });
$('message-form').addEventListener('submit', event => { event.preventDefault(); renderResult($('message-result'),ScamShield.scanMessage(messageInput.value),'message'); });
$('url-form').addEventListener('submit', event => { event.preventDefault(); renderResult($('url-result'),ScamShield.scanURL(urlInput.value),'url'); });

// Interactive quiz: feedback is educational and the score is not saved.
const questions = [
  { topic:'Bank impersonation', question:'Someone claiming to be from your bank calls and asks for the OTP sent to your phone. What should you do?', answers:['Give them the code to verify my identity.','End the call and contact my bank through its official number.','Ask them to call again later and then share it.'], correct:1, why:'Never share OTPs or banking security codes with callers. Contact your bank independently.' },
  { topic:'Job scams', question:'A recruiter offers an easy remote job but wants an upfront registration fee. What is the safest response?', answers:['Pay the fee because the salary sounds good.','Send my banking password to prove I am trustworthy.','Do not pay; independently verify the company and vacancy.'], correct:2, why:'Unexpected upfront fees and unrealistic earnings are common job scam warning signs.' },
  { topic:'Parcel scams', question:'An unexpected SMS asks you to pay RM2 using a delivery link. What should you do?', answers:['Open the courier app or website independently to check the delivery.','Click the SMS link and enter my card details.','Forward the link to everyone in my contacts.'], correct:0, why:'Verify through a trusted courier channel rather than through an unexpected payment link.' },
  { topic:'Family impersonation', question:'A message from an unfamiliar number claims to be your child and asks for money urgently. What should you do?', answers:['Transfer money immediately.','Call your child on their known number or use another trusted contact.','Send a photo of my identity card.'], correct:1, why:'Independently verify the identity of anyone asking for money, even if they claim to be family.' },
  { topic:'After a scam', question:'You realize you just transferred money to a suspected scammer in Malaysia. What should you do?', answers:['Wait several days to see what happens.','Pay someone online who promises guaranteed recovery.','Contact your bank and NSRC 997 promptly, preserve evidence and report to police.'], correct:2, why:'Act promptly. Avoid recovery scammers and use official channels for help.' }
];
let questionIndex = 0, quizScore = 0, selectedAnswer = null;
const quiz = $('quiz');
const scoreLabel = () => language === 'ms' ? `Markah: ${quizScore}` : `Score: ${quizScore}`;
function renderQuiz(focus=false) {
  quiz.replaceChildren();
  if (questionIndex === questions.length) {
    quiz.append(element('p','QUIZ COMPLETE','eyebrow'),element('h2',language === 'ms' ? `Markah anda: ${quizScore} / ${questions.length}` : `You scored ${quizScore} / ${questions.length}`),element('p',quizScore === questions.length ? 'Well done! Keep verifying unfamiliar requests.' : 'Every question is a chance to learn. Try again to reinforce safe habits.'));
    const again = element('button','Try again','button primary'); again.type='button'; again.addEventListener('click',()=>{questionIndex=0;quizScore=0;selectedAnswer=null;renderQuiz(true);}); quiz.append(again); if (focus) again.focus(); return;
  }
  const q = questions[questionIndex];
  const label = element('div',undefined,'progress-label'); label.append(element('span',language === 'ms' ? `Soalan ${questionIndex+1} daripada ${questions.length}` : `Question ${questionIndex+1} of ${questions.length}`),element('span',scoreLabel())); quiz.append(label);
  const progress = element('div',undefined,'progress-track'); progress.setAttribute('role','progressbar'); progress.setAttribute('aria-label',t('Quiz progress')); progress.setAttribute('aria-valuemin','0'); progress.setAttribute('aria-valuemax',String(questions.length)); progress.setAttribute('aria-valuenow',String(questionIndex)); const fill = element('div',undefined,'progress-fill'); fill.style.width=`${questionIndex/questions.length*100}%`; progress.append(fill); quiz.append(progress);
  quiz.append(element('p',q.topic,'eyebrow'));
  const heading = element('h2',q.question,'scenario'); heading.tabIndex=-1; quiz.append(heading);
  const choices = element('div',undefined,'choices'); quiz.append(choices);
  q.answers.forEach((answer,index)=>{
    const button=element('button',undefined,'choice');button.type='button';button.append(element('span','ABC'[index],'choice-letter'),element('span',answer));choices.append(button);
    button.addEventListener('click',()=>{
      if (selectedAnswer !== null) return;
      selectedAnswer = index;
      if (index === q.correct) quizScore++;
      renderQuiz(true);
    });
  });
  if (selectedAnswer !== null) {
    Array.from(choices.children).forEach((choice,i)=>{choice.disabled=true;if(i===q.correct)choice.classList.add('correct');else if(i===selectedAnswer)choice.classList.add('incorrect');});
    const feedback=element('div',undefined,'feedback');
    const feedbackText = selectedAnswer === q.correct ? 'Correct!' : (language === 'ms' ? 'Kurang tepat. Jawapan yang disarankan ialah ' : 'Not quite. The recommended answer is ') + 'ABC'[q.correct]+'.';
    feedback.append(element('strong',feedbackText),element('p',q.why));quiz.append(feedback);
    const next=element('button',questionIndex===questions.length-1?'See results':'Next question','button primary');next.type='button';next.addEventListener('click',()=>{questionIndex++;selectedAnswer=null;renderQuiz(true);});quiz.append(next);if (focus) next.focus();
  } else if (focus) heading.focus();
}
function setLanguage(next) {
  language = next === 'ms' ? 'ms' : 'en';
  root.lang = language;
  savePref('scamshield-language', language);
  document.title = t('ScamShield MY | Think. Check. Protect.');
  document.querySelector('meta[name=description]').content = language === 'ms' ? 'ScamShield MY: projek kesedaran dan semakan scam yang mengutamakan privasi untuk rakyat Malaysia.' : 'ScamShield MY: a privacy-first scam awareness and screening project for Malaysians.';
  for (const {node, original} of staticText) node.nodeValue = original.replace(original.trim(), t(original.trim()));
  for (const {el, name, original} of staticAttrs) el.setAttribute(name,t(original));
  const switchLabel = language === 'ms' ? 'Tukar ke bahasa Inggeris' : 'Switch to Bahasa Melayu';
  $('language-toggle').setAttribute('aria-label',switchLabel);
  $('language-toggle').title = switchLabel;
  updatePreferenceLabels();
  // Re-render visible results without changing any input or quiz progress.
  if (!$('message-result').hidden) renderResult($('message-result'),ScamShield.scanMessage(messageInput.value),'message');
  if (!$('url-result').hidden) renderResult($('url-result'),ScamShield.scanURL(urlInput.value),'url');
  renderQuiz();
  document.dispatchEvent(new Event('scamshield-language-change'));
}
$('language-toggle').addEventListener('click',()=>setLanguage(language === 'en' ? 'ms' : 'en'));
setLanguage(language);

// Avoid restoring sensitive text from a back-forward cached page.
window.addEventListener('pagehide',()=>{messageInput.value='';urlInput.value='';messageChanged();urlChanged();});
window.addEventListener('pageshow',event=>{if(event.persisted){messageInput.value='';urlInput.value='';messageChanged();urlChanged();}});

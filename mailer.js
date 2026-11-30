// Sends the quotation email from abhinavcaterers2002@gmail.com using the Gmail API (HTTPS).
// Normal SMTP ports are blocked on Render's free plan, so we do not use SMTP.
// Needs these in .env (and in the Render dashboard): GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN
const fs = require('fs');

const { loadI18n } = require('./i18n-server');

// The customer's email follows the language they chose on the website (en / te / hi). The owner's email stays English.
const EMAIL_TXT = {
  en: { subject: 'Your quotation from Abhinav Caterers', dear: function (n) { return 'Dear ' + n + ','; },
    thanks: function (ev, dt) { return 'Thank you for choosing Abhinav Caterers! We have received your quotation request for your <b>' + ev + '</b>' + (dt ? ' on <b>' + dt + '</b>' : '') + '.'; },
    attached: 'Your quotation is attached as a PDF.', call: 'Jagadeeswari will call you shortly to talk through the details and confirm the price.', regards: 'Warm regards,' },
  te: { subject: 'అభినవ్ క్యాటరర్స్ నుండి మీ కొటేషన్', dear: function (n) { return 'ప్రియమైన ' + n + ' గారూ,'; },
    thanks: function (ev, dt) { return 'అభినవ్ క్యాటరర్స్‌ను ఎంచుకున్నందుకు ధన్యవాదాలు! మీ <b>' + ev + '</b>' + (dt ? ' (<b>' + dt + '</b>)' : '') + ' కోసం మీ కొటేషన్ అభ్యర్థనను స్వీకరించాము.'; },
    attached: 'మీ కొటేషన్ PDF గా జతచేయబడింది.', call: 'వివరాలు మాట్లాడి ధరను నిర్ధారించడానికి జగదీశ్వరి గారు త్వరలో మీకు కాల్ చేస్తారు.', regards: 'శుభాకాంక్షలతో,' },
  hi: { subject: 'अभिनव कैटरर्स की ओर से आपका कोटेशन', dear: function (n) { return 'प्रिय ' + n + ','; },
    thanks: function (ev, dt) { return 'अभिनव कैटरर्स को चुनने के लिए धन्यवाद! हमें आपके <b>' + ev + '</b>' + (dt ? ' (<b>' + dt + '</b>)' : '') + ' के लिए आपका कोटेशन अनुरोध मिल गया है।'; },
    attached: 'आपका कोटेशन PDF के रूप में संलग्न है।', call: 'जगदीश्वरी जी विवरण पर बात करने और कीमत पक्की करने के लिए जल्द ही आपको कॉल करेंगी।', regards: 'सादर,' }
};
const RAW_LABELS = ['Customer name', 'Phone', 'Email', 'Address', 'Special requests', 'Event date'];   // what the customer typed is never translated
const htmlToText = function (h) {
  return h.replace(/<br\s*\/?>/gi, '\n').replace(/<\/(div|tr|p|table|h\d)>/gi, '\n').replace(/<\/td>/gi, ' ').replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
};
const path = require('path');
const FROM_EMAIL = process.env.GMAIL_USER || 'abhinavcaterers2002@gmail.com';
const FROM_NAME = 'Abhinav Caterers';
// small round logo shown at the top of the email (put the file in public/assets/)
const LOGO_FILES = [path.join(__dirname, 'public', 'assets', 'abhinav-logo-email.png'), path.join(__dirname, 'public', 'assets', 'abhinav-logo-pdf.png')];
function readLogo() {
  for (const f of LOGO_FILES) { try { return fs.readFileSync(f); } catch (e) {} }
  console.log('Email logo missing (sending without it):', LOGO_FILES[0]);
  return null;
}
const esc = function (s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
};
const oneLine = function (s) { return String(s || '').replace(/[\r\n]+/g, ' ').trim(); };   // stops header tricks
const validEmail = function (s) { return /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/.test(s || ''); };
const b64 = function (buf) { return Buffer.from(buf).toString('base64'); };
const wrap76 = function (s) { return s.replace(/.{1,76}/g, '$&\r\n').trim(); };
const subjectEnc = function (s) { return /^[\x20-\x7e]*$/.test(s) ? s : '=?UTF-8?B?' + b64(s) + '?='; };

let token = { value: '', exp: 0 };
async function accessToken() {
  if (token.value && Date.now() < token.exp) return token.value;
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GMAIL_CLIENT_ID, client_secret: process.env.GMAIL_CLIENT_SECRET,
      refresh_token: process.env.GMAIL_REFRESH_TOKEN, grant_type: 'refresh_token'
    }),
    signal: AbortSignal.timeout(20000)
  });
  const j = await r.json();
  if (!r.ok || !j.access_token) throw new Error('Google login failed: ' + (j.error_description || j.error || r.status));
  token = { value: j.access_token, exp: Date.now() + (j.expires_in - 120) * 1000 };
  return token.value;
}

function buildMime(o) {
  const boundary = 'abhinav_' + Date.now().toString(36), rel = boundary + '_rel';
  const head = [
    'From: ' + FROM_NAME + ' <' + FROM_EMAIL + '>',
    'To: ' + o.to,
    o.bcc ? 'Bcc: ' + o.bcc : null,
    o.replyTo ? 'Reply-To: ' + o.replyTo : null,
    'Subject: ' + subjectEnc(oneLine(o.subject)),
    'MIME-Version: 1.0',
    'Content-Type: multipart/mixed; boundary="' + boundary + '"'
  ].filter(Boolean).join('\r\n');
  // the page + the logo picture inside it (cid:abhinav-logo), then the PDF as an attachment
  const alt = boundary + '_alt';
  const page = '--' + rel + '\r\nContent-Type: multipart/alternative; boundary="' + alt + '"\r\n\r\n' +
    '--' + alt + '\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n' + wrap76(b64(htmlToText(o.html))) + '\r\n' +
    '--' + alt + '\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n' + wrap76(b64(o.html)) + '\r\n' +
    '--' + alt + '--\r\n' +
    (o.logo ? '--' + rel + '\r\nContent-Type: image/png; name="logo.png"\r\nContent-Transfer-Encoding: base64\r\nContent-ID: <abhinav-logo>\r\n' +
      'Content-Disposition: inline; filename="logo.png"\r\n\r\n' + wrap76(b64(o.logo)) + '\r\n' : '') +
    '--' + rel + '--';
  return head + '\r\n\r\n' +
    '--' + boundary + '\r\nContent-Type: multipart/related; boundary="' + rel + '"\r\n\r\n' + page + '\r\n' +
    '--' + boundary + '\r\nContent-Type: application/pdf; name="' + o.filename + '"\r\nContent-Transfer-Encoding: base64\r\n' +
    'Content-Disposition: attachment; filename="' + o.filename + '"\r\n\r\n' + wrap76(b64(o.pdf)) + '\r\n' +
    '--' + boundary + '--';
}

function emailHtml(q, hasLogo, forOwner) {
  const L = !forOwner && ['te'].indexOf(q.lang) >= 0 ? q.lang : 'en', X = EMAIL_TXT[L];
  const T = function (t) { return L === 'en' ? t : loadI18n().tr(t, L); };
  const detail = function (label, value) {
    return value ? '<tr><td style="padding:5px 14px 5px 0;color:#8a7a5a;font-size:12px;letter-spacing:' + (L === 'en' ? '1px' : '0') + ';' + (L === 'en' ? 'text-transform:uppercase;' : '') + 'white-space:nowrap;vertical-align:top">' + esc(T(label)) +
      '</td><td style="padding:5px 0;font-size:14px;color:#1a1a1a">' + esc(RAW_LABELS.indexOf(label) >= 0 ? value : T(value)) + '</td></tr>' : '';
  };
  const section = function (title, rows) {
    return '<div style="margin:22px 0 4px;font-size:12px;font-weight:bold;letter-spacing:1.5px;color:#8a6d2f;border-bottom:1px solid #eadfc8;padding-bottom:4px">' + esc(T(title)) + '</div>' +
      '<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0">' + rows + '</table>';
  };
  const extras = (q.extras || []).map(function (e) { return e === 'Live counter' && (q.live || []).length ? 'Live counter (' + q.live.join(', ') + ')' : e; }).join(', ');
    // service staff lines for one meal: boys and girls are shown separately (older quotations had one number only)
  const staffLines = function (m) {
    const line = function (label, val) { return '<div style="font-size:13px;margin:3px 0"><b style="color:#8a6d2f">' + esc(T(label)) + ':</b> ' + esc(val) + '</div>'; };
    if (m.boys === undefined && m.girls === undefined) {
      const n = parseInt(m.staff, 10) || 0;
      return line('Service ' + (q.staffType === 'Girls' ? 'girls' : 'boys'), n > 0 ? String(n) : T('Please suggest'));
    }
    const nb = parseInt(m.boys, 10) || 0, ng = parseInt(m.girls, 10) || 0;
    return (nb > 0 ? line('Service boys', String(nb)) : '') + (ng > 0 ? line('Service girls', String(ng)) : '') +
      (nb + ng === 0 ? line('Service staff', T('Please suggest')) : '');
  };
  const meals = (q.meals || []).map(function (m) {
    const groups = {}, order = [];
    (m.dishes || []).forEach(function (d) { const c = d.cat || 'Dishes'; if (!groups[c]) { groups[c] = []; order.push(c); } groups[c].push(T(d.en)); });
    return '<div style="margin:22px 0 4px;font-weight:bold;color:#112a21;border-bottom:1px solid #eadfc8;padding-bottom:4px">' +
      esc(T((m.label || m.meal)) + (m.time ? ' · ' + m.time : '') + (m.guests ? ' · ' + T(m.guests + ' guests') : '')) + '</div>' +
            order.map(function (c) { return '<div style="font-size:13px;margin:3px 0"><b style="color:#8a6d2f">' + esc(T(c)) + ':</b> ' + esc(groups[c].join(', ')) + '</div>'; }).join('') +
      (m.staff !== undefined && m.staff !== '' && m.staff !== null      // service staff for this meal
                        ? staffLines(m) : '') +
      (m.serving ? '<div style="font-size:13px;margin:3px 0"><b style="color:#8a6d2f">' + esc(T('Serving style')) + ':</b> ' + esc(T(m.serving)) + '</div>' : '');
  }).join('');
    // plate type of each meal, and the "charged extra" notes (shown only when the customer chose them)
  const plateMeals = (q.meals || []).filter(function (m) { return m.plateType; });
  const platesHtml = plateMeals.map(function (m) { return detail(plateMeals.length > 1 ? T(m.label || m.meal) + ' - ' + T(m.plateKind || 'Plate type') : (m.plateKind || 'Plate type'), m.plateType); }).join('');
  const hasWater = (q.meals || []).some(function (m) { return (m.dishes || []).some(function (d) { return /water/i.test(d.cat || '') && /bisleri|tata/i.test(d.en || ''); }); });
  const sw2 = q.staffType === 'Girls' ? 'girls' : (q.staffType === 'Boys & Girls' ? 'boys and girls' : 'boys');
  const notesHtml = (q.staff !== '' && q.staff !== undefined ? detail('Note', 'Service ' + sw2 + ' are charged extra. The amount will be confirmed in your final quotation.') : '') +
    (hasWater ? detail('Note', 'Water bottles are charged extra. The amount will be confirmed in your final quotation.') : '');
    const perMealStaff = (q.meals || []).some(function (m) { return m.staff !== undefined && m.staff !== '' && m.staff !== null; });
  


  const logo = hasLogo ? '<td width="84" style="padding:16px 0 16px 20px"><img src="cid:abhinav-logo" width="64" height="64" alt="Abhinav Caterers" style="display:block;border-radius:50%;border:0"></td>' : '<td width="20"></td>';
  return '<div style="font-family:Arial,sans-serif;color:#1a1a1a;max-width:600px;margin:0 auto">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#0f261f;border-bottom:3px solid #cda86a"><tr>' + logo +
    '<td style="padding:16px 20px 16px 14px"><div style="font-family:Georgia,\'Times New Roman\',serif;font-size:24px;letter-spacing:4px;color:#e8c27a">ABHINAV CATERERS</div>' +
    '<div style="font-family:Georgia,serif;font-style:italic;font-size:12px;letter-spacing:2px;color:#e8c27a;margin-top:4px">PURE VEG &amp; OUTDOOR CATERING</div></td></tr></table>' +
    '<div style="padding:22px;border:1px solid #eadfc8;border-top:0">' +
        (forOwner
      ? '<p style="margin-top:0">Hello,</p>' +
        '<p>You have received a new quotation request from <b>' + esc(q.name) + '</b> for a <b>' + esc(q.eventType || 'event') + '</b>' + (q.date ? ' on <b>' + esc(q.date) + '</b>' : '') + '.</p>'
      : '<p style="margin-top:0">' + X.dear(esc(q.name)) + '</p>' +
        '<p>' + X.thanks(esc(T(q.eventType || 'event')), esc(q.date || '')) + '</p>') +
    section('CUSTOMER', detail('Customer name', q.name) + detail('Phone', q.phone) + detail('Email', q.email) + detail('Address', q.address)) +
    section('EVENT', detail('Event type', q.eventType) + detail('Event date', q.date)) +
        meals +
   
        section('EXTRAS', (q.staff === '' || perMealStaff ? '' : detail('Service ' + (q.staffType === 'Girls' ? 'girls' : (q.staffType === 'Boys & Girls' ? 'boys and girls' : 'boys')), +q.staff > 0 ? String(+q.staff) : 'Please suggest')) + detail('Spice level', q.spice) + detail('Sweetness level', q.sweet) + detail('Pickup / delivery', q.fulfil) + platesHtml +
      detail('Serving style', (q.meals || []).some(function (m) { return m.serving; }) ? '' : q.style) + detail('Extras', extras) + detail('Special requests', q.notes) + notesHtml) +
       (forOwner
      ? '<p style="margin-top:24px">The customer\'s quotation is attached as a PDF.</p>' +
        '<p>Please call <b>' + esc(q.name) + '</b> on <a href="tel:' + esc(String(q.phone || '').replace(/[^\d+]/g, '')) + '">' + esc(q.phone) + '</a> to talk through the details and confirm the price.</p>' +
        '<p style="margin-top:22px;color:#8a7a5a;font-size:12px">Sent automatically from the Abhinav Caterers website.</p>'
      : '<p style="margin-top:24px">' + X.attached + '</p>' +
        '<p>' + X.call + '</p>' +
        '<p style="margin-top:22px">' + X.regards + '<br><b>Abhinav Caterers</b><br>Pure Veg &amp; Outdoor Catering, Hyderabad<br>+91 77940 93779 · +91 93466 64914</p>') +
    '</div></div>';
}
// Sends TWO different emails: one to the owner ("you have a new quotation request") and, if the customer
// gave an email, one to the customer ("thank you, your quotation is attached"). Both carry the PDF.
async function postRaw(raw) {
  const r = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + (await accessToken()), 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw: Buffer.from(raw).toString('base64url') }),
    signal: AbortSignal.timeout(30000)
  });
  if (!r.ok) throw new Error('Gmail said ' + r.status + ' ' + (await r.text()).slice(0, 300));
}
async function sendQuoteEmail(q, pdfBuffer, filename) {
  if (!process.env.GMAIL_CLIENT_ID || !process.env.GMAIL_CLIENT_SECRET || !process.env.GMAIL_REFRESH_TOKEN) {
    console.log('Email NOT sent: GMAIL_CLIENT_ID / GMAIL_CLIENT_SECRET / GMAIL_REFRESH_TOKEN missing in .env');
    return false;
  }
  const customer = oneLine(q.email), name = oneLine(q.name), logo = readLogo();
  const customerOk = validEmail(customer) && customer.toLowerCase() !== FROM_EMAIL.toLowerCase();

  // 1) the owner: replying to this email goes straight to the customer
  await postRaw(buildMime({
    to: FROM_EMAIL, replyTo: validEmail(customer) ? customer : '', filename: filename, pdf: pdfBuffer, logo: logo,
    html: emailHtml(q, !!logo, true),
    subject: 'New quotation request from ' + (name || 'a customer') + (q.eventType ? ' - ' + oneLine(q.eventType) : '')
  }));
  console.log('Owner email sent to ' + FROM_EMAIL);

  // 2) the customer (own retries, so a failure here never sends the owner email twice)
  if (customerOk) {
    for (let i = 1; i <= 3; i++) {
      try {
        await postRaw(buildMime({
          to: customer, filename: filename, pdf: pdfBuffer, logo: logo, html: emailHtml(q, !!logo, false),
          subject: EMAIL_TXT[['te'].indexOf(q.lang) >= 0 ? q.lang : 'en'].subject
        }));
        console.log('Customer email sent to ' + customer);
        break;
      } catch (e) {
        console.log('Customer email attempt ' + i + ' of 3 failed:', e.message);
        if (i < 3) await new Promise(function (ok) { setTimeout(ok, 2000 * i); });
      }
    }
  }
  return true;
}

// Explains why email is (not) working, WITHOUT sending anything. Open /api/mail-status on the live site.
async function mailStatus() {
  const has = { GMAIL_CLIENT_ID: !!process.env.GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET: !!process.env.GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN: !!process.env.GMAIL_REFRESH_TOKEN };
  const out = { settingsFound: has, sendingFrom: FROM_EMAIL };
  const missing = Object.keys(has).filter(function (k) { return !has[k]; });
  if (missing.length) { out.result = 'PROBLEM: ' + missing.join(', ') + ' missing. Add them in the Render dashboard (Environment tab), then redeploy.'; return out; }
  try {
    token = { value: '', exp: 0 };
    await accessToken();
    out.result = 'OK: Google accepted the login, so emails can be sent.';
  } catch (e) {
    out.result = 'PROBLEM: ' + e.message;
    if (/invalid_grant|expired|revoked/i.test(e.message)) out.hint = 'The Google login (refresh token) has expired or was revoked. In Google Cloud > OAuth consent screen, set the app to In production (Testing mode expires tokens after 7 days), make a NEW refresh token, and replace GMAIL_REFRESH_TOKEN in Render.';
    else if (/invalid_client|unauthorized_client/i.test(e.message)) out.hint = 'GMAIL_CLIENT_ID or GMAIL_CLIENT_SECRET is wrong, or belongs to a different Google project than the refresh token.';
  }
  return out;
}

module.exports = { sendQuoteEmail, mailStatus, validEmail, buildMime, emailHtml };
/* ==========================================================================
   SVR Fasting Journal — Water Fasting Completion Certificate
   Companion script for certificate.html / certificate.css.

   Public API:
     SvrfjCertificate.render({
       containerSelector: '#certificate-root',   // required
       hasCompletedWaterFasting: true,           // boolean — gate (see #4)
       participantName: 'Surya',                 // required when unlocked
       dateCompleted: new Date() | 'YYYY-MM-DD' | ISO string  // optional, defaults to today
     });

   Everything else on the certificate (border, illustration, badge,
   signature, "Issued by: SVR Fasting Journal", Instagram/contact footer)
   is baked into assets/certificate-template.jpg and never changes here.
   The name and date are the only two dynamic values. "Fast Duration:
   24 Hours" is also static, but is redrawn as plain HTML (see
   .svrfj-cert-duration below) rather than left in the image, because its
   bounding box overlapped the date value's too tightly to patch separately.
   ========================================================================== */
(function (global) {
  'use strict';

  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  // "Surya" -> "Surya Garu". Already-suffixed names ("Surya Garu",
  // "Surya garu") are left alone instead of becoming "Surya Garu Garu".
  function withGaru(name) {
    const n = String(name || '').trim();
    if (!n) return '';
    if (/\bgaru$/i.test(n)) return n.replace(/garu$/i, 'Garu');
    return `${n} Garu`;
  }

  // Date -> "17th November 2026", matching the certificate's existing
  // "11th Oct 2026"-style wording (full month name reads a little more
  // formal, which suits a certificate; swap toLocaleString('default',
  // {month:'short'}) below if the abbreviated form is preferred instead).
  function ordinal(day) {
    if (day > 3 && day < 21) return `${day}th`;
    switch (day % 10) {
      case 1: return `${day}st`;
      case 2: return `${day}nd`;
      case 3: return `${day}rd`;
      default: return `${day}th`;
    }
  }
  function formatDate(input) {
    const d = input ? new Date(input) : new Date();
    if (isNaN(d.getTime())) return '';
    const month = d.toLocaleString('default', { month: 'long' });
    return `${ordinal(d.getDate())} ${month} ${d.getFullYear()}`;
  }

  const DOWNLOAD_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M4 20h16"/></svg>`;

  const LOCKED_HTML = `
    <div class="svrfj-cert-locked">
      <div class="svrfj-lock-icon">🔒</div>
      <h3>Certificate locked</h3>
      <p>Complete your 24-hour water fast to unlock your certificate!</p>
    </div>`;

  function certificateHtml(name, dateText) {
    return `
      <div class="svrfj-cert-wrap">
        <div class="svrfj-cert-outer">
          <div class="svrfj-cert-inner" id="svrfj-cert-inner">
            <div class="svrfj-cert-name-row">
              <div class="svrfj-cert-name">${esc(withGaru(name))}</div>
            </div>
            <div class="svrfj-cert-date">${esc(dateText)}</div>
            <div class="svrfj-cert-duration">24 Hours</div>
          </div>
        </div>
        <div class="svrfj-cert-actions">
          <button type="button" class="svrfj-cert-download-btn" id="svrfj-cert-download-btn">
            ${DOWNLOAD_ICON}<span>Download My Certificate</span>
          </button>
        </div>
        <div class="svrfj-cert-status" id="svrfj-cert-status"></div>
      </div>`;
  }

  // Scales the fixed 1800x1262 inner canvas down to fit whatever width the
  // outer responsive box actually has, via a CSS transform (so the pixel
  // coordinates the name/date are positioned with never need to change).
  function fitToContainer(container) {
    const outer = container.querySelector('.svrfj-cert-outer');
    const inner = container.querySelector('.svrfj-cert-inner');
    if (!outer || !inner) return;
    const scale = outer.clientWidth / 1800;
    inner.style.transform = `scale(${scale})`;
  }

  async function downloadCertificate(container, statusEl, btn) {
    const inner = container.querySelector('.svrfj-cert-inner');
    if (!inner) return;
    if (typeof html2canvas === 'undefined') {
      statusEl.textContent = "Couldn't load the image tool — check your connection and try again.";
      return;
    }
    btn.disabled = true;
    statusEl.textContent = 'Preparing your certificate…';
    // Capture the inner node at its native 1800x1262 size — reset the
    // responsive scale first so the download is always full resolution,
    // never whatever size it happens to be displayed at on screen.
    const prevTransform = inner.style.transform;
    inner.style.transform = 'none';
    try {
      const canvas = await html2canvas(inner, { scale: 1, useCORS: true, backgroundColor: '#fffdf7' });
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png', 0.95));
      if (!blob) throw new Error('Could not generate the certificate image.');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'svr-fasting-journal-certificate.png';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      statusEl.textContent = 'Downloaded — ready to share on WhatsApp, Instagram or anywhere else.';
    } catch (err) {
      statusEl.textContent = (err && err.message) || 'Could not generate the certificate.';
    } finally {
      inner.style.transform = prevTransform;
      btn.disabled = false;
    }
  }

  function render(opts) {
    opts = opts || {};
    const container = typeof opts.containerSelector === 'string'
      ? document.querySelector(opts.containerSelector)
      : opts.containerSelector;
    if (!container) {
      console.error('SvrfjCertificate.render: containerSelector not found.');
      return;
    }

    // #4 — Conditional access: locked unless the water fast is complete.
    if (!opts.hasCompletedWaterFasting) {
      container.innerHTML = LOCKED_HTML;
      return;
    }

    const dateText = formatDate(opts.dateCompleted);
    container.innerHTML = certificateHtml(opts.participantName, dateText);

    fitToContainer(container);
    const onResize = () => fitToContainer(container);
    window.addEventListener('resize', onResize);

    const btn = container.querySelector('#svrfj-cert-download-btn');
    const statusEl = container.querySelector('#svrfj-cert-status');
    btn.addEventListener('click', () => downloadCertificate(container, statusEl, btn));
  }

  global.SvrfjCertificate = { render };
})(window);

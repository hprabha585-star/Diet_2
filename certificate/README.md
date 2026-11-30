# SVR Fasting Journal — Water Fasting Completion Certificate

A drop-in, self-contained certificate component: pixel-perfect recreation of the
official certificate artwork, with only the participant's name and completion
date made dynamic, a "Download My Certificate" button, and a locked state that
gates the whole thing behind `hasCompletedWaterFasting`.

## Files

```
certificate.html     – standalone demo page (open it directly to try it)
certificate.css      – all styling, incl. self-hosted @font-face rules
certificate.js        – the component's logic + public API
assets/
  certificate-template.jpg   – the certificate artwork (background image)
  fonts/                     – self-hosted Pinyon Script + Poppins (no Google Fonts CDN)
  html2canvas.min.js         – self-hosted (no jsDelivr CDN) — powers the download
```

Nothing here depends on an external CDN. Copy the whole `certificate/` folder
onto any host (or into your existing site) and it works as-is.

## Integration

Give the component a container element, then call `SvrfjCertificate.render()`:

```html
<div id="certificate-root"></div>
<script src="certificate/certificate.js"></script>
<script>
  SvrfjCertificate.render({
    containerSelector: '#certificate-root',
    hasCompletedWaterFasting: true,        // wire this to your real completion check
    participantName: 'Surya',              // -> rendered as "Surya Garu"
    dateCompleted: '2026-11-21'            // optional: Date object, 'YYYY-MM-DD', or ISO string; defaults to today
  });
</script>
```

Don't forget `certificate.css` in `<head>`, and `assets/html2canvas.min.js`
before `certificate.js` (see `certificate.html` for the full working example).

### Where the `{{PARTICIPANT_NAME}}` / `{{DATE_COMPLETED}}` placeholders live

They aren't literal string-replace placeholders in the HTML — they're the
`participantName` / `dateCompleted` parameters passed into
`SvrfjCertificate.render()`. Pass your backend's real values for those two
options and the component does the rest:

- `participantName` automatically gets " Garu" appended (e.g. `"Surya"` →
  `"Surya Garu"`; already-suffixed names like `"Surya Garu"` or `"Surya garu"`
  are left alone instead of becoming `"Surya Garu Garu"`).
- `dateCompleted` is formatted as `"21st November 2026"` automatically.

### Wiring `hasCompletedWaterFasting`

Pass `true` only once your backend confirms the user actually finished a
24-hour water fast — e.g. from a completion flag/timestamp in your database,
checked when the page loads (or via an API call before calling `.render()`).
When it's `false` (or omitted), the certificate and download button are
completely replaced with a locked message — no certificate markup is ever
rendered into the DOM in that state.

### What stays static

Per the spec, only the name and date are dynamic. "Fast Duration: 24 Hours"
and "Issued by: SVR Fasting Journal" (plus the border, illustration, gold
badge, signature, and Instagram/contact footer) are fixed and never change.

## The download button

Clicking "Download My Certificate" captures the certificate at its full
native resolution (1800×1262px) via html2canvas — regardless of how small it's
displayed on screen — and downloads it as a PNG
(`svr-fasting-journal-certificate.png`), ready to share to Instagram Stories
or WhatsApp Status.

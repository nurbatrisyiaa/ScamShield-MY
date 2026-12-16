# ScamShield MY — v2.0 public release candidate

**Think. Check. Protect.**

An independent student-built bilingual scam-awareness and screening web application for Malaysians. It uses explainable local rules, not an official scam database or verified verdict. A result without warnings does not establish safety.

## Features

- English and Bahasa Melayu; light and dark themes and adjustable text size.
- Message and URL screening; possible scam patterns and safety advice.
- QR image and live camera decoding (no automatic navigation or payment verification).
- Scam awareness quiz and Malaysian emergency guidance.
- Installable PWA and cached core tools after initial setup on a compatible browser.

Automatic screenshot OCR is intentionally omitted from the public edition while native OCR redistribution notices are unresolved. Use your full local v1.7.1 backup for OCR. No OCR binaries or language models are included here.

## Local test

From the folder containing `docs`, run:

```powershell
python -m http.server 8007 --bind 127.0.0.1
```

Open `http://127.0.0.1:8007/docs/`. Test all retained tools, both languages/themes, camera access and offline launch. Camera hardware and installed PWA behavior must be tested on your device.

## GitHub Pages

Create or clone the ScamShield-MY repository. Copy the `docs` folder and this README.md into its root. Commit and push to `main`. In Settings > Pages, set Source to Deploy from a branch, branch `main`, folder `/docs`, and Save. Verify the live HTTPS address and test on Android. Keep all local full-build archives, OCR assets, private screenshots, and audit-evidence outside the public repository. GitHub Pages does not require Python to keep running.

## Third-party notices

The QR decoder jsQR 1.4.0 and original Apache-2.0 license are included under docs/vendor. See docs/THIRD-PARTY-NOTICES.txt. This document is not a claim of a complete legal or security audit. The HTML uses a same-origin content security policy; GitHub Pages response headers are host-controlled.

## Privacy and limitations

ScamShield is designed to screen input on the user's device; the static host receives normal connection metadata. Do not enter personal credentials or OTPs. The project cannot guarantee that a link, message, QR code or payment recipient is safe. This is not a government service.

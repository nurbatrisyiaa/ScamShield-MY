# 🛡️ ScamShield MY

**Think. Check. Protect.**

ScamShield MY is a bilingual cybersecurity awareness and
scam screening web application designed to help Malaysians
identify potential online scams and make safer digital decisions.

## 🌐 Live Application

https://scamshield-my.pages.dev

## 📖 About the Project

ScamShield MY was developed to promote digital safety
among students, adults, and elderly users.

The application provides accessible and interactive tools
for identifying common scam warning signs, checking
suspicious links, and improving cybersecurity awareness.

Its interface is designed to be simple, responsive,
and user-friendly.

## ✨ Key Features

- **Message Scanner** — Identifies potential scam
  warning signs in suspicious messages.
- **URL Checker** — Examines suspicious URL characteristics
  without automatically visiting the destination.
- **QR Code Scanner** — Supports image uploads and
  real-time camera scanning.
- **Scam Awareness Quiz** — Provides interactive
  cybersecurity education.
- **Emergency Help** — Provides scam response guidance
  and links to official Malaysian resources.
- **Bilingual Support** — English and Bahasa Melayu.
- **Dark and Light Mode** — Customizable appearance.
- **Adjustable Text Size** — Improves readability.
- **Progressive Web App (PWA)** — Supports installation
  on compatible desktop and mobile devices.
- **Offline Support** — Core tools remain accessible
  after successful offline setup.

## 💻 Technologies Used

| Technology | Purpose |
|------------|---------|
| HTML5 | Application structure |
| CSS3 | Responsive UI and themes |
| JavaScript | Application logic and scam screening |
| jsQR | QR code decoding |
| Service Workers | Offline functionality |
| Web App Manifest | PWA installation |
| Python | Local development and testing |
| Node.js and npm | Dependency security checks |
| GitHub | Version control |
| Cloudflare Pages | Public hosting and deployment |

## 🔐 Security and Privacy

- Client-side scam screening.
- Local QR code processing.
- No account registration required.
- Content Security Policy (CSP).
- Input validation.
- No automatic opening of scanned URLs.
- Locally hosted QR decoding library.

## 🧪 Testing

The application has undergone multiple stages of testing,
including:

- Functional testing
- Responsive interface testing
- QR decoding and camera testing
- Security regression testing
- Dependency integrity verification
- PWA installation testing
- Online and offline testing
- Android smartphone testing

An npm audit performed during v1.7 development reported
zero known vulnerabilities across 18 resolved packages.
This does not guarantee complete application security.

## 🚀 Run Locally

Clone or download this repository.

Navigate to the repository folder and run:

```bash
python -m http.server 8007 --bind 127.0.0.1 --directory docs
```

Open the following address in your browser:

http://127.0.0.1:8007/

## 📱 Installation

1. Visit the official ScamShield MY website.
2. Open the browser menu.
3. Select Install App or Add to Home Screen,
   where supported.
4. Launch ScamShield MY from your device.

## 📂 Project Structure

```text
ScamShield-MY/
├── docs/
│   ├── icons/
│   ├── vendor/
│   ├── index.html
│   ├── style.css
│   ├── script.js
│   ├── engine.js
│   ├── i18n.js
│   ├── qr.js
│   ├── pwa.js
│   ├── sw.js
│   ├── manifest.webmanifest
│   └── THIRD-PARTY-NOTICES.txt
└── README.md
```

## 📌 Project Status

Current version: **v2.0 — Public Edition**

Status: Deployed

Automatic screenshot OCR was developed and tested in
earlier local versions. It is temporarily excluded from
the public edition pending third-party licensing review.

## ⚠️ Disclaimer

ScamShield MY is an independent educational cybersecurity
project. It is not affiliated with any government agency,
financial institution, or law enforcement organization.

Its screening results identify potential warning signs
and do not guarantee that a message, URL, or QR code
is safe or fraudulent.

Users should independently verify suspicious information
through official channels.

## 📄 Third-Party Attribution

See [Third-Party Notices](docs/THIRD-PARTY-NOTICES.txt)
for information about the libraries used in this release.

## 🎯 Project Objectives

- Promote cybersecurity awareness.
- Encourage safer online decision-making.
- Improve accessibility to digital safety tools.
- Demonstrate practical software engineering skills.
- Contribute to scam prevention education in Malaysia.

---

**ScamShield MY — Think. Check. Protect.**

Developed as an independent software engineering project.

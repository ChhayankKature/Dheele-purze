<a name="top"></a>

<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&amp;color=0:101827,50:243B53,100:F59E0B&amp;height=230&amp;section=header&amp;text=DHEELE%20PURZE&amp;fontSize=48&amp;fontColor=FFFFFF&amp;fontAlignY=38&amp;desc=Hyperlocal%20Spare%20Parts%20Finder&amp;descSize=19&amp;descAlignY=60" width="100%" alt="Dheele Purze — Hyperlocal Spare Parts Finder" />

# ⚙️ Dheele Purze

**Find locally. Verify availability. Get parts faster.**

A hyperlocal spare-parts discovery platform connecting factories and individual buyers with nearby retailers through stock freshness, a standardized catalogue and AI-assisted inventory entry.

<sub>Working name: SpareLink</sub>

![Project status](https://img.shields.io/badge/Status-Prototype-F59E0B?style=flat-square)
![Architecture](https://img.shields.io/badge/Architecture-3%20Modules-334155?style=flat-square)
![Access](https://img.shields.io/badge/Access-Role%20Based-16836E?style=flat-square)
![AI](https://img.shields.io/badge/AI-Human%20Reviewed-7C3AED?style=flat-square)

[![Get started](https://img.shields.io/badge/▶_Get_Started-F59E0B?style=for-the-badge&logoColor=white)](#setup)
[![Architecture](https://img.shields.io/badge/Architecture-334155?style=for-the-badge&logo=mermaid&logoColor=white)](#architecture)
[![API documentation](https://img.shields.io/badge/API_Docs-16836E?style=for-the-badge&logo=readme&logoColor=white)](backend/API.md)

[Features](#features) · [Tech Stack](#tech-stack) · [Demo](#demo) · [Roadmap](#roadmap)

</div>

---

<a name="contents"></a>

## 📑 Table of Contents

| Product | Engineering | Project |
| :--- | :--- | :--- |
| [Overview](#overview) | [System architecture](#architecture) | [Try the demo](#demo) |
| [Problem & solution](#problem-solution) | [Technology stack](#tech-stack) | [Current limitations](#limitations) |
| [Features](#features) | [Repository structure](#repository) | [Roadmap](#roadmap) |
| [Stock freshness](#stock-freshness) | [Local setup](#setup) | [Team](#team) |
| [Photo Stock Entry](#photo-stock) | [API reference](#api) · [Security](#security) | [License](#license) |

---

<a name="overview"></a>

## 🔎 Overview

When an industrial machine stops working, even a missing bolt or bearing can delay production. Finding that part is often a manual process involving phone calls, multiple shop visits and unreliable stock information.

**Dheele Purze** makes spare-parts discovery simpler. A buyer searches for a part, sees nearby retailers and how recently their availability was confirmed, then contacts or visits the seller directly.

The platform combines:

- 📍 **Hyperlocal discovery** — prioritize nearby sellers.
- 🕒 **Stock freshness** — see how recently availability was confirmed.
- 🧩 **Standardized catalogue** — identify parts using unique codes and aliases.
- 📷 **AI-assisted inventory** — digitize handwritten stock lists with retailer approval.

<a name="problem-solution"></a>

## 🎯 Problem & Solution

| The problem | How Dheele Purze addresses it |
| :--- | :--- |
| 🔍 Finding a specific part locally is difficult. | Search by name, size, code or alias; sort nearby retailers first. |
| 📦 Stock information becomes unreliable. | Display the last confirmation time and freshness stage for every listing. |
| ⏳ Listings become outdated. | Mark stale listings **Unverified** instead of automatically deleting them. |
| 🧩 Identical parts may have different names. | Maintain a shared catalogue with unique product codes and aliases, such as `8mm bolt`. |
| 🚗 Unnecessary shop visits waste time. | Show distance, address, opening hours, call, WhatsApp and directions options. |
| 📝 Manual inventory entry is time-consuming. | Use Photo Stock Entry to extract suggested items from handwritten lists. |

> [!IMPORTANT]
> **AI assists with reading; the database determines matches.** Similar-looking part names are not treated as equivalent, and extracted stock rows must be reviewed and confirmed by a retailer before they are saved.

---

<a name="features"></a>

## ✨ Features

### 🏭 For factories & individual buyers

| Feature | Description |
| :--- | :--- |
| 🔎 Part search | Search by name, product code, size or alias; apply category and sorting filters. |
| 📍 Nearby retailers | View the closest shops first, with estimated distance. |
| 🟢 Availability | See stock quantity, last confirmation time and freshness stage. |
| 🏪 Retailer details | Access shop address, opening hours and phone number. |
| 📞 Direct contact | Call, WhatsApp or open directions in Google Maps. |
| 🖼️ Listing photos | View retailer-supplied images or default category images. |

### 🛒 For retailers

| Feature | Description |
| :--- | :--- |
| 👤 Business onboarding | Two-step signup with business profile and shop location. |
| 📦 Inventory management | Add, edit, renew or delete your own listings; optionally upload a photo. |
| 🔄 One-tap renewal | Mark items as still in stock; receive in-app reminders when listings become unverified. |
| 📷 Photo Stock Entry | Upload or capture a stock list, review AI-extracted rows and confirm inventory updates. |
| 📊 Monthly Summary | Record sales and view units sold, products sold and the top-selling product. |

<a name="stock-freshness"></a>

## 🕒 Stock Freshness

Availability is based on **when a retailer last confirmed stock**, not a guarantee that a product remains available.

| Freshness stage | Time since last confirmation |
| :--- | :--- |
| 🟢 **Latest** | 0–3 hours |
| 🟩 **Recent** | 3–8 hours |
| 🟡 **Earlier** | 8–12 hours |
| 🟠 **Getting old** | 12–24 hours |
| ⚪ **Unverified** | Over 24 hours |

- Freshness is calculated when a listing is read; no background timer is required.
- Unverified listings remain visible so buyers can still contact the retailer.
- Retailers can renew a listing in one tap to refresh its confirmation time.

<a name="photo-stock"></a>

## 📷 Photo Stock Entry

An AI-assisted workflow designed to make inventory entry faster without giving AI control over the product catalogue.

<p align="center">
  <img src="docs/photo-stock-entry.png" alt="Photo Stock Entry flow: the retailer uploads a stock-list photo, the Node API validates the request, the private OCR service reads it with Tesseract and vision AI, and suggested stock rows are returned. The retailer reviews and corrects the rows and confirms. If confirmed, the API validates catalogue matches and saves inventory in MongoDB; if not, nothing is saved." width="420">
</p>

<sub>Diagram source: [docs/photo-stock-entry.mmd](docs/photo-stock-entry.mmd)</sub>

**Human-in-the-loop:** OCR and vision AI suggest the rows, the retailer approves them, and catalogue validation prevents the system from assuming that similar parts are identical.

---

<a name="architecture"></a>

## 🏗️ System Architecture

The project is organized into three modules: a React client, a Node.js API and a private Python OCR service.

<p align="center">
  <img src="docs/system-architecture.png" alt="System architecture: factory or individual buyers and retailers use the React and Vite frontend, which talks to the Node.js and Express API over REST with JWT. The API reads and writes MongoDB Atlas through Mongoose and calls the private Python FastAPI OCR service over private HTTP with a shared key. The OCR service uses Tesseract OCR and NVIDIA or Gemini vision AI." width="620">
</p>

<sub>Diagram source: [docs/system-architecture.mmd](docs/system-architecture.mmd)</sub>

| Layer | Responsibility |
| :--- | :--- |
| **Frontend** | Search, retailer details, onboarding, inventory and sales interfaces. |
| **Backend API** | Authentication, role-based permissions, catalogue validation, search and inventory operations. |
| **Database** | Stores users, products, listings, images and sales. |
| **OCR service** | Reads stock-list photos and returns suggested stock rows for review. |

The frontend communicates only with the Node API. Photo scans are forwarded to the private OCR service by the backend; inventory is updated only after the retailer confirms the reviewed data.

<a name="tech-stack"></a>

## 🛠️ Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | ![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react) ![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-0F172A?style=flat-square&logo=tailwindcss) · lucide-react |
| **Backend** | ![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white) ![Express 5](https://img.shields.io/badge/Express_5-222222?style=flat-square&logo=express) |
| **Database** | ![MongoDB Atlas](https://img.shields.io/badge/MongoDB_Atlas-00684A?style=flat-square&logo=mongodb&logoColor=white) · Mongoose |
| **Authentication** | JWT, bcrypt, role-based access control |
| **Image storage** | MongoDB, multer; maximum 3 MB per listing photo |
| **OCR & AI** | ![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white) ![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white) · Tesseract, NVIDIA or Gemini vision model |
| **Maps** | Google Maps directions links |

<a name="repository"></a>

## 📁 Repository Structure

```text
.
├── frontend/                     # React / Vite application
├── backend/                      # Express API, models and routes
│   └── API.md                    # Detailed API documentation
├── ocr-service/                  # Private Python OCR service
│   └── SpareLink.Products.json   # Starter product catalogue
├── docs/                         # Diagram images and their sources
└── README.md                     # Project documentation
```

| Module | Navigation |
| :--- | :--- |
| Frontend application | [Browse frontend →](frontend/) |
| Backend API | [Browse backend →](backend/) |
| OCR service | [Browse OCR service →](ocr-service/) |
| Starter catalogue | [View product catalogue →](ocr-service/SpareLink.Products.json) |

---

<a name="setup"></a>

## 🚀 Local Setup

### Prerequisites

- Node.js (LTS) and npm
- MongoDB Atlas database
- Python 3 and Tesseract OCR, if using Photo Stock Entry
- An NVIDIA or Gemini AI provider key, if using Photo Stock Entry

Clone or download the repository, navigate to its root, and use separate terminals for each service.

### 1. Start the backend

```bash
cd backend
npm install
cp .env.example .env
```

Configure `backend/.env`:

```dotenv
MONGODB_URI=
JWT_SECRET=
OCR_SERVICE_URL=http://127.0.0.1:8000
OCR_INTERNAL_KEY=
```

| Variable | Description |
| :--- | :--- |
| `MONGODB_URI` | Atlas connection string targeting the `SpareLink` database. |
| `JWT_SECRET` | A strong random secret of at least 32 characters. |
| `OCR_SERVICE_URL` | URL of the private OCR service. |
| `OCR_INTERNAL_KEY` | Long random shared secret; must match the OCR service configuration. |

Start the API:

```bash
npm start
```

Backend URL: `http://localhost:5000`

Optional demo data:

```bash
npm run seed
```

### 2. Start the frontend

From the repository root in a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite. The frontend uses `http://localhost:5000` as its API URL unless `VITE_API_URL` is configured.

<details>
<summary><b>3. Start the optional OCR service (Photo Stock Entry)</b></summary>

<br>

From the repository root in another terminal:

```bash
cd ocr-service
python -m venv .venv
```

Activate the virtual environment:

**macOS / Linux**

```bash
source .venv/bin/activate
```

**Windows PowerShell**

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies and configure the service:

```bash
pip install -r requirements.txt
cp .env.example .env
```

Set `OCR_INTERNAL_KEY` to the value configured in the backend, and set the AI provider key using the service's example environment file.

Ensure Tesseract OCR is installed and available on your PATH.

```bash
uvicorn app.main:app --reload --port 8000
```

Service URL: `http://127.0.0.1:8000`

</details>

> [!NOTE]
> On Windows, use `Copy-Item .env.example .env` in PowerShell instead of the Unix `cp` command if needed.

### 4. Initialize the product catalogue

The MongoDB `Products` collection requires its starter catalogue for part search and inventory entry. Import the supplied [SpareLink.Products.json](ocr-service/SpareLink.Products.json) into the collection if it is not already populated.

The catalogue contains **20 starter parts** across bolts, nuts, screws, washers, bearings and belts.

### Local service URLs

| Service | URL |
| :--- | :--- |
| Frontend | Local URL printed by Vite |
| Backend | `http://localhost:5000` |
| OCR (optional, private) | `http://127.0.0.1:8000` |

---

<a name="demo"></a>

## 🧪 Try It — Demo Walkthrough

1. **Register a retailer** — create a shop profile and location.
2. **Add inventory** — choose a catalogue item, enter the quantity and optionally attach a photo.
3. **Try Photo Stock Entry** — upload a stock-list photo, review the extracted rows and confirm.
4. **Register a factory** — use another browser or window.
5. **Search for a part** — try `m8` or `8mm bolt`, and inspect retailer distance and freshness.
6. **Contact the seller** — open View Details to see hours, Call, WhatsApp and Directions.
7. **Record a sale** — return to the retailer account, record a sale in Monthly Summary and observe the stock decrease.

---

<a name="api"></a>

## 🔌 API Reference

**Base URL:** `http://localhost:5000/api`

[![Full API documentation](https://img.shields.io/badge/View_Full_API_Documentation-334155?style=for-the-badge&logo=readme&logoColor=white)](backend/API.md)

| Module | Method & endpoint | Access |
| :--- | :--- | :--- |
| Authentication | `POST /api/auth/signup` | Public |
| Authentication | `POST /api/auth/login` | Public |
| Authentication | `GET /api/auth/me` | Authenticated |
| Catalogue | `GET /api/products` | Public |
| Catalogue | `GET /api/products/:id` | Public |
| Catalogue | `POST /api/products` | Retailer |
| Search | `GET /api/search?q=&category=&lat=&lng=` | Individual / Factory |
| Seller discovery | `GET /api/products/:id/retailers` | Individual / Factory |
| Inventory | `GET / POST / PATCH / DELETE /api/inventory` | Retailer, own listings |
| Inventory renewal | `POST /api/inventory/:id/renew` | Retailer, own listings |
| OCR | `POST /api/ocr/extract` | Retailer |
| Sales | `POST /api/sales` | Retailer |
| Sales | `GET /api/sales/summary` | Retailer |
| Images | `GET /api/images/inventory/:id` | Public listing photo |

See [backend/API.md](backend/API.md) for complete route paths, request schemas and response details.

<a name="security"></a>

## 🔐 Security & Access Control

- Passwords are hashed with **bcrypt** and never stored or returned in plain text.
- Signed JWTs expire after one day; signup and login are rate-limited.
- Retailer data access is scoped to their own ID taken from the authenticated token, not supplied by the request.
- Search and seller contact details are restricted to authenticated individual buyers and factories on the server.
- The OCR service is intended to stay private and accept requests only via the Node API using a shared internal key.
- Keep environment files, database credentials and AI provider keys out of Git.

> [!WARNING]
> This is a prototype with demo authentication flows. The fixed OTP and placeholder account-management features must be replaced before production deployment.

---

<a name="limitations"></a>

## ⚠️ Current Limitations

<details open>
<summary><b>Authentication & account management</b></summary>

- OTP verification is simulated using the fixed demo code `123456`.
- Forgot password and delete account are placeholders.
- The authentication token is held in memory, so refreshing the page logs the user out.

</details>

<details>
<summary><b>Search & discovery</b></summary>

- Factory image-based search and AI-powered natural-language search are planned, not implemented.
- Distance is a straight-line estimate, not driving distance.
- Similar parts are never automatically considered compatible; there is no automatic compatibility checker yet.

</details>

<details>
<summary><b>Inventory, AI & user experience</b></summary>

- OCR quality depends on photo quality and requires Tesseract plus an AI provider key.
- Stock reminders are in-app only; email and SMS are not implemented.
- Reviews have a database model but no associated screens or API yet.

</details>

<a name="roadmap"></a>

## 🗺️ Roadmap

### Current scope

- [x] Hyperlocal catalogue-based search
- [x] Retailer inventory management and freshness tracking
- [x] AI-assisted Photo Stock Entry with human review
- [x] Sales recording and monthly summaries

### Planned

- [ ] Real OTP verification and password reset
- [ ] Reviews and ratings
- [ ] Factory spare-part requests and retailer replies
- [ ] Additional notification channels
- [ ] Natural-language search
- [ ] Photo-based spare-part discovery
- [ ] Verified compatibility based on product specifications
- [ ] Deployment — Vercel (frontend), Render (backend)

---

<a name="team"></a>

## 👥 Team

<!-- Replace the placeholders below with the actual team details. -->

**Team:** `Add team name`

| Member | Role / Contribution |
| :--- | :--- |
| Add member name | Add contribution |
| Add member name | Add contribution |
| Add member name | Add contribution |

<a name="license"></a>

## 📄 License

License not yet specified. Add the chosen license to the repository before distributing the project.

<!-- Add a LICENSE file and update this section once the license has been selected. -->

---

<div align="center">

**⚙️ Dheele Purze**

*Less searching. Less downtime. Faster access to spare parts.*

[![Back to top](https://img.shields.io/badge/↑_Back_to_Top-334155?style=for-the-badge)](#top)

<img src="https://capsule-render.vercel.app/api?type=waving&amp;color=0:101827,50:243B53,100:F59E0B&amp;height=100&amp;section=footer" width="100%" alt="" />

</div>

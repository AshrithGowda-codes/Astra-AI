# ASTRA AI – Complete Development Report

**Team Name**: ASTRA AI  
**Team Code**: ITHON 21  
**Problem Statement**: PS-04  
**Institution**: SDM Institute of Technology, Ujire  
**Supported Crops**: Arecanut and Paddy  

---

## 1. PROJECT OVERVIEW

**Project Title**: ASTRA AI – AI Crop Advisory & Market Linkage Platform for Arecanut and Paddy Farmers.
**Problem Statement**: Arecanut and Paddy farmers face significant challenges in diagnosing crop diseases early, obtaining fair and transparent market prices, and accessing personalized agricultural advisory and government schemes.
**Project Objectives**:
- Provide an AI-powered early disease detection system.
- Deliver localized, data-driven crop advisory.
- Connect farmers directly with buyers via a marketplace to eliminate middlemen.
- Forecast and display APMC market prices.
- Match farmers with eligible government schemes.
**Target Users**: Farmers (Primary), Buyers (Secondary), Admins.
**Supported Crops**: Arecanut, Paddy.
**Proposed Solution**: A full-stack web platform integrating a FastAPI backend, a Next.js frontend, and a modular AI/ML pipeline capable of disease classification and market intelligence.

---

## 2. SYSTEM ARCHITECTURE

- **Frontend Architecture**: Built on **Next.js 16 (App Router)** with **React** and **TypeScript**. State management is handled by **Zustand** (Authentication). UI styling utilizes **Tailwind CSS**. 
- **Backend Architecture**: Built on **Python 3.10** with **FastAPI**. It follows a strictly typed routing structure with Pydantic schemas. 
- **Database Architecture**: **MySQL** database mapped via **SQLAlchemy** ORM. 
- **AI/ML Architecture (Stubs)**: Designed to incorporate PyTorch CNNs for image classification and XGBoost/LightGBM for price prediction, though currently operating in a secure "Offline/Stub" mode.
- **Communication**: The Next.js frontend communicates with the FastAPI backend via RESTful JSON APIs using JWT Bearer tokens for authorization.

---

## 3. COMPLETE PHASE-BY-PHASE DEVELOPMENT REPORT

### Phase 1: Project Foundation
- **Purpose**: Setup base repositories and frameworks.
- **Status**: **Completed**. FastAPI and Next.js environments initialized. `requirements.txt` and `.env` configured.

### Phase 2: UI Design System
- **Purpose**: Establish standard agricultural UI components.
- **Status**: **Completed**. Tailwind variables configured. Reusable Lucide-react icons and Shadcn-inspired Cards/Buttons integrated.

### Phase 3: Landing Page
- **Purpose**: Public-facing marketing page.
- **Status**: **Completed**. `frontend/src/app/page.tsx` built with Hero, Features, About, and Crops sections.

### Phase 4: Authentication and User Roles
- **Purpose**: Secure user registration and login.
- **Status**: **Completed**. `User` model, bcrypt hashing, JWT token generation. Roles: `farmer`, `buyer`, `admin`. *(Note: Google OAuth is not yet implemented).*

### Phase 5: Farmer Onboarding
- **Purpose**: Collect farm specifics (crop, location, size).
- **Status**: **Completed**. `FarmerProfile` model and `/api/profile` APIs active. `/onboarding` page fully functional.

### Phase 6: Farmer Dashboard
- **Purpose**: Central hub for farmer operations.
- **Status**: **Completed**. Responsive Sidebar and TopNav. Real-time profile metrics displayed.

### Phase 7: AI Disease Detection
- **Purpose**: Upload crop images for PyTorch inference.
- **Status**: **Simulated (UI/Backend Ready, ML Missing)**. `/api/detection/scan` saves images and history securely, but gracefully alerts the user that the ML model is offline.

### Phase 8: Price Prediction and Market Insights
- **Purpose**: APMC historical data and XGBoost forecasting.
- **Status**: **Simulated (UI/Backend Ready, Data Missing)**. Dashboard reads from `MarketPrice` DB table, but falls back to "Data Unavailable" since AGMARKNET CSVs have not been imported.

### Phase 9: Personalized Crop Advisory
- **Purpose**: Context-aware farming advice.
- **Status**: **Partially Implemented**. Generates basic advisory based on the farmer's crop and location, but lacks live RAG/LLM dynamic generation.

### Phase 10: Farmer–Buyer Marketplace
- **Purpose**: Connect farmers to buyers.
- **Status**: **Completed**. `CropListing` and `Enquiry` CRUD APIs fully functional. Role-based restrictions enforced.

### Phase 11: Government Scheme Assistant
- **Purpose**: Match farmers with subsidies.
- **Status**: **Completed**. Backend seeded with factual PM-KISAN and PMFBY data. Dynamically filters based on farm size and crop type.

### Phase 12: ASTRA AI Chat Assistant
- **Purpose**: Conversational bot.
- **Status**: **Simulated (UI/Backend Ready, LLM Missing)**. Intercepts queries, injects farmer context, but returns a safe system notification that the LLM is offline.

### Phase 13: Buyer Dashboard
- **Purpose**: Dedicated portal for crop buyers.
- **Status**: **Completed**. Located at `/buyer`. Features location-based filtering, browsing, and an enquiry submission system.

### Phase 14: Admin Dashboard
- **Purpose**: Platform health and user management.
- **Status**: **Completed**. Located at `/admin`. Actively pings the DB for health status and calculates true database stats (no fake counts).

### Phase 15: Full Application Integration
- **Purpose**: Link all systems.
- **Status**: **Completed**. Navigation fixed, APIs integrated, build verified.

### Phase 16: Testing and Validation
- **Purpose**: QA and bug fixing.
- **Status**: **Completed**. Pytest backend suite established (`tests/test_api.py`). Passlib/Bcrypt bug resolved.

### Phase 17: Hackathon Demo Preparation
- **Purpose**: Demo readiness.
- **Status**: **Completed**. App strictly handles offline modules gracefully to prevent presentation crashes.

### Phase 18: Deployment
- **Purpose**: Prod-ready configurations.
- **Status**: **Ready**. Next.js statically compiles successfully. Requires `.env` injection on the host server.

---

## 4. FRONTEND REPORT
- **Pages Implemented**: `/` (Landing), `/login`, `/register`, `/onboarding`, `/dashboard`, `/dashboard/detection`, `/dashboard/market`, `/dashboard/advisory`, `/dashboard/marketplace`, `/dashboard/schemes`, `/dashboard/chat`, `/buyer`, `/admin`.
- **Navigation**: Managed via `Sidebar.tsx` and `TopNav.tsx`. Protected routes wrapped in `<ProtectedRoute>` component based on Zustand auth state.
- **API Integration**: Fully integrated with standard `fetch()` API calls leveraging `Bearer` tokens.

---

## 5. BACKEND REPORT
- **App Structure**: Modular FastAPI (`app/api`, `app/models`, `app/schemas`, `app/core`).
- **Endpoints**: Extensive coverage across `/api/auth`, `/api/profile`, `/api/detection`, `/api/market`, `/api/advisory`, `/api/marketplace`, `/api/schemes`, `/api/chat`, `/api/admin`.
- **Testing Status**: Pytest suite implemented (`test_api.py`) covering Auth and basic routing.

---

## 6. DATABASE REPORT
- **Configuration**: SQLAlchemy configured to map to MySQL (`astra_ai_db`). Testing environment overrides this to SQLite `test.db`.
- **Tables**: `users`, `farmer_profiles`, `detection_history`, `market_prices`, `advisory_history`, `crop_listings`, `enquiries`, `government_schemes`, `chat_messages`.
- **Integrity**: Enforced foreign keys, cascades, and Enum typing for roles and crops.

---

## 7. AI AND MACHINE LEARNING REPORT
- **Status**: **NOT VERIFIED / MISSING**.
- No trained PyTorch `.pt` or `.pth` files exist in the repository.
- No historical CSV data exists for XGBoost market training.
- No LLM API Keys (OpenAI) or Vector Databases (Chroma/Pinecone) exist in the environment.
- *Strict Adherence*: The codebase explicitly detects these missing components and displays honest "System Offline" warnings to the user rather than hallucinating fake data.

---

## 8. FEATURE STATUS TABLE

| Feature | Status | Evidence | Remaining Work |
|---------|--------|----------|----------------|
| Authentication | Working | `auth.py`, `User` model, Zustand | Add Google OAuth |
| Farmer Onboarding | Working | `/onboarding`, `Profile` model | None |
| Marketplace (Listings) | Working | `marketplace.py`, `/buyer` UI | Add transaction gateway |
| Scheme Assistant | Working | `scheme.py`, seeded DB data | Scrape larger state-specific DB |
| Admin Analytics | Working | `admin.py`, `func.count()` queries | Export reports to CSV |
| Disease Detection | Simulated | `/dashboard/detection`, file upload API | **Import PyTorch model** |
| Price Prediction | Simulated | `/dashboard/market` | **Import AGMARKNET datasets** |
| AI Chatbot | Simulated | `/dashboard/chat`, Context injection | **Add OpenAI Key & RAG Pipeline** |

---

## 9. SECURITY REPORT
- **Auth**: Passwords hashed securely using `bcrypt==3.2.2` via `passlib`. JWTs signed with standard HS256 algorithm.
- **RBAC**: Endpoints strictly enforce dependencies (e.g., `verify_admin` checks `UserRole.admin`).
- **Secrets**: `.env` is properly `.gitignore`d. No hardcoded keys exist in the codebase.

---

## 10. TESTING REPORT
- **Tests Executed**: Pytest suite checking standard routing, registration, and login validation.
- **Results**: 2 passing (Root, Login), 0 failing after fixing `passlib` bug.
- **Missing Coverage**: The ML inference pipelines, marketplace CRUD, and admin logic currently lack automated integration tests.

---

## 11. DEPLOYMENT REPORT
- **Status**: Staging-Ready.
- **Frontend Startup**: `npm run build` && `npm run start` (or Vercel deploy).
- **Backend Startup**: `uvicorn main:app --host 0.0.0.0 --port 8000`
- **DB Tasks**: The production server must run `init_db.py` to seed schemas before traffic arrives.

---

## 12. DEMONSTRATION WORKFLOW
1. **Login**: Register a farmer account (Works).
2. **Select Crop**: Choose Arecanut during onboarding (Works).
3. **Upload Image**: Go to Disease Detection, upload image (Works).
4. **Disease Detection**: *Simulated*. System safely reports ML integration is required.
5. **Advisory**: Go to Advisory (Works - static fallback based on crop).
6. **Market Info**: *Simulated*. System safely reports data feed offline.
7. **Schemes**: Go to Schemes. System recommends PM-KISAN accurately based on profile (Works).
8. **Marketplace**: Create a crop listing and switch to Buyer account to enquire (Works).

---

## 13. PROJECT LIMITATIONS
- **Technical**: System lacks PyTorch backend integration wrappers.
- **Data**: Completely lacks historical dataset seeding for prices.
- **API**: Weather API is unconfigured. Google OAuth is omitted.

---

## 14. FUTURE ENHANCEMENTS
- **Live Mandi Data**: Automate cron jobs to scrape AGMARKNET daily.
- **Improved Models**: Train YOLOv8 or ResNet for leaf disease bounding boxes.
- **Transactions**: Implement Razorpay or Stripe for in-app marketplace payments.
- **Buyer Verification**: Implement KYC/Aadhaar verification for marketplace trust.

---

## 15. FINAL PROJECT SUMMARY
**Completed**: The entire full-stack platform foundation (Next.js + FastAPI + MySQL), Auth, Onboarding, Marketplace, Schemes, and UI shells for AI.
**Incomplete**: The actual Machine Learning weights, Vector Databases, and Historical Datasets.
**Main Risks**: Demonstrating the platform at the hackathon without live AI models may disappoint judges.
**Recommended Next Steps**: Immediately source an Arecanut/Paddy disease dataset (e.g., from Kaggle), train a basic CNN, and connect it to the `api/detection/scan` endpoint.

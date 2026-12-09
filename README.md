# StudyWithBuddy Pro (`SWB Pro`) 📓✨

**StudyWithBuddy Pro** is an AI-powered student productivity, exam preparation, and coding mastery ecosystem designed with an interactive **Bright Stationery & Digital Notebook** interface. Built on **Expo React Native (Web + Android + iOS)**, **TypeScript**, **Zustand**, **Firebase**, and **Google Gemini AI**, it turns daily studying into a structured, visual, and gamified workspace.

Whether a student uses Firebase Cloud Sync or runs out-of-the-box in **Local Study Desk Mode**, every AI feature works seamlessly using either a built-in environment key or the student's **own personal Google Gemini API key** configured right after login.

---

## 🚀 Easy One-Click Installation (Windows `.exe`)

Anyone can clone or download this repository and run StudyWithBuddy Pro in minutes with a single executable:

1. **Download or Clone the Repository**:
   ```bash
   git clone https://github.com/imdilkashji/StudyWithBuddy.git
   cd StudyWithBuddy
   ```
2. **Run the Setup Executable**:
   Double-click **`StudyWithBuddy-Setup.exe`** in the root folder and click **"Install Dependencies & Launch"**.
3. **What `StudyWithBuddy-Setup.exe` Automates**:
   - Detects the project directory (or can download the latest repository archive automatically if launched standalone).
   - Checks for **Node.js 18+ LTS & npm** and installs **Node.js LTS** automatically (via `winget` or the official `nodejs.org` MSI) if missing.
   - Runs `npm install --legacy-peer-deps` inside `frontend/`.
   - Initializes `frontend/.env` cleanly from `frontend/.env.example` (preserving any existing configuration and optionally writing your Gemini API key).
   - Generates a one-click **`Start-StudyWithBuddy.bat`** launcher and a **Desktop Shortcut (`StudyWithBuddy Pro`)**.
   - Launches the web client (`http://localhost:8081`) and displays the **Expo Go QR code** in the terminal for instant mobile testing.
4. **Sign In & Connect Your Personal API Key**:
   - Log in via Firebase Email/Google **or** click **Enter Local Study Desk** (works immediately without any Firebase setup).
   - Immediately after login, paste your free Google Gemini API key (from [Google AI Studio](https://aistudio.google.com/apikey)) on the **Connect Your AI Key** screen, verify it with one click, and launch your desk!

---

## 📸 Visual Tour & Complete Feature Breakdown

Below is a full screen-by-screen walkthrough of **StudyWithBuddy Pro**.

---

### 1. Study Desk Dashboard (`Desk` Tab)

![Study Desk Dashboard](docs/screenshots/01-desk-dashboard.jpg)

**What this screen does:**
- **Desk Header & Active Status**: Displays the student's school/class/board metadata (e.g., `KV2 gurugram • 12 (CBSE)`), an inked `ACTIVE` stamp badge, and a quick-access avatar button that opens profile & theme customization.
- **Hero Notebook Card**: Greets the student personally, shows their active competitive track (`JEE MAIN & ADVANCED`) and `DAILY SPRINT` badge, and provides one-tap launch buttons for **Start Session** (live Pomodoro + MCQ focus mode) and **Ask Buddy** (AI Doubt Solver).
- **Weekly Study Log**: Dynamically computes mastery percentage (`completedBlocks / totalBlocks`) from completed study sessions and visualizes progress with a multi-color gradient bar.
- **Today's Schedule Carousel**: Horizontally scrollable ruled study block cards showing subject, topic, scheduled time window, AI study plan snippet, completion progress ring, and direct **Resume** / **Ask AI** actions.
- **Desk Accessories & Gamification**: Quick-launch dock for **FLUX Tracer**, **Set Alarms** (cross-platform schedule notifications), **Predict Paper**, and **Theme & Bio**, followed by the **Stamps & Badges** strip displaying earned XP, active daily streak, current level, and milestone badges.

---

### 2. FLUX — Visual Code Execution Engine (`TraceWise`)

![FLUX Visual Code Execution Engine](docs/screenshots/02-flux-code-tracer.png)

**What this screen does:**
- **Multi-Language Support (`C (C11)` & `Python 3.13`)**: Allows students to switch between C and Python, load curated curriculum examples (such as *Palindrome Checker*), upload source files, or edit code live in the browser.
- **Step-by-Step Line Highlighter**: Highlights the exact line currently executing (`Line 4` above) using a pre-execution stepping model (`Step 1 of 19`) with a `Trace Verified` status badge.
- **Triple-Layer Execution Engine**:
  1. Instant zero-latency playback for precomputed curriculum examples.
  2. Live local `TraceWise` FastAPI compiler/tracer integration (`http://127.0.0.1:8000`) when running locally.
  3. Intelligent **Gemini AI Execution Simulator** fallback so custom code traces work anywhere without extra backend setup.
- **Live Inspection Tabs**:
  - **Variables**: Real-time table showing every variable's `NAME`, `TYPE`, `PREVIOUS` value, `CURRENT` value, and `Uninitialized` / mutated state highlights.
  - **Expressions**: Breaks down sub-expressions and boolean branch/loop condition evaluations.
  - **Loops**: Tracks iteration counts and loop invariants.
  - **Flow Graph**: Visualizes control-flow execution paths.
  - **Explanation**: Plain-English pedagogical breakdown of what the highlighted line does at this exact step.
  - **Call Stack**: Displays active function frames, return addresses, and recursion depth.
- **Standard Input (`stdin`), Playback Controls & Prediction Mode**: Includes an interactive `stdin` editor with **Auto-Fill Sampler**, playback scrubber slider with `0.5x / 1x / 2x / 4x` speed controls, **Standard Output / Input Stream / Standard Error** console tabs, and **Prediction Mode** to quiz students on what happens next before stepping forward.

---

### 3. AI Paper Predictor

![AI Paper Predictor](docs/screenshots/03-paper-predictor.png)

**What this screen does:**
- **Two-Column Exam Authoring Studio**:
  - **1. Upload Materials**: Accepts syllabus PDFs, assignment sheets, chapter notes, or past-year question papers (`PDF` / `Images`). The AI extracts recurring topic patterns, difficulty tiers, and question styles without overriding the user's custom paper structure.
  - **2. Blueprint Instructions**: Lets students configure **Subject**, **Topic Areas** (supports specific chapters like `Wave Optics & Interference` or `ALL` for balanced full-syllabus coverage), **Duration**, **Maximum Marks**, and an exact **Blueprint / Marking Scheme**.
- **Quick Presets**: One-click templates for **3-Tier (25M)**, **CBSE Full (80M)** (`18 MCQs + 5 VSA + 6 SA + 4 LA + 3 Case Study`), and **Short Test (20M)**, or completely custom section definitions.
- **Blueprint Completeness Engine**: Parses every requested section (`Section A`, `Section B`, `Section C`, etc.) and guarantees the generated paper contains the exact section breakdown, question counts, and mark allocations—plus **High-Reasoning Multi-Topic Bonus Questions**, past-year exam repetition tags (`repeatedYears`), match confidence percentages, expandable step-by-step answers, and **one-click Printable PDF Export** (formatted exam paper + separate Answer Key page).

---

### 4. Concept Master (Adaptive Mastery Engine & Persona Tutor)

![Concept Master](docs/screenshots/04-concept-master.png)

**What this screen does:**
- **Concept & Material Setup**: Students choose any **Subject** and **Target Concept** (or pick from quick chips like `Integration`, `Definite Integrals`, `Electrostatics`, `Organic Mechanisms`, `Thermodynamics`, `Recursion`, `Probability`, `Limits & Continuity`) and optionally upload reference PDFs or handwritten notes.
- **Dual Entry Modes**:
  - **Start From Fundamentals**: Begins at Stage 1 (`FOUNDATION`) with visible formulas and full step-by-step scaffolding.
  - **Start Mastery Journey**: Begins at adaptive baseline and calibrates difficulty dynamically.
- **7-Stage Adaptive Progression Ladder**: Progresses through `FOUNDATION → BASIC → GUIDED → INTERMEDIATE → ADVANCED → COMPETITIVE → MASTERY` based on accuracy and hint reliance (3 consecutive low-hint solves advance a stage; repeated mistakes in the same error category trigger a targeted **Micro-Lesson**).
- **Stage Assistance Matrix**: Dynamically scales hint availability, formula visibility, and solution reveal rules as the student becomes more independent, while adapting explanations to the student's chosen Buddy Persona.

---

### 5. AI Doubt Desk (`Doubts` Tab)

![AI Doubt Desk](docs/screenshots/05-doubt-desk.png)

**What this screen does:**
- **Quick Doubt Launchpad**: Styled as a ruled stationery card inviting students to ask what they are stuck on, tagged across core STEM subjects (`Math`, `Physics`, `Chemistry`, `Biology`) with a one-tap **Open AI Solver & Camera** button.
- **Quick Prompts to Try**: Curated starter prompts (factoring quadratics, negative discriminants, practice problems) for instant exploration.
- **Recently Solved Log**: Displays past doubt cards stamped with `SOLVED` and `IN PROGRESS` seals so students can jump back into previous explanations.

---

### 6. AI Doubt Solver Modal

![AI Doubt Solver](docs/screenshots/06-ai-doubt-solver.png)

**What this screen does:**
- **Multi-Modal Question Input**: Supports typing or pasting questions, specifying the subject, and uploading **images or PDFs** (works across both Web `FileReader` and Native `expo-file-system`).
- **Response Mode Chips**: Switch instantly between **Solve Whole Paper**, **Hints Only**, **ELI12** (*Explain Like I'm 12*), and **LaTeX Steps**—including a one-click *"Explain Like I'm 12"* re-explanation button directly below generated answers.
- **Personalized Persona Wisdom & XP Rewards**: Applies the student's configured Buddy Personality and Custom AI Directives, and awards **+50 XP** for resolving doubts.

---

### 7. Study Agenda (`Planner` Tab)

![Study Agenda](docs/screenshots/07-study-agenda.png)

**What this screen does:**
- **Pinned Priority Sticky Note**: Highlights the day's high-yield target (`Target: 4.5 hrs Focus Time`) in a tilted yellow sticky note at the top of the agenda.
- **Session Overview Banner**: Shows total scheduled study blocks with an `ON TRACK` stamp and an **Auto-Plan** button in the top corner to open the calendar generator.
- **Ruled Timetable Cards**: Displays each study block cleanly on ruled notebook cards with exact time slots (`16:00 - 16:20`), subject stamps (`MATH`, `PHYSICS`), planned question targets, and `Focus Mode` / `Revision` indicators. Clicking any card launches a live timed study session for that block.

---

### 8. Smart Schedule Builder

![Smart Schedule Builder](docs/screenshots/08-schedule-builder.png)

**What this screen does:**
- **Preferences & Rule Engine (Left Pane)**: Configure **Focus topic**, **Daily duration** (minutes), **Start/End dates**, **Difficulty mix**, and **Auto-Balance** toggle. Generates smart 7-day study blocks via **Gemini AI** with an automatic deterministic rule-based scheduling engine fallback (distributing weak subjects during prime hours and inserting spaced repetition blocks).
- **Interactive Calendar & Day Details (Right Pane)**: Browse any month, inspect blocks scheduled on a selected day (`Edit`, `Clear Day`, `Add Time` / `Add Slot`), review weekly totals (**Total study time this week** & **Coverage**), and save with push/local alarm scheduling and XP rewards (`+120 XP`).
- **Calendar Export**: Supports `.ics` calendar export alongside local & Firestore persistence.

---

### 9. Study Squad & Hub (`Study Club` Tab)

![Study Squad and Hub](docs/screenshots/09-study-club.png)

**What this screen does:**
- **Matched Squad Banner**: Automatically aligns peer recommendations to the student's active exam target (e.g., `JEE Main & Advanced`) to foster peer accountability.
- **Three Interactive Hub Views**:
  - **Peer Squads**: Cards for matched study buddies showing specialization (`Physics Lead`, `Math Specialist`, `Chemistry Specialist`), school, active day streak badge (`14D`, `9D`, `12D`), and one-tap copyable **Discord**, **Instagram**, and **Email** contact chips.
  - **Notes & Sheets**: Community-shared cheat sheets and high-yield formula guides with upvoting.
  - **Squad Rank**: Live XP & streak leaderboard ranking the student alongside peers.

---

### 10. Student Notebook & Profile (`Notebook` Tab)

![Student Notebook and Profile](docs/screenshots/10-profile-notebook.png)

**What this screen does:**
- **Academic Identity Card**: Displays student name, grade, board, school, active exam track stamp, selected stationery palette badge, and active Custom AI Command Directive (when set).
- **Study Performance & Milestones**: Highlights cumulative **XP**, active **Day Streak**, current **Level**, and unlocked achievement badges.
- **Study Squad Handles**: Clean stationery chips displaying linked Discord, Instagram, and Email handles used for squad sessions.
- **App Settings & Session Management**: Toggle **Auto-start focus timer**, adjust **Notifications Intensity** (`LOW / MEDIUM / HIGH`), open **Edit Vibe** customization, or **Sign out**.

---

### 11. Customize Profile & AI (`Edit Vibe` Modal)

![Customize Profile and AI](docs/screenshots/11-customize-profile-ai.png)

**What this screen does:**
- **5-Tab Customization Studio**:
  1. **Basic**: Edit display name, school, class/grade, and education board.
  2. **Socials**: Link phone number, email, Instagram, and Discord handles.
  3. **Exam & Hours**: Switch primary exam focus (`Class Boards Only`, `JEE Main & Advanced`, `NEET Medical`, `CUET Entrance`, `Other Competitive`) and fine-tune daily subject-wise self-study hours (`Math`, `Physics`, `Chemistry`, `Biology`, `English`).
  4. **AI Command**: Enter or update your **Personal Gemini API Key** (stored locally on-device) and write **Custom AI Commands & Directives** that are automatically injected into Gemini's system prompt across Doubt Solver, Paper Predictor, and Schedule Builder.
  5. **Theme & Mode**: Choose between 7 stationery color palettes (`Notebook Pro`, `Sunshine Desk`, `Cyber Pop`, `Pastel Candy`, `Matcha Mint`, `Neon Mint`, `Sunset Glow`).

---

## 🛠️ Tech Stack & Architecture

| Layer | Technologies |
|-------|-------------|
| **Frontend & Navigation** | Expo SDK 56, React Native 0.85, React 19, TypeScript, Expo Router (typed file-based routes) |
| **State & Caching** | Zustand (`authStore`, `settingsStore`, `scheduleStore`, `sessionStore`, `conceptMasterStore`, `codeVisualizerStore`, `gamificationStore`), TanStack React Query + AsyncStorage persistence |
| **AI Engine** | Google Gemini (`gemini-2.5-flash` with `gemini-flash-latest` automatic failover, multi-layer JSON sanitizer, blueprint completeness verifier, and personal BYO key support) |
| **Backend & Sync** | Firebase Auth (Email/Password + Google), Cloud Firestore, Firebase Storage, Cloud Functions + automatic **Local Study Desk Mode** fallback |
| **Windows Packaging** | Native .NET WinForms installer (`StudyWithBuddy-Setup.exe`) compiling via `csc.exe` with zero runtime prerequisites |

---

## 📁 Repository Structure

```text
StudyWithBuddy/
├── StudyWithBuddy-Setup.exe          # One-click Windows installer & launcher
├── installer/
│   ├── StudyWithBuddySetup.cs        # Open-source C# Windows installer source
│   └── app.ico                       # Application icon
├── docs/
│   └── screenshots/                  # Application screenshots showcased above
├── frontend/
│   ├── app/
│   │   ├── (auth)/                   # Login, Signup, Forgot Password, and BYO Gemini API Key Setup
│   │   ├── (onboarding)/             # 3-step student & buddy personalization wizard
│   │   ├── (tabs)/                   # Desk, Planner, Doubts, Study Club, Notebook tabs
│   │   └── modals/                   # Paper Predictor, Concept Master, FLUX Tracer, Doubt Solver,
│   │                                 # Schedule Builder, Live Session, Edit Profile
│   ├── src/
│   │   ├── ai/                       # Gemini client, key verification, JSON sanitizer & prompts
│   │   ├── components/ui/            # NotebookCard, StickyNote, WashiTape, PaperClip, StampBadge, etc.
│   │   ├── conceptMaster/            # 7-stage mastery progression engine & answer evaluation
│   │   ├── constants/                # Theme palettes, typography, shadows & config
│   │   ├── data/                     # Curriculum mock data & precomputed FLUX execution traces
│   │   ├── scheduling/               # Rule-based study scheduler & spaced repetition engine
│   │   ├── services/                 # Auth, AI, schedule, code visualizer, gamification, notifications
│   │   └── stores/                   # Zustand state stores
│   └── .env.example                  # Environment variable template
└── backend/                          # Firebase rules, indexes, and Cloud Functions
```

---

## ⚙️ Manual Installation (Windows / macOS / Linux)

If you prefer running manually without the Windows `.exe` installer:

```bash
# 1. Clone the repository
git clone https://github.com/imdilkashji/StudyWithBuddy.git
cd StudyWithBuddy/frontend

# 2. (Optional) Copy environment template if configuring custom Firebase credentials
cp .env.example .env

# 3. Install dependencies
npm install --legacy-peer-deps

# 4. Launch Web + Expo Go QR server
npm run web
```

> **Note:** Even with an empty `.env`, StudyWithBuddy Pro launches in **Local Study Desk Mode**, and you can paste your personal Google Gemini API key directly in the app right after signing in.

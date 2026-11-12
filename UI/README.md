# 🎓 RKSkillTube UI Design System & Prototype Architecture

> **Welcome to the RKSkillTube UI Hub!**  
> This directory contains the complete set of high-fidelity, feature-driven UI prototypes, design system tokens, and responsive frontend screens for **RKSkillTube** — a next-generation hybrid video streaming and course learning platform built for engineering students, creators, and platform administrators.

---

## 🔗 Official Project Links & External Resources

| Resource | URL Link | Description |
| :--- | :--- | :--- |
| **Google Stitch Platform** | [stitch.withgoogle.com](https://stitch.withgoogle.com/) | The AI-assisted UI design and rapid prototyping engine used to generate the layouts. |
| **RKSkillTube Stitch Project** | [stitch.withgoogle.com/projects/1557866825418234142](https://stitch.withgoogle.com/projects/1557866825418234142) | The live Google Stitch cloud project containing the complete set of interactive prototypes, artboards, and exports. |
| **Frontend Codebase** | [`frontend/src`](../frontend/src) | The production Next.js 14+ (App Router) TypeScript application where these prototypes are integrated. |
| **Feature Roadmap** | [`Feature-Based-Guide`](../Feature-Based-Guide) | Complete functional breakdown, API specifications, and architectural documentation. |

> [!IMPORTANT]
> **Note on Exported Files & Live Dev Reference:**  
> When downloading/exporting UI prototypes from Google Stitch, occasional parts, components, or styles may be missing in the static `code.html` export. While in dev mode or implementing features, you can directly open the **[RKSkillTube Stitch Project](https://stitch.withgoogle.com/projects/1557866825418234142)** to view the complete original screens, inspect full styling, and contribute directly.

---

## 🎨 Global Design System: "Obsidian Kinetic"

All screens follow the **Obsidian Kinetic** dark-mode design specification, with each screen folder containing its own dedicated `DESIGN.md` token and layout guide.

* **Background Surfaces:** Deep Obsidian & Slate (`#080B10`, `#0B0F17`, `#0F172A`).
* **Card Containers:** Frosted glassmorphism (`#111827 / 75% opacity`) with subtle 1px border strokes (`rgba(255, 255, 255, 0.08)`).
* **Primary Accents:** Electric Indigo (`#4F46E5`) & Hyper Blue (`#3B82F6`) for interactive controls and focus states.
* **Status & Indicator Accents:**
  * **Emerald Green (`#10B981`):** Verified badges, completed course progress, gross revenue, and successful transactions.
  * **Violet (`#8B5CF6`):** Google Gemini AI tutor assistance, study roadmaps, and automated transcript analysis.
  * **Amber / Yellow (`#F59E0B`):** Pending reviews, Celery transcoding queues, and moderation alerts.
  * **Crimson Red (`#EF4444`):** WAF threat mitigations, copyright strikes, and account suspensions.
* **Typography:** Clean sans-serif hierarchy (Geist / Inter) with monospace tabular numbers for analytics and timecodes.

---

## 📁 Directory Structure & Feature Organization

The UI prototypes are organized into **5 modular, feature-based directories**:

```text
UI/
├── 01-Authentication/
│   ├── Admin/
│   │   ├── Authentication_1/                                  # Invite-only restricted Super Admin Gateway
│   │   └── Authentication_2/                                  # Additional Admin Auth variant (in progress)
│   └── User/
│       ├── Authentication_1/                                  # Split-screen Student/Creator Login & Registration
│       ├── Authentication_2/                                  # Centered Glassmorphic Quick Auth Modal
│       └── User-Profile/                                      # Student Profile, Study Goals & Video Preferences
│
├── 02-RKSkillTube - Explore & Learning Feed and all/
│   ├── 01-RKSkillTube - Explore & Learning Feed/              # Home Discovery Feed (Hybrid videos + courses)
│   ├── 02-RKSkillTube - Subscriptions Feed/                   # Creator Story Reels & Chronological Subscriptions
│   ├── 03-RKSkillTube - Trending & Explore Feed/              # Ranked Trending Feed (#1, #2 engineering topics)
│   ├── 04-RKSkillTube - Watch Later Queue Management/         # Reorderable Watch Later Queue & Runtime Tracker
│   └── 05-RKSkillTube - Saved Playlists & Library Management/ # Custom Playlists & 3D Stacked Thumbnails
│
├── 03-RKSkillTube - Course & Video Watch Room/
│   ├── 01-RKSkillTube - Course & Video Watch Room/            # Cinema Video Player, Scrubber & AI Study Buddy
│   ├── 02-RKSkillTube - Course Curriculum & Syllabus Detail/  # Course Syllabus, Modular Lessons & Enrollment
│   └── 03-RKSkillTube - Certificate of Completion & Credential Verification/ # Tamper-Proof Certificate Verification
│
├── 04-RKSkillTube - Creator Studio Dashboard/
│   ├── 01-RKSkillTube - Creator Studio Dashboard/             # Creator Command Center & Deep Metrics
│   ├── 02-RKSkillTube - Course Curriculum Builder/            # Drag-and-Drop Course Syllabus Tree Builder
│   ├── 03-RKSkillTube - Content & Videos Management Studio/   # Content & Video Grid, Visibility & Batch Actions
│   ├── 04-RKSkillTube - Creator Analytics & Insights Dashboard/ # Retention Curves, Traffic Sources & Watch Time
│   ├── 05-RKSkillTube - Creator Monetization & Payouts Operations/ # Stripe/Razorpay Payouts & Membership Tiers
│   ├── 06-RKSkillTube - Comments & Student Q&A Management Inbox/ # Student Code Questions & Instructor Q&A
│   ├── 07-RKSkillTube - Channel & Studio Customization/       # Channel Banner, Layout Arranger & Links
│   ├── 08-RKSkillTube - Studio & Channel Settings/            # Transcoding Defaults, Moderation & Permissions
│   └── 09-RKSkillTube - Asynchronous Video & Course Upload Studio/ # Non-blocking Background Upload Dock
│
└── 05-RKSkillTube - Super Admin Operations Dashboard/
    ├── 01-RKSkillTube - Super Admin Operations Dashboard/     # Master Super Admin Command Center
    ├── 02-RKSkillTube - Super Admin Financial & Revenue Ledger/ # Platform Fee (20%) / Creator (80%) Ledger
    ├── 03-RKSkillTube - Legal Dispute & DMCA Compliance Console/ # DMCA Takedown Adjudication & Copyright Strikes
    ├── 04-RKSkillTube - Content Moderation & Quality Review Queue/ # Flagged Video Review Queue & AI Safety
    ├── 05-RKSkillTube - Infrastructure & Distributed Engine Dashboard/ # Celery Workers, Redis 7 & PostgreSQL Metrics
    ├── 06-RKSkillTube - User & Channel Governance Directory/  # 10M User Directory, Bans & Verified Badges
    ├── 07-RKSkillTube - Security & WAF Console/               # Cloudflare WAF Threat Mitigation & IP Blacklist
    ├── 08-RKSkillTube - Security & Audit Logs Console/        # Immutable ISO-Timestamped Admin Audit Trail
    └── 09-RKSkillTube - Global Platform Settings/             # Global Feature Flags & Emergency Maintenance Mode
```

---

## 📦 What is Inside Each Screen Folder?

Every completed screen folder contains three primary files:
1. **`code.html`**: The complete, standalone, production-ready HTML markup built with Tailwind CSS utility classes and modern SVG icons. You can open this file in any web browser to preview, inspect, or copy styling rules.
2. **`DESIGN.md`**: The screen-specific design tokens, color palette, typography, and component layout notes.
3. **`screen.png`**: A high-resolution rendered screenshot of the screen for instant visual reference during development and code review.

---

## 🚀 How to Use & Convert These UIs into Next.js React Code

### Step 1: Previewing Screens Locally
To inspect any screen without running a server, open the folder in your file explorer and double-click `code.html`. It will render in your default browser exactly as designed.

### Step 2: Route Mapping Reference
Each prototype corresponds directly to a Next.js 14 App Router route inside [`frontend/src/app`](../frontend/src/app):

| Prototype Screen | Destination Route in Next.js | Key Components to Build |
| :--- | :--- | :--- |
| `01-Authentication/User/Authentication_*` | `app/(auth)/login/page.tsx`<br>`app/(auth)/register/page.tsx` | Split-screen hero, OAuth buttons, password strength meter |
| `01-Authentication/User/User-Profile` | `app/(main)/users/me/settings/page.tsx` | Profile bio, engineering tags, video player preferences |
| `01-Authentication/Admin/*` | `app/(admin)/admin/gateway/page.tsx` | Hardware key (WebAuthn), TOTP input, restriction banner |
| `02-RKSkillTube - Explore & Learning Feed and all/01-RKSkillTube - Explore & Learning Feed` | `app/(main)/page.tsx` | Hero AI roadmap input, hybrid video & course cards grid |
| `03-RKSkillTube - Course & Video Watch Room/01-RKSkillTube - Course & Video Watch Room` | `app/(main)/watch/[videoId]/page.tsx` | Custom HLS player, chapter drawer, Gemini study chatbot |
| `03-RKSkillTube - Course & Video Watch Room/02-RKSkillTube - Course Curriculum & Syllabus Detail` | `app/(main)/courses/[courseId]/page.tsx` | Modular syllabus tree, preview trailer, enrollment card |
| `04-RKSkillTube - Creator Studio Dashboard/01-RKSkillTube - Creator Studio Dashboard` | `app/(creator)/studio/dashboard/page.tsx` | KPI metrics, recent upload tables, revenue breakdown |
| `04-RKSkillTube - Creator Studio Dashboard/09-RKSkillTube - Asynchronous Video & Course Upload Studio` | `components/video/VideoUploadDock.tsx` | Non-blocking floating bottom dock, Celery progress monitor |
| `04-RKSkillTube - Creator Studio Dashboard/02-RKSkillTube - Course Curriculum Builder` | `app/(creator)/studio/courses/page.tsx` | Drag-and-drop chapter modules, lesson attachments |
| `05-RKSkillTube - Super Admin Operations Dashboard/*` | `app/(admin)/admin/*` | Financial ledger, DMCA adjudication, Celery infrastructure |

### Step 3: Migration Workflow into React / TypeScript
1. **Extract Layout Primitives:** Open `code.html` and extract common structural wrappers into reusable components (e.g., `Card`, `Badge`, `Button`, `Modal`).
2. **Translate to JSX:** Replace HTML attributes with React equivalents (`class` ➔ `className`, inline styles ➔ Tailwind classes).
3. **Connect State & Hooks:**
   * Use **Zustand** stores (`frontend/src/store`) for persistent global state (e.g., active floating upload queue, user authentication tokens).
   * Use **TanStack Query** for fetching course curricula and video metadata from the FastAPI backend.
4. **Integrate Real Backend APIs:** Connect actions to FastAPI endpoints defined in `backend/app/api/v1` (e.g., presigned upload URLs, view tracking, course enrollments).

---

## 🔄 Git Workflow: Keeping Your Repository Synced

To commit and push updates to the UI prototypes:

```bash
# 1. View all tracked and untracked changes
git status

# 2. Stage all UI directory changes (including moved/deleted paths and README.md)
git add -A UI/

# 3. Commit with a structured conventional commit message
git commit -m "feat(ui): reorganize all UI prototypes into 5 feature modules and update UI README"

# 4. Push to GitHub
git push origin main
```

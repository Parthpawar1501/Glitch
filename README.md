# 🌀 GLITCH — Reality Distortion Engine for MentraOS

Turn your smart glasses into an artistic perception filter. GLITCH captures photos through MentraOS-compatible glasses and lets you apply **11 algorithmic visual effects** — from pixel sorting to thermal vision to kaleidoscope — all controlled by touchpad gestures.

## ✨ Features

- **11 Glitch Effects**: Original, Pixel Sort, RGB Shift, Scan Lines, Posterize, Thermal, Edge Glow, Vaporwave, Glitch Blocks, Noise Grain, Kaleidoscope
- **Gesture Controls**: Swipe to cycle effects, tap to capture, long-press to hear the current effect name
- **Live Photo Stream**: Real-time photo feed via SSE to the web dashboard
- **Voice Transcription**: Live speech-to-text displayed on glasses and dashboard
- **Web Dashboard**: Full React frontend with effect picker, photo gallery, and live preview
- **Text-to-Speech**: Effect names announced aloud when switching

## 📋 Prerequisites

- **[Bun](https://bun.sh/docs/installation)** runtime installed
- **GitHub Account** for repository hosting
- **Railway Account** (free) at [railway.com](https://railway.com)
- **MentraOS Account** at [console.mentra.glass](https://console.mentra.glass)
- **MentraOS** installed on your phone — [mentra.glass/install](https://mentra.glass/install)

---

## 🚀 Deploy to Railway (Recommended)

Railway gives you a production URL that's always online — no ngrok needed.

### Part 1: Set Up Your Repository

#### 1. Create Your Repository

- Go to this repo on GitHub
- Click the green **"Use this template"** dropdown → **"Create a new repository"**
- Name it something like `glitch-mentraos-app`
- Click **"Create repository"**

#### 2. Clone Locally

```
git clone https://github.com/YOUR_USERNAME/glitch-mentraos-app
cd glitch-mentraos-app
bun install
```

### Part 2: Deploy to Railway

#### 3. Create a Railway Project

- Go to [railway.com](https://railway.com) and sign in with GitHub
- Click **"Deploy a new project"** → **"Deploy from GitHub repo"**

#### 4. Connect Your Repository

- Select your new repository from the list
- If you don't see it, click **"Configure GitHub App"** to grant Railway access
- Railway will start setting up your project

#### 5. Get Your Public URL

- Go to the **Settings** tab in your Railway project
- Under **Networking → Public Networking**, click **"Generate Domain"**
- You'll get a URL like: `glitch-production-fa42.up.railway.app`
- **Copy this URL** — you need it next

### Part 3: Register with MentraOS

#### 6. Register in Developer Console

- Go to [console.mentra.glass](https://console.mentra.glass) and sign in
- Click **"Create App"** and fill in:
  - **Package Name**: `com.yourName.glitch-reality-distortion` (must match your `.env`)
  - **Server URL**: `https://your-app.up.railway.app`
  - **Webview URL**: `https://your-app.up.railway.app/webview`
  - **Permissions**: Add **CAMERA** and **MICROPHONE**
- Click **"Create App"**
- **Save your API key** — it won't be shown again

#### 7. Import App Configuration

- In the Developer Console, scroll to **Configuration Management**
- Click **"Import app_config.json"**
- Upload the `app_config.json` file from your cloned repo
- Click **"Save Changes"**

This auto-configures permissions, settings toggles, and tools.

#### 8. Set Environment Variables in Railway

In your Railway project dashboard, go to the **Variables** tab and add:

| Variable | Value |
|---|---|
| `PACKAGE_NAME` | `com.yourName.glitch-reality-distortion` |
| `MENTRAOS_API_KEY` | Your API key from step 6 |
| `NODE_ENV` | `production` |

> **Note:** Railway sets `PORT` automatically — you don't need to add it.

#### 9. Deploy

- Click the purple **"Deploy"** button on the Railway dashboard
- Wait 1–2 minutes for the build to complete
- Your app is now live! 🎉

### Part 4: Test Your App

1. Open **MentraOS** on your phone
2. Find your app in the app list and tap to start
3. **Gesture controls on glasses:**
   - **Tap** → Capture photo with current effect
   - **Double tap** → Capture as original (no effect)
   - **Swipe forward** → Next effect
   - **Swipe backward** → Previous effect
   - **Swipe up** → Reset to Original
   - **Swipe down** → Random effect
   - **Long press** → Announce current effect
4. Open the webview from MentraOS to see the live dashboard

### Part 5: Continuous Deployment

Push to GitHub → Railway deploys automatically:

```
git add .
git commit -m "Update glitch effects"
git push origin main
```

Railway redeploys within 1–2 minutes. Restart your app in MentraOS to see changes.

---

## 🖥️ Local Development (with ngrok)

If you prefer to develop locally before deploying:

### 1. Install ngrok

```
brew install ngrok
```

Create an ngrok account and set up a [static URL](https://dashboard.ngrok.com/).

### 2. Register Your App

Follow steps 6–7 above, but use your ngrok URL as the Server URL and Webview URL.

### 3. Set Up Environment

```
cp .env.example .env
```

Edit `.env` with your details:

```
PORT=3000
PACKAGE_NAME=com.yourName.glitch-reality-distortion
MENTRAOS_API_KEY=your_api_key_here
NODE_ENV=development
```

### 4. Run

```
bun install
bun run dev
```

### 5. Expose with ngrok

```
ngrok http --url=YOUR_NGROK_STATIC_URL 3000
```

---

## 🏗️ Project Structure

```
src/
├── index.ts                    # Entry point — Bun.serve() + Hono app
├── env.d.ts                    # Type declarations
├── frontend/
│   ├── index.html              # HTML shell
│   ├── index.css               # Tailwind styles
│   ├── frontend.tsx            # React entry
│   ├── App.tsx                 # Root component
│   ├── components/             # UI components
│   ├── pages/                  # Page views
│   ├── lib/                    # Utilities
│   ├── styles/                 # Additional styles
│   └── assets/                 # Static assets
├── server/
│   ├── GlitchApp.ts            # AppServer — session lifecycle
│   ├── CameraApp.ts            # Base camera app server
│   ├── session/
│   │   └── User.ts             # Per-user state container
│   ├── manager/
│   │   ├── PhotoManager.ts     # Photo capture + SSE broadcast
│   │   ├── EffectManager.ts    # 11 glitch effects + cycling
│   │   ├── InputManager.ts     # Touchpad + button handlers
│   │   ├── TranscriptionManager.ts  # Speech-to-text
│   │   ├── AudioManager.ts     # Text-to-speech
│   │   ├── StorageManager.ts   # User preferences
│   │   └── SessionManager.ts   # User session registry
│   ├── routes/
│   │   └── routes.ts           # Hono route definitions
│   └── api/
│       ├── health.ts           # GET /api/health
│       ├── photo.ts            # Photo endpoints
│       ├── effects.ts          # Effect CRUD endpoints
│       ├── stream.ts           # SSE streams
│       ├── audio.ts            # TTS endpoints
│       └── storage.ts          # Preference endpoints
└── public/
    └── assets/                 # Served static files
```

## 🔌 API Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/effects` | List all 11 effects |
| `GET` | `/api/current-effect` | Get active effect |
| `POST` | `/api/set-effect` | Set effect by ID |
| `POST` | `/api/next-effect` | Cycle to next effect |
| `POST` | `/api/prev-effect` | Cycle to previous effect |
| `GET` | `/api/photo-stream` | SSE photo stream |
| `GET` | `/api/effect-stream` | SSE effect change stream |
| `GET` | `/api/transcription-stream` | SSE transcription stream |
| `GET` | `/api/latest-photo` | Get most recent photo |
| `GET` | `/api/photo/:requestId` | Get photo by ID |
| `POST` | `/api/speak` | Text-to-speech on glasses |
| `POST` | `/api/stop-audio` | Stop current audio |
| `GET` | `/api/theme-preference` | Get UI theme |
| `POST` | `/api/theme-preference` | Set UI theme |

## 🛠️ Troubleshooting

**App not responding after Railway deploy?**
- Check Railway logs for errors
- Verify environment variables are set correctly
- Make sure your API key is valid

**Events not firing on the glasses?**
- Confirm CAMERA and MICROPHONE permissions are declared in the Developer Console
- Check that the user approved permissions when installing

**Photos not appearing in the dashboard?**
- Ensure the glasses are connected (check for "session started" in logs)
- Open browser DevTools → Network tab to verify SSE connection to `/api/photo-stream`

**Webview not loading?**
- Verify the Webview URL in the Developer Console matches your Railway URL + `/webview`
- Try loading the URL directly in a browser

## 📚 Documentation

- [MentraOS Docs](https://docs.mentraglass.com)
- [Camera API](https://docs.mentraglass.com/app-devs/core-concepts/camera)
- [Permissions Guide](https://docs.mentraglass.com/app-devs/core-concepts/permissions)
- [Railway Deployment Guide](https://docs.mentraglass.com/app-devs/getting-started/deployment/railway-deployment)

## 📄 License

ISC
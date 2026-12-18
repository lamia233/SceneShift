# SceneShift — 5-Minute Live Presentation Script

Use this script to deliver a smooth, high-impact developer meetup demo—even if venue Wi-Fi drops.

---

## Pre-Show Checklist (2 Minutes Before Stage)
1. Start backend (`uvicorn app.main:app --host 127.0.0.1 --port 8000`) with `backend/.env` configured (or run Demo Mode offline if no key is set).
2. Start frontend (`npm.cmd run dev`) and open `http://127.0.0.1:5173` in **Chrome** or **Edge** (for microphone + voice playback).
3. Keep 1–2 ordinary photos ready on your Desktop (e.g., a desk, coffee table, or room) for the live upload moment.
4. Confirm laptop audio volume is up so the audience can hear an object speak!

---

## Minute 0:00 – 0:45 | The Hook (Landing Page)
- Open the Landing Page full-screen.
- Read the headline: **"What if everything around you could talk?"**
- Click 2 floating labels right on the hero preview photograph (e.g., **Espresso Machine** and **Fiddle-Leaf Fig Tree**) so the audience sees the photograph itself acting as the interface.
- Say: *"Most AI apps put a text box in front of you. SceneShift makes the photograph itself the interface."*

---

## Minute 0:45 – 2:00 | Live Upload & Vision Analysis (or Demo Fallback)
- Click **Enter Your World**.
- Drag and drop an ordinary photograph from your laptop (if Wi-Fi is down, click **Explore Demo** instead—zero friction).
- Click **Analyze Photograph** and point out the real processing stages:
  1. *Looking closer at your world...*
  2. *Discovering the objects around you...*
  3. *Bringing your world to life...*
- Watch the responsive normalized hotspots animate onto the photograph. Resize the browser window slightly to show the hotspots stay locked to every object.

---

## Minute 2:00 – 3:15 | Talk to an Object (The "Wait, How?!" Moment)
- Click a recognizable object (e.g., **Espresso Machine** or a chair in your photo).
- Show the floating Object Panel: grounded facts, contextual personality, and quick actions.
- Click **How You Work** or **Talk to Me** and speak into your microphone:
  > *"What happens if you stop working during the morning rush?"*
- Let the object respond aloud via browser speech synthesis!

---

## Minute 3:15 – 4:15 | Talk to the Entire Scene & Bring the Scene to Life
- Click **Talk to Scene** in the top toolbar and ask: *"What interesting details might I have missed?"*
- Next, click **Bring the Scene to Life** and select **Funny** or **Mystery**.
- Point out the highlighted clickable object tags woven directly into the generated story.
- Click one of the objects inside the story to jump straight back to that object's panel and highlight it on the photograph.

---

## Minute 4:15 – 5:00 | Architecture & Privacy Wrap-Up
- Click the **Settings** gear icon in the navbar to show live provider health (`OpenAI` / `Gemini` / `Anthropic`), explain that API keys stay strictly on the FastAPI backend, and note that photos are processed temporarily without remote persistence.
- End with: *"Any photograph on your phone can become a living world in seconds."*

# AI Usage Log

## Tools used
- **Antigravity CLI (`agy`)** with Gemini 4 Hydrogen (High) for architecture inspection, UI/UX refinement, debugging, and assignment compliance review.
- Raw exported chat log: [`ai-logs/session.json`](./ai-logs/session.json) (keys/secrets absent).

## Real prompts used (from `ai-logs/session.json` & final audit)
1. `"can u tell me project ka flow khaisa he"` — Mapped the end-to-end flow from `/` -> `/bowl` -> MediaPipe browser pose extraction -> `/api/score` -> `/r/[id]` + `/leaderboard`.
2. `"ui/ux is not good of this website and skeleton image remove and use bumrah diff gif or any look like image and website should not look like ai slop okay"` — Replaced generic stick-figure hero with custom bowler artwork + CSS/SVG overlay.
3. `"can u tell me ki phone kidar rahna chaiya while bowling action ?"` / `"but pdf mai kya bola he ki phone konsai side pa rahna chaiya"` — Aligned camera setup diagram (`components/Placement.tsx`) to side-on view at waist height.
4. `"color is not good background for ref see this https://bowllikebumrah.com/ // yellow is l ant t company company dont use"` — Adjusted dark stadium palette in `app/tokens.css` and `app/globals.css` without using L&T Finance branding or yellow.
5. `"VID_20261213_183546221 // this video showing this err"` / `"VID_20261213_205048303.mp4 its showing this now"` — Debugged real mobile clip extraction and rejection messages.
6. `"are u sure this is benchmark of jasprit bumrah?"` — Clarified in `SCORING.md` that targets are hand-picked coach starting values, not directly measured from Bumrah footage.
7. `"C:\\Users\\Adarsh Singh\\Downloads\\Junior AI full stack developer - Final Assignment.pdf // kya based on assigment mere project staisfy ho raha he"` & `"change kar do"` — Full brief audit and fixes (OG image route typo, duplicate fingerprint repeatability handling, Home page scope cleanup, `.env.example`, `README.md`, `AI_USAGE.md`, `AI_SESSIONS.json`).

## Times the AI got it wrong / needed correction
- **React hydration mismatch & UI rework**: Initial hero/layout iterations caused a Next.js hydration attribute mismatch and generic styling that needed manual correction.
- **Camera placement confusion**: Had to cross-check the brief against side-on geometry so `Placement.tsx` clearly showed side-on landscape capture rather than front-facing camera.
- **OG image filename typo (`opegraph-image.tsx`)**: Caught during final audit — Next.js requires `opengraph-image.tsx` (with `n`) to serve WhatsApp preview cards.
- **Extra Home section**: An extra `"How we score your action"` section had been added to `app/page.tsx` even though the brief warns against extra features/sections on pages; removed during final cleanup.
- **Duplicate submission vs repeatability**: Returning HTTP 409 on identical joint fingerprints blocked testing repeatability on the same clip twice; changed to return the existing result `id` without inserting a duplicate leaderboard row.

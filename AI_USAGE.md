# AI usage

## Tools used
- **Claude**: Used for initial planning and generating the first version of the project scaffold.
- **Antigravity CLI (`agy`)**: Used for project walkthrough, UI/UX overhaul, image generation (`image-generator` subagent for `public/images/bumrah-action.jpg`), assignment brief compliance checks, Prisma/Neon troubleshooting, and scoring/replay fixes.

## Real prompts used (in `ai-logs/session-2026-12-13.json`)
- `"can u tell me project ka flow khaisa he"`
- `"ui/ux is not good of this website and skeleton image remove and use bumrah diff gif or any look like image and website should not look like ai slop okay"`
- Provided the assignment brief PDF and prioritized its rules
- `"can u do animated or motion work in image of ui/ux it will look good"`
- `"color is not good background for ref see this https://bowllikebumrah.com/ // yellow is l ant t company company dont use this color"`
- Tested real clips (`VID_20261213_183546221.mp4`, `VID_20261213_205048303.mp4`) and reported errors
- `"can u add how we gave scrore and skeleteon to the landing page and video"`
- `"ui or bhi thik ho saktha he"`

## Times the AI got it wrong / needed correction
1. **Default skeleton toggle & button height**: During the first UI pass, the AI defaulted the Result video skeleton overlay to `Off` and added a `36px` `.btn-sm` variant—both violated the brief (`skeleton drawn on top` on Result + uniform `48px` height / `12px` radius on all buttons). Fixed to default `On` and uniform `48px` buttons.
2. **Yellow brand color**: The initial palette used gold/yellow (`#ffd23f` / `#f5c438`), which matches L&T Finance's campaign color. Replaced across `app/tokens.css`, `app/globals.css`, and `app/r/[id]/opengraph-image.tsx` with stadium royal-blue, floodlight-sky, and pitch-turf emerald.
3. **Hydration mismatch & DB schema**: Removing SVG `width`/`height` attributes while `next dev` was running caused a transient client/server mismatch until refreshed, and `lib/store.ts` initially threw `P2021` because the Neon `results` table had not been migrated yet (`npx prisma migrate deploy`).
4. **IndexedDB replay race & `t=0` release pick**: `saveClip()` in `lib/local.ts` did not `await` `tx.oncomplete` before navigating to `/r/[id]`, and `scoreClip()` in `lib/scoring.ts` could lock onto an early raised arm at `t = 0` with no prior upswing. Both were fixed and verified.

## Exported chats
- Redacted session log exported to [ai-logs/session-2026-12-13.json](ai-logs/session-2026-12-13.json).

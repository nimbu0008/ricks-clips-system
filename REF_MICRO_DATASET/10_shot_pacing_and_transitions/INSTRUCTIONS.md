# INSTRUCTIONS — `10_shot_pacing_and_transitions/` (Shot Rhythm & Transition Oracle)

> **Used By:** **Agent 05** (`story.ts` `SHOTS`, `XFADE`, `FLASH_AT`) & **Agent 06** (Director)  
> **Data File:** [shot_pacing_data.json](./shot_pacing_data.json) (`4,519 bytes`, measured across all 6 reference `.mp4`s)  
> **Strict Non-Interference:** Owns **shot durations, cut/dissolve/flash cadence, and `words.json` beat alignment ONLY**.

---

## 1. Purpose of `shot_pacing_data.json`

Provides exact measured shot rhythm across all 6 reference `.mp4`s (**`median_shot_duration_s = 1.93 s`**, `p25 = 0.58 s`, `p75 = 4.62 s`, with **`0–1` hard cuts** in 4 of 6 videos).

---

## 2. How Agents Must Use This Data

1. **Target Average Shot Length (ASL):** **`1.2 – 2.4 s`** (`4–8` spoken words per shot). Split any `> 4 s` explanation into two distinct camera angles/vectors.
2. **Transitions (Avoid Harsh Jump Cuts):**
   - `FLASH_AT`: `4 f` white flash after the hook.
   - `XFADE`: `3–8 f` cross-dissolve on place/time shifts.
   - Hard cuts: **only** on `> 50%` reframe or `> 40%` zoom.
3. **Word-Sync (`words.json`):** Every cut, transition peak, and reaction lands **`0–3 frames` BEFORE** its trigger word.
4. **Captions Override:** Reference shorts show 1–2 word subs at `Y = 65–72%`, but **OUR `SKILL.md` rule is NO CAPTIONS** unless the user explicitly asks.

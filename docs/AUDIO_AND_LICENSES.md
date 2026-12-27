# Audio Attribution, Licensing & Third-Party Disclosure

## 1. Ambient Soundscapes (`frontend/src/audio/ambientEngine.ts`)
All five ambient sound layers inside Mellow are **100% original and procedurally generated in real time** using the standard browser **Web Audio API**:
- **Rain** — filtered pink noise (`BiquadFilterNode`, bandpass)
- **Ocean waves** — brown noise with slow sinusoidal low-pass LFO modulation
- **Forest ambience** — pink noise with slow breeze LFO modulation
- **Gentle instrumental** — soft low-pass harmonic chord drone (sine/triangle oscillators)
- **White noise** — smoothed soft-band white noise (low-pass 1800 Hz)
- **Reflection timer chime** — short sine tone with exponential decay

**License:** Original code created for Mellow — zero copyrighted samples, zero external downloads, zero audio tracking, and zero autoplay.

## 2. Curated Music Catalogue (`frontend/src/data/musicCatalogue.ts`)
- Mellow **never** downloads, hosts, or redistributes copyrighted songs.
- Curated Telugu, Hindi, and English entries link externally to legitimate YouTube search results for official label/artist uploads (`A.R. Rahman`, `Ilaiyaraaja`, `T-Series Acoustics`, `Zee Music Company`, `Sony Music India`, `Lofi Girl`, `Chillhop Music`, `Dreamhop Music`).
- No fabricated YouTube video IDs are used.
- External links open in a new tab only on explicit user click; YouTube's third-party privacy policy applies after leaving Mellow.

## 3. Verified Support Resources (Updated 2026-12-27)
- **Tele-MANAS (`14416` / `1-800-891-4416`)** — Active 24/7 toll-free national mental health helpline, Ministry of Health and Family Welfare, Government of India (`https://telemanas.mohfw.gov.in/`).
- **ERSS (`112`)** — Pan-India emergency response.
- **Women Helpline (`181`)** — 24/7 toll-free crisis support for women.
- **International Directory:** `https://findahelpline.com/`
- **Removed (2026-12-27):** **KIRAN (`1800-599-0019`)** was removed as an independently active helpline following the Government of India's February 2024 merger/phase-out announcement: `https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=2006265&lang=2&reg=48`.

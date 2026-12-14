# THE TERMINAL — V2 audit of the V1 implementation

Date: 2026-12
Subject: the pre-V2 terminal at `/terminal` (`TerminalExperience.tsx`, 553 lines),
inspected in source and in a real Chromium session (1440×900 and 390×844,
Playwright; SwiftShader software rendering).

## What was real

| Feature | Verdict | Evidence |
| --- | --- | --- |
| Boot sequence | Real, 6 lines over ~2.2 s, line-by-line | 0 lines at 300 ms, 6 at 2500 ms; skip button present until done |
| Skip boot | Real | Button, typing and submitting all skip immediately |
| Command execution | Real, answered from shared `site`/`projects`/`profile` data | `help`, `whoami`, `projects`, `cat 1`, `skills`, `motion`, `echo` all returned correct records |
| History | Real, persisted in `localStorage` (`field:terminal-history`, 50 entries) | ArrowUp recalled `echo hello field`, then `xyzzy` |
| Tab completion | Real | `op` → `open `, `open th` → `open thermal `; double-Tab listed candidates |
| Unknown commands | Answered with guidance | `command not found: xyzzy — type "help"…` (no suggestions) |
| Experience switching | Real | `field`/`editorial`/`lab` used the experience transition; `goto` covered routes |
| Station opening | Real but left the route | `open 2` navigated to `/research/cheme-llm` |
| Motion settings | Real | `motion` printed preference + effective state; REDUCED/OFF behaved |
| Direct controls | Real links, 44 px targets | Field/Editorial/Lab/Research/Profile/Contact/Selector |
| Mobile | No overflow (document 1104 px), 16 px input (no focus zoom), Run button works, no auto-focus on touch | Measured |
| Console | 0 errors across the audit session | — |

## What was merely represented, or missing

- **No visual stage.** `open`, `research` and friends either navigated away or
  printed text. There was no `visualize aperture`, no `inspect aperture`, no
  `theme`, and no way for a command to transform the page in place.
- **`clear` did not clear the boot record.** After `clear`, 6 boot lines remained.
- **No touch command surface.** Touch users got route links only; commands
  required typing. Suggestions did not exist.
- **Generic presentation.** A centred single column (56 rem), mono title,
  `bash — 80×24` chrome, and error lines using the same Glacier colour as
  boot lines. Functional, but indistinguishable from a default terminal skin.
- **Boot lines were static text** (`loading shared portfolio record … ok`)
  rather than values read from the actual environment.
- **History edge:** submitting an empty line still recorded nothing (correct),
  but there were no keyboard shortcuts beyond Tab/↑/↓ and no `Esc` handling.

## Honesty check

Nothing in V1 faked data: every answer came from the shared portfolio records,
`resume` honestly opened the profile route, and there was no simulated shell.
The gap was expressive, not truthful — the terminal worked, but it did not
behave like an interface to the research itself. That is what V2 addresses.

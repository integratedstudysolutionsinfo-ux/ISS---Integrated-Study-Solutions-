# Implementation Plan - News Ticker & Hero Section Spacing Refinement

## Overview
Polish the news ticker bar and homepage hero layout based on user feedback:
1. **Ticker Lead Badge**: Change the label text from `Latest Updates` to **`Updates`**.
2. **Compact "All Notices" Pill**: Reduce the footprint and sizing of the right-side "All Notices" container.
3. **Pacing Adjustment**: Slow down the continuous horizontal marquee from 42s to **65s per cycle** for a relaxed, easily readable pace.
4. **Hero Heading Vertical Spacing**: Add comfortable top padding (32px / `pt-8 sm:pt-10`) to the hero section in `Home.tsx` so the main heading "INTEGRATED STUDY SOLUTIONS" has clear breathing room and never touches the news ticker bar.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> The following parameters were confirmed via user clarification:
> - **Scrolling Speed**: Relaxed pace (65 seconds per marquee cycle).
> - **Hero Spacing**: Comfortable spacing (32px padding above hero heading).

---

## 1. User Experience & Visual Refinements

```
┌────────────────────────────────────────────────────────────────────────┐
│ NAVBAR: ISS Academy [Home] [About Us] ... [Admissions] [Search]        │
├────────────────────────────────────────────────────────────────────────┤
│ NEWS TICKER: [● Updates]   ✦ Marquee Stream (65s loop) ✦   [All >]     │
├────────────────────────────────────────────────────────────────────────┤
│                                                                        │
│ ▲ +32px Comfortable Vertical Breathing Room                            │
│                                                                        │
│ HERO SECTION:                                                          │
│ INTEGRATED STUDY SOLUTIONS                                             │
│ Fides, Veritas, Ingenium                                               │
│ ...                                                                    │
└────────────────────────────────────────────────────────────────────────┘
```

### Planned Adjustments
1. **`NewsTicker.tsx` Lead Badge**:
   - Change `Latest Updates` to `Updates` with the pulsing amber dot and megaphone icon.
2. **`NewsTicker.tsx` Right Controls**:
   - Streamline the container: reduce padding and font size to `text-[10px]` with subtle borders so the center marquee stream gets maximum width.
3. **`NewsTicker.tsx` Keyframe Animation**:
   - Update CSS animation duration: `animation: newsTickerMarquee 65s linear infinite;`
4. **`Home.tsx` Hero Layout**:
   - Add `pt-8 sm:pt-10 md:pt-12` to the hero content container, ensuring the title and Latin motto sit comfortably below the ticker.

---

## Verification Plan
1. **Badge Check**: Verify the ticker's left pill displays "Updates".
2. **All Notices Check**: Verify the right-side button is compact and well-proportioned.
3. **Speed Check**: Verify the marquee scrolls smoothly and at a gentle, readable 65s pace.
4. **Spacing Check**: Verify that "INTEGRATED STUDY SOLUTIONS" has clear 32px+ separation from the bottom of the news ticker on desktop and mobile.
5. **Compilation & Linting**: Run `lint_applet` and `compile_applet` to ensure zero regressions.

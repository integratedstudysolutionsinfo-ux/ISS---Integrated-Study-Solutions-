# Implementation Plan - Restoring Original Navbar Colors with High-Legibility Link Text

## Overview
Revert the header background back to the original deep navy (`bg-blue-950`) and restore original button colors (`bg-amber-500`, `bg-sky-500`), while adjusting only the **link text color, font weight, and contrast** to ensure maximum legibility against the navy background on both desktop and mobile.

---

## Proposed Changes

### `src/components/Navbar.tsx`
1. **Header Background & Base Styling**:
   - Revert header container back to original `bg-blue-950 sticky top-0 z-50 shadow-md font-['Poppins',sans-serif]`.
   - Restore portal button (`bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold`) and login button (`bg-sky-500 hover:bg-sky-400 text-white font-bold`).

2. **Desktop Link Text Visibility Adjustments**:
   - Font size & weight: `text-xs xl:text-sm font-semibold`.
   - Default text color: Pure crisp white (`text-white hover:text-sky-400 transition-colors`).
   - Active link text color: Vibrant sky blue (`text-sky-400 border-b-2 border-sky-400 pb-0.5 font-bold`).
   - Dropdown menus: Clean white cards (`bg-white border border-slate-100 shadow-xl`) with dark slate text (`text-slate-800 font-medium hover:bg-sky-50 hover:text-sky-600`).

3. **Mobile 2-Column Grid Adjustments**:
   - Section headers: Bright sky blue (`text-sky-400 font-extrabold text-[10px] uppercase tracking-wider`).
   - Standard link cards: Translucent navy cards with crisp white text (`bg-blue-900/60 border-blue-800/80 text-white font-bold text-xs py-2.5 px-3 hover:bg-blue-900/90 hover:text-sky-300`).
   - Active link cards: Highlighted sky blue cards (`bg-sky-500/25 border border-sky-400 text-sky-300 font-extrabold py-2.5 px-3 shadow-xs`).

---

## Verification
- Verify navbar retains original `bg-blue-950` look and feel with high text legibility.
- Run `lint_applet` and `compile_applet`.

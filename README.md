# Intro to Electronics

![Screenshot](./.github/assets/screenshot_001.png)

An interactive, single-file field guide to practical hobby electronics, aimed at
people who have already soldered a project or two (ESP32, WLED, buck converters)
and want to understand the *why*.

Open `electronics-from-1.html` in a browser. No build step, no network needed.

The site is also deployed with GitHub Pages. To enable deployment, set the Pages
source to **GitHub Actions** in the repository settings. Pushes to `main` then
publish the page at https://ndom91.github.io/intro-to-electronics/.

## Chapters

0. The mental model: voltage, current loops, Ohm's law, power
1. Why that resistor is there: LEDs, pull-ups, dividers, data lines
2. Capacitors and power: decoupling, RC timing, LDO vs buck, PSU budgets
3. Transistors and MOSFETs: switching loads, flyback diodes, logic levels
4. Perfboard and datasheets: layout workflow, the mirror problem, debugging

Each chapter has interactive widgets, bench exercises and a self-check quiz.
Widget numbers are realistic but simplified. Check real datasheets before
relying on them for a design.

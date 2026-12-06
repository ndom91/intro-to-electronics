# Electronics, from 1

Why does an LED need a resistor? What is that capacitor doing next to a chip?
And how can a tiny microcontroller switch a much bigger load?

Electronics, from 1 is an interactive field guide to the ideas behind practical
circuits. It uses an ESP32 and an LED strip as a running example, with worked
examples and small experiments you can play with as you learn. You don't need
to have built a circuit before.

[![Open the guide](https://img.shields.io/badge/Open%20the%20guide-2563eb?style=for-the-badge)](https://ndom91.github.io/intro-to-electronics/)

![The guide's opening page, showing its five chapters as a circuit diagram](./.github/assets/screenshot_002.png)

## What you'll learn

- **The basics:** voltage, current, resistance, power and how a circuit forms a loop.
- **Resistors:** limiting current, pull-ups, voltage dividers and data lines.
- **Capacitors and power:** decoupling, timing, regulators and power budgets.
- **Transistors:** using a small signal to switch a load, plus PWM and flyback diodes.
- **Putting it together:** building on perfboard, reading datasheets and debugging.

Each chapter has interactive widgets, bench exercises and a self-check. Start at
the beginning or jump to a question you're curious about. There's also a cheat
sheet for when you need a quick reminder.

The examples use simplified models, so check the datasheets for your actual
components before relying on the numbers in a design.

## Run it locally

```bash
npm install
npm run dev
```

To produce a single self-contained offline HTML file (`dist/index.html`):

```bash
npm run build
```

Run unit tests with `npm test`.

## Deployment

GitHub Actions publishes the guide to GitHub Pages when changes are pushed to
`main`. The Pages source must be set to **GitHub Actions** in the repository
settings.

## License

MIT

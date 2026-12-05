# G1072: Filament Clepsydra

A playable 2D platformer and water-clock puzzle game set inside a futuristic vacuum-tube laboratory, built with HTML5 Canvas, CSS, and vanilla JavaScript.

## Concept & Gameplay

- **Tungsten-Glow Clepsydra**: Operate water-drip fill and drain siphons to match transparent glass vessel water levels within their target bands.
- **Gate Equilibrium**: Blast gates and the chamber Exit Gate unlock only while their required vessels remain within target thresholds.
- **Tri-Phase Barriers**: Energy barriers cycle through **RED**, **AMBER**, and **CYAN**. A barrier opens only when the laboratory's current barrier phase matches its color.
- **Laboratory Hazards**: Evade patrolling cathode arc drones, plasma trenches, and **overheating glass anodes** that cycle from cool to warning to active thermal overload.

## Playable Chambers

1. **Level 1 – EASY (`Chamber I: Primary Siphon`)**: Single vessel, slow barrier phase (`4.5s`), introductory drone and anode.
2. **Level 2 – MEDIUM (`Chamber II: Twin Equilibrium`)**: Two evaporating vessels (`ALPHA` & `BETA`), internal blast gate, moderate barrier cycle (`3.0s`), and plasma trench.
3. **Level 3 – HARD (`Chamber III: Split-Lane Core`)**: Split-lane upper/lower layout, three evaporating vessels (`CATHODE`, `ANODE`, `CORE`), dual blast gates, rapid barrier cycle (`2.1s`), and fast hazards.

## Manual Controls

| Input | Action |
| --- | --- |
| `A` / `D` or `◀` / `▶` | Move left / right |
| `Space` (or `W` / `▲`) | Jump |
| `E` | Toggle nearby siphon valve |
| `Mouse Click` | Click siphon valve consoles directly on canvas |
| `ESC` | Pause / resume simulation |

## Running Locally

Open `index.html` in a modern browser, or start a local server:

```bash
npm start
```

Then visit `http://localhost:8172`.

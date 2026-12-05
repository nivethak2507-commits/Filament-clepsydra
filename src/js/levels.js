// Level definitions for G1072: Filament Clepsydra (Logical canvas: 1200 x 680)
window.LEVELS = [
  {
    id: 1,
    name: 'Chamber I: Primary Siphon',
    difficulty: 'EASY',
    diffClass: 'diff-easy',
    description:
      'Learn the clepsydra basics. Match Vessel I to 65%, wait for the Cyan barrier to open, and reach the exit gate.',
    timeLimit: 150,
    barrierCycle: 4.5,
    spawn: { x: 65, y: 545 },
    hazardFloorY: null,
    platforms: [
      { x: 0, y: 600, w: 1200, h: 80 },
      { x: 160, y: 525, w: 160, h: 20 },
      { x: 360, y: 455, w: 290, h: 22 },
      { x: 675, y: 530, w: 100, h: 18 },
      { x: 790, y: 465, w: 410, h: 22 }
    ],
    vessels: [
      {
        id: 'V1',
        label: 'VESSEL I',
        x: 525,
        y: 185,
        w: 66,
        h: 225,
        initial: 15,
        target: 65,
        tolerance: 9,
        fillRate: 13,
        drainRate: 15,
        leakRate: 0
      }
    ],
    siphons: [
      { id: 'L1_FILL', vesselId: 'V1', mode: 'fill', label: 'V1 DRIP', x: 210, y: 560, w: 48, h: 40 },
      { id: 'L1_DRAIN', vesselId: 'V1', mode: 'drain', label: 'V1 DRAIN', x: 415, y: 415, w: 48, h: 40 }
    ],
    gates: [],
    exitGate: { x: 1110, y: 375, w: 58, h: 90, requiresVessels: ['V1'] },
    barriers: [
      { color: 'CYAN', x: 910, y: 345, w: 22, h: 120 },
      { color: 'AMBER', x: 640, y: 480, w: 22, h: 120 }
    ],
    drones: [
      { x: 760, y: 572, minX: 700, maxX: 990, speed: 75, r: 16 }
    ],
    anodes: [
      { x: 470, y: 572, cycle: { cool: 3.0, warn: 1.6, hot: 1.6 }, offset: 0 }
    ]
  },
  {
    id: 2,
    name: 'Chamber II: Twin Equilibrium',
    difficulty: 'MEDIUM',
    diffClass: 'diff-medium',
    description:
      'Synchronize two evaporating vessels. Alpha unlocks the center blast gate; both Alpha & Beta unlock the exit.',
    timeLimit: 135,
    barrierCycle: 3.0,
    spawn: { x: 55, y: 530 },
    hazardFloorY: 652,
    platforms: [
      { x: 0, y: 585, w: 310, h: 95 },
      { x: 50, y: 505, w: 130, h: 18 },
      { x: 200, y: 430, w: 210, h: 20 },
      { x: 360, y: 585, w: 160, h: 20 },
      { x: 640, y: 585, w: 170, h: 20 },
      { x: 460, y: 450, w: 290, h: 22 },
      { x: 870, y: 585, w: 330, h: 95 },
      { x: 1060, y: 515, w: 110, h: 18 },
      { x: 795, y: 440, w: 225, h: 20 },
      { x: 815, y: 365, w: 115, h: 18 },
      { x: 955, y: 305, w: 245, h: 22 }
    ],
    vessels: [
      {
        id: 'V1',
        label: 'ALPHA',
        x: 300,
        y: 120,
        w: 60,
        h: 195,
        initial: 10,
        target: 50,
        tolerance: 8,
        fillRate: 19,
        drainRate: 21,
        leakRate: 0.7
      },
      {
        id: 'V2',
        label: 'BETA',
        x: 845,
        y: 110,
        w: 60,
        h: 195,
        initial: 20,
        target: 75,
        tolerance: 8,
        fillRate: 19,
        drainRate: 21,
        leakRate: 0.7
      }
    ],
    siphons: [
      { id: 'L2_V1_FILL', vesselId: 'V1', mode: 'fill', label: 'A DRIP', x: 110, y: 545, w: 46, h: 40 },
      { id: 'L2_V1_DRAIN', vesselId: 'V1', mode: 'drain', label: 'A DRAIN', x: 240, y: 390, w: 46, h: 40 },
      { id: 'L2_V2_FILL', vesselId: 'V2', mode: 'fill', label: 'B DRIP', x: 915, y: 545, w: 46, h: 40 },
      { id: 'L2_V2_DRAIN', vesselId: 'V2', mode: 'drain', label: 'B DRAIN', x: 830, y: 400, w: 46, h: 40 }
    ],
    gates: [
      { x: 615, y: 330, w: 24, h: 120, requiresVessels: ['V1'], label: 'ALPHA GATE' }
    ],
    exitGate: { x: 1115, y: 215, w: 58, h: 90, requiresVessels: ['V1', 'V2'] },
    barriers: [
      { color: 'AMBER', x: 500, y: 330, w: 22, h: 120 },
      { color: 'RED', x: 1015, y: 185, w: 22, h: 120 },
      { color: 'CYAN', x: 430, y: 465, w: 22, h: 120 }
    ],
    drones: [
      { x: 700, y: 557, minX: 655, maxX: 795, speed: 95, r: 16 },
      { x: 925, y: 412, minX: 895, maxX: 1005, speed: 105, r: 16 }
    ],
    anodes: [
      { x: 365, y: 402, cycle: { cool: 2.5, warn: 1.4, hot: 1.7 }, offset: 0 },
      { x: 1015, y: 557, cycle: { cool: 2.5, warn: 1.4, hot: 1.7 }, offset: 1.8 }
    ]
  },
  {
    id: 3,
    name: 'Chamber III: Split-Lane Core',
    difficulty: 'HARD',
    diffClass: 'diff-hard',
    description:
      'Navigate the split-lane vacuum reactor. Balance all three clepsydra vessels under rapid barriers and overheating anodes.',
    timeLimit: 125,
    barrierCycle: 2.1,
    spawn: { x: 50, y: 350 },
    hazardFloorY: 655,
    platforms: [
      { x: 20, y: 405, w: 145, h: 22 },
      // Upper Anode Catwalk
      { x: 185, y: 330, w: 115, h: 18 },
      { x: 335, y: 260, w: 130, h: 18 },
      { x: 505, y: 260, w: 230, h: 18 },
      { x: 775, y: 285, w: 165, h: 18 },
      // Lower Siphon Trench
      { x: 155, y: 550, w: 165, h: 18 },
      { x: 360, y: 595, w: 195, h: 18 },
      { x: 595, y: 545, w: 185, h: 18 },
      { x: 815, y: 515, w: 170, h: 18 },
      { x: 860, y: 440, w: 100, h: 18 },
      // Mid Connector
      { x: 355, y: 480, w: 105, h: 18 },
      { x: 465, y: 405, w: 120, h: 18 },
      { x: 495, y: 332, w: 95, h: 18 },
      // Convergence Exit Deck
      { x: 975, y: 380, w: 215, h: 22 }
    ],
    vessels: [
      {
        id: 'V1',
        label: 'CATHODE',
        x: 220,
        y: 52,
        w: 54,
        h: 160,
        initial: 10,
        target: 40,
        tolerance: 8,
        fillRate: 24,
        drainRate: 24,
        leakRate: 1.1
      },
      {
        id: 'V2',
        label: 'ANODE',
        x: 575,
        y: 52,
        w: 54,
        h: 160,
        initial: 20,
        target: 75,
        tolerance: 8,
        fillRate: 24,
        drainRate: 24,
        leakRate: 1.1
      },
      {
        id: 'V3',
        label: 'CORE',
        x: 930,
        y: 52,
        w: 54,
        h: 160,
        initial: 15,
        target: 60,
        tolerance: 8,
        fillRate: 24,
        drainRate: 24,
        leakRate: 1.1
      }
    ],
    siphons: [
      { id: 'L3_V1_FILL', vesselId: 'V1', mode: 'fill', label: 'V1 DRIP', x: 355, y: 220, w: 46, h: 40 },
      { id: 'L3_V1_DRAIN', vesselId: 'V1', mode: 'drain', label: 'V1 DRAIN', x: 385, y: 555, w: 46, h: 40 },
      { id: 'L3_V2_FILL', vesselId: 'V2', mode: 'fill', label: 'V2 DRIP', x: 485, y: 555, w: 46, h: 40 },
      { id: 'L3_V2_DRAIN', vesselId: 'V2', mode: 'drain', label: 'V2 DRAIN', x: 795, y: 245, w: 46, h: 40 },
      { id: 'L3_V3_FILL', vesselId: 'V3', mode: 'fill', label: 'V3 DRIP', x: 830, y: 475, w: 46, h: 40 },
      { id: 'L3_V3_DRAIN', vesselId: 'V3', mode: 'drain', label: 'V3 DRAIN', x: 915, y: 475, w: 46, h: 40 }
    ],
    gates: [
      { x: 675, y: 150, w: 24, h: 110, requiresVessels: ['V1'], label: 'GATE A' },
      { x: 685, y: 435, w: 24, h: 110, requiresVessels: ['V2'], label: 'GATE B' }
    ],
    exitGate: { x: 1115, y: 290, w: 58, h: 90, requiresVessels: ['V1', 'V2', 'V3'] },
    barriers: [
      { color: 'AMBER', x: 540, y: 140, w: 22, h: 120 },
      { color: 'CYAN', x: 615, y: 425, w: 22, h: 120 },
      { color: 'RED', x: 1025, y: 260, w: 22, h: 120 }
    ],
    drones: [
      { x: 865, y: 257, minX: 855, maxX: 930, speed: 115, r: 15 },
      { x: 235, y: 522, minX: 170, maxX: 305, speed: 120, r: 15 },
      { x: 525, y: 377, minX: 475, maxX: 575, speed: 105, r: 15 }
    ],
    anodes: [
      { x: 255, y: 302, cycle: { cool: 1.9, warn: 1.2, hot: 1.7 }, offset: 0 },
      { x: 610, y: 232, cycle: { cool: 1.9, warn: 1.2, hot: 1.7 }, offset: 1.4 },
      { x: 745, y: 517, cycle: { cool: 1.9, warn: 1.2, hot: 1.7 }, offset: 2.6 }
    ]
  }
];

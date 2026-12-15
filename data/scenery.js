'use strict';

// ============================================================================
// SCENERY
// Where the cottage, trees and stepping stones sit. Coordinates are in the
// game's internal 640x360 pixels; y is the ground line for trees.
// `s` scales an object, `v` picks the tree style: 'oak', 'pine', 'birch',
// 'willow', 'poplar' or 'maple'.
// ============================================================================

const GAME_COTTAGE = { x: 32, y: 48, s: 0.88 };

// Lanterns mounted on top of the four corner posts of the farm fence
// (corner posts at x 157 and 465; fence runs at y 76 and 224, post tips
// at y-3). They light with the house (19:00-21:00) and go out when
// Grandma sleeps. x is the post's left edge, y the fence run's y.
const FARM_LAMPS = [
  { x: 157, y: 76 },
  { x: 465, y: 76 },
  { x: 157, y: 224 },
  { x: 465, y: 224 },
];

// Trees around the title-screen meadow.
const MENU_TREES = [
  { x: 8, y: 202, s: 1.4, v: 'oak' },
  { x: 178, y: 184, s: 0.7, v: 'pine' },
  { x: 494, y: 212, s: 0.62, v: 'pine' },
  { x: 550, y: 181, s: 0.82, v: 'maple' },
  { x: 602, y: 205, s: 1.3, v: 'oak' },
  { x: 632, y: 318, s: 1.45, v: 'pine' },
  { x: 25, y: 338, s: 1.2, v: 'pine' },
];

// Trees framing the working farm. New shapes: birch, willow, poplar, maple.
// The farm itself stays clear: every trunk sits outside the bed rectangle.
const GAME_TREES = [
  { x: 18, y: 74, s: 1.06, v: 'pine' },
  { x: 66, y: 68, s: 0.78, v: 'oak' },
  { x: 121, y: 75, s: 0.85, v: 'pine' },
  { x: 178, y: 56, s: 0.96, v: 'oak' },
  { x: 225, y: 61, s: 0.74, v: 'pine' },
  { x: 272, y: 53, s: 0.9, v: 'oak' },
  { x: 335, y: 57, s: 0.8, v: 'pine' },
  { x: 385, y: 52, s: 1.02, v: 'oak' },
  { x: 438, y: 61, s: 0.76, v: 'pine' },
  { x: 470, y: 52, s: 0.9, v: 'oak' },
  { x: 523, y: 66, s: 1.04, v: 'pine' },
  { x: 520, y: 118, s: 0.9, v: 'oak' },
  { x: 13, y: 145, s: 0.9, v: 'oak' },
  { x: 15, y: 279, s: 1.2, v: 'oak' },
  { x: 128, y: 283, s: 0.82, v: 'pine' },
  { x: 636, y: 252, s: 0.72, v: 'pine' },
  { x: 629, y: 187, s: 0.9, v: 'pine' },
  // Midground variety around the clearing.
  { x: 30, y: 98, s: 0.6, v: 'poplar' },
  { x: 150, y: 88, s: 0.86, v: 'birch' },
  { x: 310, y: 90, s: 0.78, v: 'poplar' },
  { x: 493, y: 88, s: 0.9, v: 'maple' },
  { x: 545, y: 150, s: 0.92, v: 'willow' },
  { x: 6, y: 178, s: 0.9, v: 'willow' },
  { x: 42, y: 210, s: 0.68, v: 'poplar' },
  { x: 70, y: 238, s: 0.82, v: 'birch' },
  { x: 480, y: 246, s: 0.72, v: 'maple' },
  // South meadow below the bottom fence, kept low so the field stays clear.
  { x: 60, y: 285, s: 0.85, v: 'willow' },
  { x: 165, y: 295, s: 0.75, v: 'pine' },
  { x: 255, y: 282, s: 0.7, v: 'birch' },
  { x: 345, y: 298, s: 0.9, v: 'maple' },
  { x: 440, y: 285, s: 0.75, v: 'poplar' },
  { x: 565, y: 292, s: 0.85, v: 'oak' },
  // Side gaps and a top-row fill.
  { x: 112, y: 185, s: 0.75, v: 'oak' },
  { x: 600, y: 120, s: 0.8, v: 'birch' },
  { x: 560, y: 265, s: 0.85, v: 'poplar' },
  { x: 300, y: 42, s: 0.7, v: 'oak' },
  // Packed borders: top row fill.
  { x: 42, y: 48, s: 0.72, v: 'birch' },
  { x: 95, y: 40, s: 0.62, v: 'poplar' },
  { x: 150, y: 52, s: 0.7, v: 'maple' },
  { x: 205, y: 38, s: 0.6, v: 'willow' },
  { x: 252, y: 50, s: 0.75, v: 'pine' },
  { x: 368, y: 44, s: 0.68, v: 'birch' },
  { x: 412, y: 54, s: 0.8, v: 'willow' },
  { x: 500, y: 46, s: 0.7, v: 'poplar' },
  { x: 555, y: 52, s: 0.75, v: 'oak' },
  { x: 612, y: 58, s: 0.85, v: 'maple' },
  // Packed borders: left strip.
  { x: 48, y: 125, s: 0.7, v: 'maple' },
  { x: 98, y: 140, s: 0.65, v: 'pine' },
  { x: 78, y: 228, s: 0.7, v: 'willow' },
  { x: 105, y: 255, s: 0.75, v: 'poplar' },
  { x: 45, y: 325, s: 0.85, v: 'oak' },
  { x: 118, y: 320, s: 0.7, v: 'maple' },
  // Packed borders: right strip.
  { x: 575, y: 70, s: 0.7, v: 'birch' },
  { x: 618, y: 155, s: 0.75, v: 'oak' },
  { x: 540, y: 205, s: 0.65, v: 'pine' },
  { x: 590, y: 250, s: 0.8, v: 'maple' },
  { x: 625, y: 315, s: 0.9, v: 'pine' },
  // Packed borders: south meadow second row and mid gaps.
  { x: 100, y: 295, s: 0.7, v: 'maple' },
  { x: 212, y: 288, s: 0.65, v: 'willow' },
  { x: 398, y: 290, s: 0.7, v: 'oak' },
  { x: 505, y: 300, s: 0.75, v: 'pine' },
  { x: 105, y: 338, s: 0.65, v: 'poplar' },
  { x: 210, y: 330, s: 0.7, v: 'oak' },
  { x: 300, y: 342, s: 0.62, v: 'pine' },
  { x: 392, y: 332, s: 0.72, v: 'willow' },
  { x: 488, y: 340, s: 0.68, v: 'birch' },
  { x: 612, y: 335, s: 0.75, v: 'maple' },
  // East meadow beyond the original right edge (drag the ground to look).
  { x: 665, y: 60, s: 0.85, v: 'oak' },
  { x: 720, y: 52, s: 0.7, v: 'pine' },
  { x: 780, y: 66, s: 0.95, v: 'maple' },
  { x: 845, y: 55, s: 0.75, v: 'birch' },
  { x: 905, y: 68, s: 1.0, v: 'oak' },
  { x: 935, y: 120, s: 0.8, v: 'pine' },
  { x: 680, y: 130, s: 0.7, v: 'poplar' },
  { x: 745, y: 145, s: 0.85, v: 'willow' },
  { x: 820, y: 135, s: 0.65, v: 'oak' },
  { x: 880, y: 150, s: 0.9, v: 'maple' },
  { x: 940, y: 200, s: 0.75, v: 'birch' },
  { x: 665, y: 215, s: 0.9, v: 'pine' },
  { x: 735, y: 235, s: 0.7, v: 'oak' },
  { x: 810, y: 225, s: 0.8, v: 'poplar' },
  { x: 875, y: 245, s: 0.65, v: 'willow' },
  { x: 930, y: 285, s: 0.85, v: 'oak' },
  { x: 690, y: 300, s: 0.75, v: 'maple' },
  { x: 770, y: 315, s: 0.9, v: 'pine' },
  { x: 850, y: 305, s: 0.7, v: 'birch' },
  { x: 920, y: 330, s: 0.8, v: 'poplar' },
  // South meadow below the original bottom edge.
  { x: 45, y: 395, s: 0.85, v: 'oak' },
  { x: 130, y: 425, s: 0.7, v: 'pine' },
  { x: 215, y: 400, s: 0.9, v: 'maple' },
  { x: 300, y: 435, s: 0.75, v: 'birch' },
  { x: 385, y: 405, s: 0.85, v: 'willow' },
  { x: 470, y: 440, s: 0.7, v: 'oak' },
  { x: 555, y: 410, s: 0.9, v: 'pine' },
  { x: 640, y: 435, s: 0.75, v: 'poplar' },
  { x: 725, y: 405, s: 0.85, v: 'oak' },
  { x: 810, y: 440, s: 0.7, v: 'maple' },
  { x: 895, y: 415, s: 0.9, v: 'birch' },
  { x: 150, y: 465, s: 0.8, v: 'poplar' },
  { x: 420, y: 465, s: 0.75, v: 'pine' },
  { x: 760, y: 465, s: 0.8, v: 'willow' },
];

// The walk from the cottage porch to the garden. Stones are scattered around
// this spine with a fixed random seed so the path is stable between reloads.
const PATH_SPINE = [
  [78, 123], [82, 131], [78, 140], [74, 149], [80, 158],
  [93, 164], [107, 168], [120, 172], [132, 178], [143, 187],
  [150, 195], [157, 204],
];
const PATH_EXTRAS = [[-9, 7], [14, -4], [-7, 17]];

// ============================================================
// main.ts — Punto de entrada
//
// Deliberadamente mínimo. Separa:
//   - prototype.ts  → lógica de dominio (patrón Prototype)
//   - ui.ts         → lógica de presentación (DOM)
//   - main.ts       → inicialización
// ============================================================

import './style.css';
import { setupUI } from './ui';

document.addEventListener('DOMContentLoaded', () => {
  setupUI();
});

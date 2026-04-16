import { Camiseta, type TipoCamiseta } from './prototype';

// ============================================================
// ui.ts — Capa de presentación
//
// Toda la interacción con el DOM vive aquí.
// La lógica del patrón Prototype está en prototype.ts;
// este archivo solo la invoca y visualiza los resultados.
// ============================================================

// Estado del módulo — fuente única de verdad para la UI
let prototipo: Camiseta | null = null;
const jugadores: Camiseta[] = [];

// ------------------------------------------------------------
// Mapas de estilo — clases CSS definidas en style.css
// (no interpolaciones parciales de Tailwind)
// ------------------------------------------------------------

// Clase de glow/borde neon por tipo (ver style.css card-*)
const CARD_CLASS: Record<TipoCamiseta, string> = {
  'original':         'card-original',
  'clon-superficial': 'card-shallow',
  'clon-profundo':    'card-deep',
  'new':              'card-new',
};

// Clase de badge neon por tipo (ver style.css badge-*)
const BADGE: Record<TipoCamiseta, string> = {
  'original':         'badge-original',
  'clon-superficial': 'badge-shallow',
  'clon-profundo':    'badge-deep',
  'new':              'badge-new',
};

const LABEL: Record<TipoCamiseta, string> = {
  'original':         'ORIGINAL',
  'clon-superficial': 'SHALLOW_CLONE',
  'clon-profundo':    'DEEP_CLONE',
  'new':              'new Camiseta()',
};

// ------------------------------------------------------------
// Renderizado de tarjetas
// ------------------------------------------------------------

function renderJerseyCard(c: Camiseta, isBase = false): string {
  const comparteRef = prototipo !== null && !isBase && c.comparteDetallesCon(prototipo);
  const refLabel  = comparteRef
    ? '<span style="color:#ff2d78;text-shadow:0 0 6px #ff2d7860">⚠ SHARED_REF</span>'
    : '<span style="color:#39ff14;text-shadow:0 0 6px #39ff1460">✓ INDEPENDENT</span>';

  return `
    <div class="jersey-card ${CARD_CLASS[c.tipo]} p-4 relative"
         data-id="${c.id}">

      <!-- Badge de tipo -->
      <span class="badge absolute top-2 right-2 text-[9px] font-bold px-2 py-0.5 rounded-sm ${BADGE[c.tipo]}"
            style="letter-spacing:0.05em">
        ${LABEL[c.tipo]}
      </span>

      <!-- Silueta de camiseta (CSS clip-path en style.css) -->
      <div class="jersey-shape mx-auto mb-3" style="background-color:${c.color}">
        <span class="jersey-number">${c.numeroJugador}</span>
      </div>

      <!-- Info jugador -->
      <div class="text-center mb-3">
        <p class="font-bold text-sm" style="color:#d0d0ff">${c.nombreJugador}</p>
        <p class="text-[10px]" style="color:#3a3a68">${c.equipo}</p>
      </div>

      <!-- Objeto detalles — aquí se muestra si la referencia es compartida -->
      <div class="text-[11px] space-y-1 pt-2 mt-2"
           style="border-top:1px solid #1e1e40;font-family:'Courier New',monospace">
        <div class="flex justify-between gap-2">
          <span style="color:#404070">&gt; marca:</span>
          <span style="color:#ffe600;text-shadow:0 0 6px #ffe60060;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"
                data-field="marca">${c.detalles.marca}</span>
        </div>
        <div class="flex justify-between gap-2">
          <span style="color:#404070">&gt; material:</span>
          <span style="color:#6060a0">${c.detalles.material}</span>
        </div>
        ${!isBase ? `
        <div class="flex justify-between gap-2">
          <span style="color:#404070">&gt; ref:</span>
          <span style="font-size:10px">${refLabel}</span>
        </div>` : ''}
      </div>

      ${c.tipo === 'clon-superficial' ? `
      <div class="mt-2 text-[9px] font-mono px-2 py-1"
           style="color:#ff2d78;border:1px solid #ff2d7840;background:rgba(255,45,120,0.06);border-radius:2px">
        ⚠ clon.detalles === proto.detalles
      </div>` : ''}
    </div>
  `;
}

function renderBasePrototype(): void {
  const p = prototipo;
  if (!p) return;
  const container = document.getElementById('base-jersey-container')!;
  container.innerHTML = renderJerseyCard(p, true);
}

function renderJugadores(): void {
  const grid       = document.getElementById('jerseys-grid')!;
  const emptyState = document.getElementById('empty-state')!;

  if (jugadores.length === 0) {
    grid.innerHTML = '';
    emptyState.style.display = 'block';
    return;
  }

  emptyState.style.display = 'none';
  grid.innerHTML = jugadores.map(c => renderJerseyCard(c)).join('');
}

// Actualiza un campo específico sin re-renderizar toda la tarjeta
// (permite que la animación flash sea visible al mutar la referencia)
function updateCardField(id: string, field: string, value: string): void {
  const fieldEl = document.querySelector(`[data-id="${id}"] [data-field="${field}"]`);
  if (fieldEl) fieldEl.textContent = value;
}

// Aplica animación de destello naranja — señal visual de mutación
function addFlashClass(id: string): void {
  const card = document.querySelector(`[data-id="${id}"]`);
  if (!card) return;
  card.classList.remove('mutated');
  void (card as HTMLElement).offsetWidth; // fuerza reflow para reiniciar animación
  card.classList.add('mutated');
  setTimeout(() => card.classList.remove('mutated'), 700);
}

// Agrega entrada al log de rendimiento
function logPerf(metodo: string, ms: number, tipo: TipoCamiseta): void {
  const log = document.getElementById('perf-log')!;
  const entry = document.createElement('div');
  const colorMap: Record<TipoCamiseta, string> = {
    'original':         'color:#00e5ff',
    'clon-superficial': 'color:#ff2d78',
    'clon-profundo':    'color:#39ff14',
    'new':              'color:#ffe600',
  };
  entry.style.cssText = colorMap[tipo];
  entry.textContent = `${metodo}: ${ms < 1 ? '<1' : Math.round(ms)}ms — ${new Date().toLocaleTimeString()}`;
  log.prepend(entry);
}

function getInputs(): { nombre: string; numero: number } {
  const nombre = (document.getElementById('input-nombre') as HTMLInputElement).value.trim() || 'Jugador';
  const numero = parseInt((document.getElementById('input-numero') as HTMLInputElement).value) || 10;
  return { nombre, numero };
}

// ------------------------------------------------------------
// Manejadores de eventos
// ------------------------------------------------------------

async function handleNew(): Promise<void> {
  const p = prototipo;
  if (!p) return;

  const { nombre, numero } = getInputs();
  const btn = document.getElementById('btn-new') as HTMLButtonElement;
  btn.disabled = true;
  btn.textContent = '⏳ Cargando modelo 3D...';

  const grid = document.getElementById('jerseys-grid')!;
  document.getElementById('empty-state')!.style.display = 'none';

  // Mostrar spinner mientras simula la inicialización costosa
  const spinnerId = 'spinner-' + Date.now();
  grid.insertAdjacentHTML('afterbegin', `
    <div id="${spinnerId}" class="card-new p-4 flex flex-col items-center justify-center gap-3 rounded"
         style="min-height:210px;font-family:'Courier New',monospace">
      <div class="spinner"></div>
      <p style="color:#ffe600;font-size:11px;text-shadow:0 0 8px #ffe60060">Cargando modelo 3D...</p>
      <p style="color:#404070;font-size:10px;text-align:center">
        new Camiseta() — costoso<br>
        clones son instantáneos
      </p>
    </div>
  `);

  const t0 = performance.now();
  await new Promise<void>(resolve => setTimeout(resolve, 1500)); // simula trabajo pesado
  const t1 = performance.now();

  document.getElementById(spinnerId)?.remove();

  // ← AQUÍ se llama al constructor (caro) — aparece en DevTools console
  const camiseta = new Camiseta(
    p.equipo,
    p.color,
    nombre,
    numero,
    { marca: p.detalles.marca, material: p.detalles.material }
  );
  camiseta.tipo = 'new';
  jugadores.push(camiseta);
  renderJugadores();
  logPerf('new Camiseta()', t1 - t0, 'new');

  btn.disabled = false;
  btn.innerHTML = '[EXEC] new Camiseta()<span class="block text-[10px] opacity-60 font-normal mt-0.5">Llama al constructor — latencia simulada 1.5s</span>';
}

function handleShallowClone(): void {
  const p = prototipo;
  if (!p) return;
  const { nombre, numero } = getInputs();

  const t0 = performance.now();
  // ← AQUÍ OCURRE LA MAGIA — copia superficial (Object.assign)
  // El constructor NO se ejecuta. El clon comparte detalles con p.
  const clon = p.clonarSuperficial();
  const t1 = performance.now();

  clon.nombreJugador = nombre;
  clon.numeroJugador = numero;
  jugadores.push(clon);
  renderJugadores();
  logPerf('clonarSuperficial()', t1 - t0, 'clon-superficial');

  // Verificación en DevTools — abrir consola para ver
  console.group('⚡ Clon Superficial creado');
  console.log('¿Comparte detalles con prototipo?', clon.comparteDetallesCon(p));  // → true
  console.log('clon.detalles === prototipo.detalles →', clon.detalles === p.detalles); // → true
  console.groupEnd();
}

function handleDeepClone(): void {
  const p = prototipo;
  if (!p) return;
  const { nombre, numero } = getInputs();

  const t0 = performance.now();
  // ← AQUÍ OCURRE LA MAGIA — copia profunda (structuredClone)
  // El constructor NO se ejecuta. El clon tiene su propio objeto detalles.
  const clon = p.clonarProfundo();
  const t1 = performance.now();

  clon.nombreJugador = nombre;
  clon.numeroJugador = numero;
  jugadores.push(clon);
  renderJugadores();
  logPerf('clonarProfundo()', t1 - t0, 'clon-profundo');

  // Verificación en DevTools
  console.group('🛡️ Clon Profundo creado');
  console.log('¿Comparte detalles con prototipo?', clon.comparteDetallesCon(p));  // → false
  console.log('clon.detalles === prototipo.detalles →', clon.detalles === p.detalles); // → false
  console.groupEnd();
}

function handleCambiarMarca(): void {
  const p = prototipo;
  if (!p) return;

  const nuevaMarca = (document.getElementById('input-marca') as HTMLInputElement).value.trim();
  if (!nuevaMarca) return;

  let afectados = 0;

  jugadores.forEach(c => {
    if (c.tipo === 'clon-superficial') {
      // ← LA DEMOSTRACIÓN DEL BUG
      // Mutamos c.detalles.marca. Como c.detalles === p.detalles
      // (misma referencia), p.detalles.marca también cambia.
      c.detalles.marca = nuevaMarca;
      updateCardField(c.id, 'marca', nuevaMarca);
      addFlashClass(c.id);
      afectados++;
    }
    // Clones profundos y new: NO se ven afectados
    // Sus objetos detalles son completamente independientes
  });

  if (afectados > 0) {
    // p.detalles.marca fue mutado por los clones superficiales (misma referencia).
    // Actualizar el campo directamente en el elemento existente — igual que para los clones.
    // NO reemplazar el elemento con renderBasePrototype() para que el flash funcione.
    updateCardField(p.id, 'marca', nuevaMarca);
    addFlashClass(p.id);
    console.warn(
      `⚠️ Mutación en cascada: se modificaron ${afectados} clon(es) superficial(es) ` +
      `Y el prototipo base — todos comparten la misma referencia detalles.`
    );
  }
}

function handleLimpiar(): void {
  jugadores.length = 0;
  renderJugadores();
}

// ------------------------------------------------------------
// Punto de entrada público — llamado desde main.ts
// ------------------------------------------------------------

export function setupUI(): void {
  // Instanciar el prototipo base UNA SOLA VEZ
  // (en producción real, este objeto pesado vive en memoria
  // y todos los nuevos jugadores se crean clonándolo)
  prototipo = new Camiseta(
    'FC Barcelona',
    '#a00000',
    'Prototipo Base',
    0,
    { marca: 'Nike', material: 'Dri-FIT' }
  );
  prototipo.tipo = 'original';
  renderBasePrototype();

  // Cablear eventos
  document.getElementById('btn-new')!
    .addEventListener('click', () => { void handleNew(); });
  document.getElementById('btn-shallow')!
    .addEventListener('click', handleShallowClone);
  document.getElementById('btn-deep')!
    .addEventListener('click', handleDeepClone);
  document.getElementById('btn-cambiar-marca')!
    .addEventListener('click', handleCambiarMarca);
  document.getElementById('btn-limpiar')!
    .addEventListener('click', handleLimpiar);
}

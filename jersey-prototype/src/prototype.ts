// ============================================================
// PATRÓN PROTOTYPE — Interfaz Clonable
//
// Define el contrato: cualquier clase que implemente Clonable<T>
// puede crear copias de sí misma sin que el cliente conozca
// la clase concreta. El tipo genérico garantiza que el clon
// es del mismo tipo que el original.
// ============================================================

export interface Clonable<T> {
  clonar(): T;
}

// Discriminador de tipo — permite lógica condicional en la UI
export type TipoCamiseta = 'original' | 'clon-superficial' | 'clon-profundo' | 'new';

// Objeto anidado — la razón por la que shallow vs deep clone importa
export interface DetallesCamiseta {
  marca: string;
  material: string;
}

// ============================================================
// Clase Camiseta — implementa el Patrón Prototype
//
// Representa una camiseta deportiva con propiedades simples
// (primitivos) y una propiedad compleja (objeto anidado).
// La diferencia entre clon superficial y profundo se vuelve
// observable gracias al campo `detalles`.
// ============================================================

export class Camiseta implements Clonable<Camiseta> {
  // Propiedades simples — primitivos, seguros en copia superficial
  equipo: string;
  color: string;
  nombreJugador: string;
  numeroJugador: number;

  // Propiedad compleja — PELIGROSA en copia superficial
  // En un clon superficial, este campo no se copia:
  // se copia la REFERENCIA, ambas instancias apuntan al mismo objeto.
  detalles: DetallesCamiseta;

  // Metadatos de instancia
  creacionMs: number;
  tipo: TipoCamiseta;
  id: string;

  // -------------------------------------------------------
  // Constructor: simula inicialización costosa
  // (carga de modelo 3D, texturas, etc.)
  // El retraso visual se implementa en ui.ts con setTimeout
  // para mantener el dominio de negocio síncrono.
  // -------------------------------------------------------
  constructor(
    equipo: string,
    color: string,
    nombreJugador: string,
    numeroJugador: number,
    detalles: DetallesCamiseta
  ) {
    // Este log aparece en DevTools — con `new` aparece;
    // con clonarSuperficial/clonarProfundo, NO aparece.
    console.log('🐌 [Constructor] Cargando modelo 3D... new Camiseta() llamado');

    this.equipo = equipo;
    this.color = color;
    this.nombreJugador = nombreJugador;
    this.numeroJugador = numeroJugador;
    this.detalles = detalles;
    this.creacionMs = Date.now();
    this.tipo = 'new';
    this.id = Math.random().toString(36).slice(2, 8);
  }

  // -------------------------------------------------------
  // COPIA SUPERFICIAL — Object.assign
  //
  // Object.assign copia las propiedades enumerables al nivel raíz.
  //   • Primitivos (string, number): se copia el VALOR ✓
  //   • Objetos (detalles): se copia la REFERENCIA ✗
  //
  // Consecuencia:
  //   clon.detalles === this.detalles  →  true (mismo objeto)
  //   clon.detalles.marca = 'Puma'    →  también cambia this.detalles.marca
  //
  // Object.create preserva la cadena de prototipos para que
  // los métodos (clonar, comparteDetallesCon) sigan disponibles.
  // -------------------------------------------------------
  clonarSuperficial(): Camiseta {
    const clon = Object.assign(
      // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
      Object.create(Object.getPrototypeOf(this)) as Camiseta,
      this
    );
    // ← MISMA referencia: clon.detalles === this.detalles
    clon.creacionMs = Date.now();
    clon.tipo = 'clon-superficial';
    clon.id = Math.random().toString(36).slice(2, 8);
    return clon;
  }

  // -------------------------------------------------------
  // COPIA PROFUNDA — structuredClone
  //
  // structuredClone implementa el algoritmo de clonación
  // estructurada del navegador. Recorre recursivamente el
  // grafo de objetos y crea nuevas instancias para cada nivel.
  //   • Primitivos: copiados por valor ✓
  //   • Objetos anidados: nuevas instancias independientes ✓
  //
  // Consecuencia:
  //   clon.detalles === this.detalles  →  false (objetos distintos)
  //   clon.detalles.marca = 'Puma'    →  this.detalles.marca sin cambios
  //
  // NOTA: structuredClone es "data-aware, no class-aware".
  // Produce un objeto plano (pierde métodos). setPrototypeOf
  // restaura la cadena de prototipos.
  // -------------------------------------------------------
  clonarProfundo(): Camiseta {
    const clon = structuredClone(this) as Camiseta;
    // Restaurar prototipo — structuredClone produce objeto plano
    Object.setPrototypeOf(clon, Camiseta.prototype);
    // ← DISTINTA referencia: clon.detalles !== this.detalles
    clon.creacionMs = Date.now();
    clon.tipo = 'clon-profundo';
    clon.id = Math.random().toString(36).slice(2, 8);
    return clon;
  }

  // Cumple el contrato de Clonable<Camiseta>
  // Delega a clonarProfundo (la opción segura por defecto)
  clonar(): Camiseta {
    return this.clonarProfundo();
  }

  // Utilidad educativa: verifica en runtime si dos instancias
  // comparten la misma referencia al objeto detalles
  comparteDetallesCon(otra: Camiseta): boolean {
    return this.detalles === otra.detalles;
  }
}

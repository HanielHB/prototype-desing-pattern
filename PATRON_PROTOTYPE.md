# Patrón de Diseño: PROTOTYPE
### Guía de Estudio Profunda — con ejemplos del código `jersey-prototype`

---

## 1. ¿Qué problema resuelve?

Imagina que tienes un objeto que tarda mucho en construirse.  
Quizás necesita leer una base de datos, descargar recursos, inicializar estructuras complejas, cargar un modelo 3D.

```typescript
// Esto es CARO — puede tardar segundos
const camiseta = new Camiseta('FC Barcelona', '#a00000', 'Messi', 10, {
  marca: 'Nike',
  material: 'Dri-FIT'
});
// Constructor ejecuta: "🐌 Cargando modelo 3D..."
```

Ahora necesitas crear 100 camisetas más, todas del mismo equipo y diseño base.  
¿Vas a llamar `new Camiseta(...)` 100 veces, pagando ese costo 100 veces?

**El patrón Prototype dice:** crea el objeto caro **una sola vez**, y para los demás, **clónalos**.

```
Sin Prototype:  new() → new() → new() → new() → new()   ← 5 llamadas caras
Con Prototype:  new() → clonar() → clonar() → clonar()  ← 1 cara + 3 gratis
```

---

## 2. Definición Formal

> **Prototype** es un patrón de diseño **Creacional** que permite copiar objetos existentes sin hacer que el código dependa de sus clases concretas.

- **Creacional** = su propósito es la *creación de objetos*
- Los otros patrones creacionales son: Factory Method, Abstract Factory, Builder, Singleton
- Prototype es el único que crea objetos **clonando**, no construyendo

---

## 3. Estructura del Patrón

```
┌─────────────────────┐
│   <<interface>>     │
│     Clonable<T>     │
│─────────────────────│
│ + clonar(): T       │
└────────┬────────────┘
         │ implementa
         ▼
┌─────────────────────┐
│     Camiseta        │        ← Clase Prototipo Concreta
│─────────────────────│
│ + equipo: string    │
│ + color: string     │
│ + nombreJugador     │
│ + numeroJugador     │
│ + detalles: {...}   │        ← PROPIEDAD COMPLEJA (objeto anidado)
│─────────────────────│
│ + clonarSuperficial()│       ← Prototype: copia con Object.assign
│ + clonarProfundo()  │        ← Prototype: copia con structuredClone
│ + clonar()          │        ← Cumple el contrato Clonable<T>
└─────────────────────┘

         │ usa
         ▼
┌─────────────────────┐
│      Cliente        │        ← ui.ts en nuestro proyecto
│  (no usa `new`)     │
│─────────────────────│
│ prototipo.clonar()  │        ← Crea nuevos objetos sin conocer la clase
└─────────────────────┘
```

### Participantes del patrón:

| Participante | En nuestro código | Rol |
|---|---|---|
| **Prototype** (interfaz) | `Clonable<T>` en `prototype.ts` | Define el contrato de clonación |
| **ConcretePrototype** | `Camiseta` en `prototype.ts` | Implementa la clonación real |
| **Client** | `ui.ts` — handlers de botones | Usa el prototipo para crear objetos |

---

## 4. El Código — Explicado Línea por Línea

### 4.1 La Interfaz `Clonable<T>`

```typescript
// src/prototype.ts

export interface Clonable<T> {
  clonar(): T;
}
```

**¿Por qué genérica (`<T>`)?**

Si la interfaz fuera `clonar(): any`, perderías el tipo del retorno.  
Con `<T>`, TypeScript sabe que `camiseta.clonar()` devuelve `Camiseta`, no `any`.

```typescript
const clon: Camiseta = prototipo.clonar(); // ← TypeScript lo verifica
```

**¿Por qué una interfaz y no una clase abstracta?**

La interfaz define el *contrato* sin imponer implementación.  
Mañana puedes tener `Pantalon implements Clonable<Pantalon>`, `Botines implements Clonable<Botines>`, etc.
El cliente solo necesita saber que el objeto tiene `clonar()`.

---

### 4.2 La Propiedad Compleja — El Corazón del Patrón

```typescript
export interface DetallesCamiseta {
  marca: string;
  material: string;
}

export class Camiseta implements Clonable<Camiseta> {
  // Primitivos — número, string, boolean
  equipo: string;         // ← En memoria: VALOR directo
  color: string;          // ← En memoria: VALOR directo
  nombreJugador: string;  // ← En memoria: VALOR directo
  numeroJugador: number;  // ← En memoria: VALOR directo

  // Objeto — la trampa de la copia superficial
  detalles: DetallesCamiseta; // ← En memoria: REFERENCIA (puntero)
}
```

**Esto es fundamental para entender el patrón.** En JavaScript/TypeScript:

```
MEMORIA RAM:
                    ┌──────────────────────┐
prototipo ─────────▶│ equipo: "FC Barcelona"│
                    │ color: "#a00000"      │
                    │ detalles ─────────────┼──────▶ { marca: "Nike", material: "Dri-FIT" }
                    └──────────────────────┘                    ▲
                                                                │
clon_shallow ──────▶┌──────────────────────┐                   │
                    │ equipo: "FC Barcelona"│ (copia del valor) │
                    │ color: "#a00000"      │ (copia del valor) │
                    │ detalles ─────────────┼───────────────────┘
                    └──────────────────────┘  ← MISMO puntero!

clon_deep ─────────▶┌──────────────────────┐
                    │ equipo: "FC Barcelona"│ (copia del valor)
                    │ color: "#a00000"      │ (copia del valor)
                    │ detalles ─────────────┼──────▶ { marca: "Nike", material: "Dri-FIT" }
                    └──────────────────────┘          ← NUEVO objeto en memoria
```

---

### 4.3 El Constructor — Simulando Costo Real

```typescript
constructor(
  equipo: string,
  color: string,
  nombreJugador: string,
  numeroJugador: number,
  detalles: DetallesCamiseta
) {
  // En una app real aquí ocurriría:
  // - Consulta a base de datos
  // - Descarga de texturas/assets
  // - Inicialización de física 3D
  // - Validaciones pesadas
  console.log('🐌 [Constructor] Cargando modelo 3D... new Camiseta() llamado');

  this.equipo = equipo;
  this.color = color;
  this.nombreJugador = nombreJugador;
  this.numeroJugador = numeroJugador;
  this.detalles = detalles;   // ← Guarda la REFERENCIA al objeto
  this.creacionMs = Date.now();
  this.tipo = 'new';
  this.id = Math.random().toString(36).slice(2, 8);
}
```

**Punto clave:** cuando usas `clonarSuperficial()` o `clonarProfundo()`, el constructor **NUNCA SE EJECUTA**. Por eso no aparece el log `"🐌 Cargando modelo 3D..."` en la consola del navegador al clonar.

---

### 4.4 Copia Superficial — `Object.assign`

```typescript
clonarSuperficial(): Camiseta {
  const clon = Object.assign(
    Object.create(Object.getPrototypeOf(this)) as Camiseta,
    this
  );
  clon.creacionMs = Date.now();
  clon.tipo = 'clon-superficial';
  clon.id = Math.random().toString(36).slice(2, 8);
  return clon;
}
```

**¿Qué hace `Object.assign`?**

Copia todas las propiedades enumerables del objeto **al nivel raíz**.

```
Object.assign(destino, this):
  ✔ copia this.equipo     → "FC Barcelona"   (string = valor primitivo)
  ✔ copia this.color      → "#a00000"         (string = valor primitivo)
  ✔ copia this.detalles   → [REFERENCIA]      (objeto = copia el puntero, NO el objeto)
```

**¿Por qué `Object.create(Object.getPrototypeOf(this))`?**

Si hicieras `Object.assign({}, this)` crearías un objeto plano que NO es instancia de `Camiseta`.
El clon perdería sus métodos (`clonar()`, `comparteDetallesCon()`, etc.).

```typescript
const mal = Object.assign({}, camisetaOriginal);
mal.clonar(); // ❌ TypeError: mal.clonar is not a function

const bien = Object.assign(Object.create(Object.getPrototypeOf(camisetaOriginal)), camisetaOriginal);
bien.clonar(); // ✅ Funciona — preserva la cadena de prototipos
```

**La trampa — efecto colateral invisible:**

```typescript
const clon = prototipo.clonarSuperficial();

// Comparten el MISMO objeto detalles en memoria
console.log(clon.detalles === prototipo.detalles); // → true ⚠

// Esto modifica AMBOS a la vez
clon.detalles.marca = 'Puma';

console.log(prototipo.detalles.marca); // → "Puma" ← ¡El original cambió!
```

Este es el **"bug"** que el demo muestra visualmente: al cambiar la marca de un clon superficial, la tarjeta del prototipo base en el Panel 1 también actualiza su valor.

---

### 4.5 Copia Profunda — `structuredClone`

```typescript
clonarProfundo(): Camiseta {
  const clon = structuredClone(this) as Camiseta;
  Object.setPrototypeOf(clon, Camiseta.prototype);
  clon.creacionMs = Date.now();
  clon.tipo = 'clon-profundo';
  clon.id = Math.random().toString(36).slice(2, 8);
  return clon;
}
```

**¿Qué hace `structuredClone`?**

Es el algoritmo oficial del navegador para clonación estructurada.
Recorre recursivamente cada propiedad del objeto y crea nuevas instancias para objetos anidados.

```
structuredClone(this):
  ✔ copia this.equipo   → "FC Barcelona"             (nuevo string)
  ✔ copia this.color    → "#a00000"                   (nuevo string)
  ✔ copia this.detalles → { marca: "Nike", ... }      (NUEVO objeto en memoria)
```

**¿Por qué `Object.setPrototypeOf`?**

`structuredClone` es "data-aware, no class-aware".
Sabe clonar datos (strings, numbers, arrays, objetos planos) pero no sabe nada de clases TypeScript.
El resultado es un objeto plano sin métodos:

```typescript
const clon = structuredClone(camisetaOriginal);
clon.clonar(); // ❌ TypeError — structuredClone perdió la cadena de prototipos

// Solución: restaurar manualmente
Object.setPrototypeOf(clon, Camiseta.prototype);
clon.clonar(); // ✅ Funciona
```

**La copia profunda es independiente:**

```typescript
const clon = prototipo.clonarProfundo();

console.log(clon.detalles === prototipo.detalles); // → false ✅

clon.detalles.marca = 'Adidas';
console.log(prototipo.detalles.marca); // → "Nike" ← El original NO cambió
```

---

### 4.6 El Método `clonar()` — El Contrato

```typescript
clonar(): Camiseta {
  return this.clonarProfundo(); // Opción segura por defecto
}
```

Este método existe para cumplir el contrato `Clonable<Camiseta>`.
El cliente puede escribir código genérico sin importarle si es copia profunda o superficial:

```typescript
function duplicarJugador(original: Clonable<Camiseta>, nombre: string): Camiseta {
  const clon = original.clonar(); // ← No sabe nada de `new Camiseta()`
  clon.nombreJugador = nombre;
  return clon;
}
```

---

### 4.7 El Método `comparteDetallesCon` — Prueba Runtime

```typescript
comparteDetallesCon(otra: Camiseta): boolean {
  return this.detalles === otra.detalles;
}
```

`===` en objetos JavaScript no compara contenido, compara **identidad de referencia**.
Dos objetos son `===` solo si son **exactamente el mismo objeto en memoria**.

```typescript
const a = { marca: 'Nike' };
const b = { marca: 'Nike' };
const c = a;

console.log(a === b); // → false  (mismo contenido, distintos objetos)
console.log(a === c); // → true   (mismo objeto, misma dirección en memoria)
```

Abre el navegador en la demo, crea un clon superficial, y escribe en la consola:
```javascript
// Accede al estado del módulo desde DevTools:
// (el demo imprime esto automáticamente al clonar)
// "¿Comparte detalles con prototipo? true"  ← clon superficial
// "¿Comparte detalles con prototipo? false" ← clon profundo
```

---

## 5. Cómo el Demo Visualiza Todo Esto

### Flujo al presionar "new Camiseta()":
```
Click "new Camiseta()"
  → spinner aparece (simula 1.5s de carga)
  → new Camiseta(...) llamado → constructor ejecuta → log en consola
  → tarjeta aparece con badge amarillo "new Camiseta()"
  → perf log muestra: "new Camiseta(): 1507ms"
```

### Flujo al presionar "clonarSuperficial()":
```
Click "Clonar Superficialmente"
  → t0 = performance.now()
  → prototipo.clonarSuperficial()  ← constructor NO ejecuta, sin log
  → t1 = performance.now()
  → tarjeta aparece CON badge rojo "SHALLOW_CLONE"
  → perf log muestra: "clonarSuperficial(): <1ms"
  → consola DevTools: clon.detalles === prototipo.detalles → true
```

### Flujo al presionar "Aplicar Cambio" (la demostración central):
```
Input "marca" tiene valor "Puma"
  → handleCambiarMarca() ejecuta
  → para cada jugador donde tipo === 'clon-superficial':
      clon.detalles.marca = "Puma"
      ↑ como clon.detalles === prototipo.detalles (mismo objeto)
      ↑ prototipo.detalles.marca TAMBIÉN es ahora "Puma"
  → updateCardField(clon.id, 'marca', 'Puma')   → clon actualiza visualmente
  → updateCardField(proto.id, 'marca', 'Puma')  → prototipo actualiza visualmente
  → addFlashClass() en ambos → destello naranja/rosa
  → clones profundos e instancias new: SIN CAMBIO (referencias independientes)
```

---

## 6. Comparación de los Tres Métodos

| Aspecto | `new Camiseta()` | `clonarSuperficial()` | `clonarProfundo()` |
|---|---|---|---|
| ¿Ejecuta constructor? | ✅ Sí | ❌ No | ❌ No |
| Velocidad | Lenta (recursos) | Instantánea | Instantánea |
| Primitivos (`string`, `number`) | Valores nuevos | Valores nuevos | Valores nuevos |
| Objetos anidados (`detalles`) | Objeto nuevo | **Misma referencia** | Objeto nuevo |
| Independiente del original | ✅ Sí | ⚠ Parcialmente | ✅ Sí |
| Seguro de mutar | ✅ Sí | ⚠ Peligroso | ✅ Sí |
| Método JS | `new` | `Object.assign` | `structuredClone` |

---

## 7. Diferencia entre Shallow y Deep — Visualmente

```
ESTADO INICIAL:
                    ┌─────────────────────┐
prototipo ─────────▶│ marca:    "Nike"     │◀─────┐
                    │ material: "Dri-FIT"  │      │
                    └─────────────────────┘      │ misma ref
                                                  │
clon_shallow ──────▶ { ...props } ────────────────┘
                     detalles apunta al MISMO objeto

clon_deep ─────────▶ { ...props }
                     detalles ──────▶ { marca: "Nike", material: "Dri-FIT" }
                                       ← COPIA INDEPENDIENTE

DESPUÉS DE: clon_shallow.detalles.marca = "Puma"
                    ┌─────────────────────┐
prototipo ─────────▶│ marca:    "PUMA"    │◀─────┐  ← ¡Cambió sin tocarlo!
                    │ material: "Dri-FIT"  │      │
                    └─────────────────────┘      │
                                                  │
clon_shallow ──────▶ { ...props } ────────────────┘
                     marca también es "PUMA"

clon_deep ─────────▶ detalles ──────▶ { marca: "Nike" }  ← Intacto
```

---

## 8. ¿Cuándo Usar el Patrón Prototype en la Vida Real?

### ✅ Úsalo cuando:

**1. Crear objetos es costoso y los nuevos son similares al original:**
```typescript
// Juego: personajes base cargados al inicio
const soldadoBase = new Soldado(); // carga animaciones, texturas, IA (caro)
const soldado1 = soldadoBase.clonar(); // instantáneo
const soldado2 = soldadoBase.clonar(); // instantáneo
```

**2. El código no debe depender de las clases concretas:**
```typescript
// No importa si es Camiseta, Pantalon, Botines — todos son Clonable
function crearVariante<T>(proto: Clonable<T>): T {
  return proto.clonar();
}
```

**3. Configuraciones con variantes menores:**
```typescript
// Config base compleja → clones con pequeñas modificaciones
const configBase = loadHeavyConfig();
const configProd = configBase.clonar();
configProd.debug = false;

const configDev = configBase.clonar();
configDev.debug = true;
```

**4. Historial de estados / Undo-Redo:**
```typescript
// Guardar estado del documento antes de cada edición
historial.push(documento.clonarProfundo());
// Ctrl+Z → restaurar último estado del historial
```

### ❌ No lo uses cuando:
- Los objetos son simples (sin costo de construcción)
- Los objetos no tienen propiedades complejas anidadas
- La clase ya tiene un constructor rápido
- Necesitas siempre un objeto en estado inicial limpio

---

## 9. Prototype en el Mundo Real

### En el navegador — `Object.create`:
```javascript
// La base del prototype chain de JavaScript usa este patrón
const animal = { respirar() { return 'inhala'; } };
const perro = Object.create(animal); // perro hereda de animal via prototype
```

### En juegos — Unity/Unreal:
Los "Prefabs" de Unity son el patrón Prototype: creas un objeto complejo una vez y generas instancias clonando ese prefab.

### En documentos — Microsoft Word:
Las "plantillas" son prototipos. Abres una plantilla (clon) y editas sin modificar el original.

### En bases de datos — Object Pooling:
Las conexiones a BD se "clonan" de un pool en lugar de crear nuevas conexiones (proceso costoso de handshake TCP + autenticación).

---

## 10. Prototype vs Otros Patrones Creacionales

| Patrón | Cómo crea objetos | Cuándo |
|---|---|---|
| **Factory Method** | Subclase decide qué clase instanciar | Necesitas flexibilidad en la creación |
| **Abstract Factory** | Familias de objetos relacionados | Múltiples variantes de un conjunto |
| **Builder** | Paso a paso, fluent API | Objetos con muchos parámetros opcionales |
| **Singleton** | Una sola instancia global | Recursos compartidos únicos |
| **Prototype** | Clonando un objeto existente | Objetos costosos con variantes similares |

---

## 11. Resumen para la Exposición

```
┌─────────────────────────────────────────────────────┐
│                 PATRÓN PROTOTYPE                     │
│                                                     │
│  PROBLEMA:  Crear objetos es caro y lento           │
│                                                     │
│  SOLUCIÓN:  1. Crea el objeto base UNA VEZ (new)    │
│             2. Los demás objetos = clonar el base   │
│                                                     │
│  CLAVE:     El constructor NO se ejecuta al clonar  │
│                                                     │
│  TRAMPA:    Copia superficial → referencias         │
│             compartidas → mutación en cascada       │
│                                                     │
│  SEGURO:    Copia profunda → objetos independientes │
└─────────────────────────────────────────────────────┘
```

### Los 3 conceptos que DEBES dominar:

**1. La interfaz `Clonable<T>`:**
Define el contrato. Cualquier clase que la implemente puede clonarse.
El cliente no necesita conocer la clase concreta.

**2. Shallow Copy (copia superficial):**
Copia valores primitivos pero **comparte referencias** a objetos.
Rápida pero peligrosa: modificar el clon puede afectar al original.
Implementación: `Object.assign`.

**3. Deep Copy (copia profunda):**
Copia recursivamente todo el grafo de objetos.
Más costosa que shallow pero **completamente independiente**.
Implementación: `structuredClone` + `Object.setPrototypeOf`.

---

## 12. Preguntas Frecuentes en Exposiciones

**P: ¿Prototype es lo mismo que herencia prototype de JavaScript?**
R: No. Son conceptos distintos. El patrón de diseño Prototype es sobre *copiar objetos*. La cadena de prototipos de JS es el mecanismo de *herencia* del lenguaje. Coinciden en el nombre pero son ideas diferentes.

**P: ¿Cuál es mejor, shallow o deep copy?**
R: Depende del caso. Shallow es más rápida y consume menos memoria — útil si sabes que no vas a mutar los objetos anidados. Deep es más segura — cada clon es completamente independiente. Para producción, generalmente deep clone.

**P: ¿`structuredClone` siempre funciona?**
R: No puede clonar funciones, referencias DOM, instancias de clases con métodos especiales, ni ciertos objetos del navegador (como `Error` con algunas propiedades). Por eso necesitamos `Object.setPrototypeOf` para restaurar los métodos de `Camiseta`.

**P: ¿Es lo mismo que el patrón Registry?**
R: Se complementan. Un Prototype Registry es un diccionario que guarda varios prototipos por nombre, y los clona bajo demanda. Nuestro demo tiene un prototipo único; un registry tendría múltiples: `'barcelona'`, `'madrid'`, `'psg'`.

**P: ¿Qué pasa si el objeto tiene propiedades circulares?**
R: `JSON.parse(JSON.stringify(obj))` fallaría. `structuredClone` maneja referencias circulares correctamente — es el método recomendado para deep clone en JavaScript moderno.

---

*Archivo generado para el proyecto `jersey-prototype` — Patrón Prototype Demo*

# Cuarto Gamer 3D — DopeGamingSetup

Recreación 3D interactiva en tiempo real de un **Cuarto Gamer** completo (basado en `Cuarto.mp4`), con iluminación neón atmosférica, **baño en suite** totalmente funcional, **avatar interactivo** con poses en silla y cama (1ra y 3ra persona), inspector de objetos en 3D y controles responsivos para **escritorio, tablet y móvil**.

---

## Características Principales

- **Dormitorio Gamer Fiel al Video (`4.2m × 5.2m × 2.85m`)**:
  - **Setup Gamer**: Escritorio con cajonera Alex de 5 cajones, monitor curvo ultrawide de 34" (juego de carreras), monitor vertical de 24" (Discord), mini pantalla ultrawide inferior (arte cyberpunk), teclado mecánico 65%, mouse RGB, audífonos, parlantes, lata de Coca-Cola y silla ergonómica **DOPEGAMINGSETUP** giratoria.
  - **PC Gamer Panorámico**: Gabinete blanco con cristal templado, 4 ventiladores RGB arcoíris, bomba AIO líquida, GPU RGB y réplica de superdeportivo blanco en la parte superior.
  - **Pared y Techo Neón**: Paneles triangulares **Nanoleaf 'M'** interactivos, panel geométrico 3D dorado detrás de los monitores, 3 canales LED RGB continuos (magenta, violeta y cian) que recorren pared-techo-pared, techo galaxia empotrado con estrellas centelleantes y 4 focos LED.
  - **Zona de Descanso y Entretenimiento**: TV OLED de 85" sobre paneles hexagonales acústicos (gameplay FPS de *Champs Network*), consola PS5 + DualSense, lámparas cilíndricas ámbar, lengua de suegra en maceta, vitrina curva de 5 niveles con figuras coleccionables (Dragón, Goku, Iron Man, Gundam y cajas Pop), cama plataforma con manta satinada y clóset blanco con 7 repisas abiertas.
- **Baño en Suite (`X:[-0.05, 2.10], Z:[2.60, 5.00]`)**:
  - Puerta independiente hacia el baño, pisos y paredes de loseta/pizarra procedural, lavamanos flotante con llave interactiva (flujo de agua animado), espejo con aro LED retroiluminado, sanitario moderno y cabina de regadera con cristal templado y lluvia activa.
- **Avatar Interactivo (`Sentarse en silla` / `Echarse en cama`)**:
  - Personaje 3D articulado que se sienta frente al setup gamer o se recuesta en la cama mirando hacia el TV, con cambio instantáneo entre vista en **3ra Persona** y **1ra Persona** (con giro libre mediante arrastre).
- **Motor Visual y Texturas Procedurales**:
  - Postprocesado con **Bloom** selectivo, **Vignette**, mapeo tonal **ACES Filmic**, sombras suaves y reflejos en piso porcelánico negro y espejos sin usar imágenes externas (todas las pantallas, madera, alfombra, losetas, lata y bordados se generan en Canvas2D).
- **Interfaz 100% en Español (Latinoamérica) y Responsiva**:
  - Barra inferior deslizable de vistas rápidas, hoja inferior (*bottom sheet*) en móvil/tablet, panel lateral en escritorio, inspector interactivo al hacer clic sobre 29 elementos de la habitación y D-pad táctil virtual en **Modo Caminar**.

---

## Stack Tecnológico

- **React 19** + **TypeScript**
- **Three.js** + **@react-three/fiber** + **@react-three/drei**
- **@react-three/postprocessing** + **postprocessing**
- **Zustand** (gestión de estado global de iluminación, dispositivos, cámara y poses)
- **Tailwind CSS v4** + **Lucide React**
- **Vite 6**

---

## Estructura del Proyecto

```text
├── Cuarto.mp4                     # Video de referencia original
├── index.html                     # Documento raíz (lang="es-419")
├── package.json
├── vite.config.ts
└── src/
    ├── App.tsx                    # Contenedor principal con ErrorBoundary, escena 3D y UI
    ├── index.css                  # Estilos base y Tailwind CSS v4
    ├── main.tsx                   # Punto de entrada React
    ├── types/
    │   └── room.ts                # Dimensiones, zonas sin solapamiento, cámaras y catálogo de 29 ítems
    ├── state/
    │   └── roomStore.ts           # Store Zustand (presets de luz, toggles, baño, poses y cámara)
    ├── textures/
    │   └── proceduralTextures.ts  # Generadores CanvasTexture (pantallas, losetas, madera, alfombra, etc.)
    └── components/
        ├── avatar/                # Personaje 3D articulado (GamerAvatar, AvatarBodyParts)
        ├── bathroom/              # Baño en suite completo (BathroomZone)
        ├── desk/                  # Escritorio, monitores, PC RGB, silla y vitrina coleccionable
        ├── living/                # Cama, clóset, mesa de noche, mueble de TV, PS5 y planta
        ├── room/                  # Cascarón arquitectónico, techo galaxia, cortinas, puertas y Nanoleaf 'M'
        ├── scene/                 # Escena R3F (GamerRoomScene) y controlador de cámara (CameraRig)
        └── ui/                    # HUD responsivo, InspectorModal y controles táctiles (MobileControls)
```

---

## Controles y Atajos de Teclado

| Control / Tecla | Acción |
| :--- | :--- |
| **Clic / Toque en objeto** | Abre el inspector del elemento con especificaciones y controles rápidos |
| **Arrastrar / Rueda / Pellizco** | Orbitar y hacer zoom alrededor de la habitación (`Modo Órbita`) |
| **`1` – `9`** | Cambiar entre las 9 vistas de cámara (`Entrada Video`, `Setup Gamer`, `PC Panorámico`, `TV y PS5`, `Cama y Clóset`, `Vitrina`, `Techo Galaxia`, `Baño en Suite`, `Vista Libre`) |
| **`F`** | Activar / desactivar **Modo Caminar** (`WASD` o flechas en PC; D-pad virtual en móvil) |
| **`V`** | Alternar entre **3ra Persona** y **1ra Persona** cuando el avatar está sentado o acostado |
| **`N`** | Cambiar patrón / estado de los paneles **Nanoleaf 'M'** |
| **`O`** | Abrir / cerrar la **puerta principal** |
| **`L`** | Encender / apagar las **lámparas ámbar** |
| **`T`** | Encender / apagar la **pantalla TV** |
| **`H`** | Ocultar / mostrar toda la interfaz (`HUD`) |
| **`?`** | Mostrar ayuda de atajos en pantalla |
| **`Esc`** | Cerrar inspector, salir de Modo Caminar o levantar al avatar |

---

## Instalación y Uso Local

### Requisitos previos
- **Node.js** `>= 20` (probado con Node `v24.20.0`) y **npm**.

### Comandos

```bash
# 1. Instalar dependencias
npm install

# 2. Iniciar servidor de desarrollo
npm run dev

# 3. Verificar tipos de TypeScript
npm run typecheck

# 4. Generar compilación de producción
npm run build
```

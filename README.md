# Cuarto Gamer 3D — DopeGamingSetup

Recreación 3D interactiva en tiempo real de un **Cuarto Gamer** completo (basado en `Cuarto.mp4`), con piso de madera oscura, iluminación neón atmosférica, **baño amplio en suite** totalmente funcional, **avatar interactivo** con poses en silla y cama (1ra y 3ra persona), **Modo Video** cinematográfico automático, selector de **Calidad Gráfica** (`Auto / Alta / Fluida`), inspector de objetos en 3D y controles responsivos para **escritorio, tablet y móvil**.

---

## Características Principales

- **Dormitorio Gamer Fiel al Video (`4.70m × 5.30m × 2.85m`)**:
  - **Piso y Alfombra Central**: Duelas de madera oscura espresso/ébano satinada (`darkWoodFloor`) con alfombra gris texturizada rectangular en el centro de la habitación.
  - **Pared Izquierda — Setup Gamer (`X = -2.35`, junto al clóset de la esquina trasera)**: Escritorio negro (`Z:[-2.05, 0.45]`) con cajonera blanca Alex de **4 cajones** (lata de Coca-Cola y audífonos encima), iluminación LED rojo/naranja bajo el escritorio, monitor curvo ultrawide de 34" (juego de carreras), monitor vertical de 24" (Discord), mini pantalla ultrawide inferior (arte cyberpunk), parlantes blancos, teclado mecánico 65%, mouse RGB, silla ergonómica **DOPEGAMINGSETUP** giratoria, panel geométrico 3D dorado detrás de los monitores, paneles triangulares **Nanoleaf 'M'** y **PC Gamer Panorámico** junto al clóset con 4 ventiladores RGB arcoíris y auto deportivo blanco a escala en la parte superior.
  - **Pared del Fondo (`Z = -2.65`, izquierda a derecha)**: Clóset blanco apoyado al ras de la esquina trasera izquierda (`X = -2.35, Z = -2.65`) con puertas corredizas y columna derecha de repisas abiertas, mesa de noche blanca de **1 cajón** en nicho cian-púrpura con florero de ramas y libros, y **cama doble** orientada hacia el frente (`+Z`) bajo un panel oscuro con **3 tiras LED RGB escalonadas** (`cian`, `violeta`, `magenta`).
  - **Pared Derecha (`X = +2.35`) y Pared Frente-Derecha (`Z = +2.65` frente a la cama)**: Cortinas largas gris oscuro de piso a techo junto a la cama, lengua de suegra en maceta, espejo alto de cuerpo completo y — directamente frente a los pies de la cama — la **TV OLED de 85"** sobre paneles acústicos hexagonales (gameplay FPS de *Champs Network*), mueble blanco de 3 cajones con consola PS5 + DualSense, lámparas cilíndricas ámbar y la vitrina curva de 5 niveles en la esquina frente-derecha (Dragón, Goku, Iron Man, Gundam y cajas Pop).
  - **Techo Galaxia y Puertas Frontales**: Panel estrellado empotrado sobre el clóset y la silla gamer, continuación en 90° de las 3 tiras RGB sobre la cama, 4 focos empotrados y puertas desplazadas limpiamente en el frente izquierdo (`X:[-1.55, -0.65]`) y central-izquierdo hacia el baño (`X:[-0.45, 0.38]`) sin colisión con el escritorio ni la TV.
- **Baño Amplio en Suite (`2.85m × 3.30m`, `X:[-0.50, 2.35], Z:[2.65, 5.95]`)**:
  - Puerta independiente hacia el baño, pisos y paredes de loseta/pizarra procedural, lavamanos flotante amplio con llave interactiva (flujo de agua animado), espejo con aro LED retroiluminado, sanitario moderno, toallero con banca de madera y cabina walk-in de cristal templado con regadera de lluvia activa.
- **Modo Video Automático (`R`)**:
  - Recorrido cinematográfico continuo por las 11 zonas principales del dormitorio y baño con apertura automática de puertas, controles de Pausa/Reanudar y Reiniciar, e indicador en pantalla de la zona filmada.
- **Avatar Interactivo (`Sentarse en silla` / `Echarse en cama`)**:
  - Personaje 3D articulado que se sienta frente al setup gamer o se recuesta en la cama mirando hacia el cuarto, con cambio instantáneo entre vista en **3ra Persona** y **1ra Persona** (con giro libre mediante arrastre).
- **Motor Visual, Calidad Gráfica y Texturas Procedurales**:
  - Selector **Calidad Gráfica (`Auto / Alta / Fluida`)** que adapta resolución (`dpr`), sombras de contacto, reflejos y postprocesado (**Bloom** selectivo, **Vignette**, **ACES Filmic**) tanto en PC como en dispositivos móviles, usando texturas Canvas2D generadas 100% en código sin imágenes externas.
- **Interfaz 100% en Español (Latinoamérica) y Responsiva**:
  - Barra inferior deslizable de vistas rápidas, hoja inferior (*bottom sheet*) en móvil/tablet, panel lateral en escritorio, inspector interactivo al hacer clic sobre 29 elementos de la habitación y D-pad táctil virtual en **Modo Caminar**.

---

## Stack Tecnológico

- **React 19** + **TypeScript**
- **Three.js** + **@react-three/fiber** + **@react-three/drei**
- **@react-three/postprocessing** + **postprocessing**
- **Zustand** (gestión de estado global de iluminación, calidad gráfica, Modo Video, baño, poses y cámara)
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
    │   └── room.ts                # Dimensiones, zonas sin solapamiento, cámaras, keyframes de video y 29 ítems
    ├── state/
    │   └── roomStore.ts           # Store Zustand (presets de luz, calidad gráfica, Modo Video, baño y poses)
    ├── textures/
    │   └── proceduralTextures.ts  # Generadores CanvasTexture (madera oscura, pantallas, losetas, alfombra, etc.)
    └── components/
        ├── avatar/                # Personaje 3D articulado (GamerAvatar, AvatarBodyParts)
        ├── bathroom/              # Baño amplio en suite (BathroomZone, BathroomFixtures)
        ├── desk/                  # Escritorio 4 cajones, monitores, PC RGB, silla y vitrina coleccionable
        ├── living/                # Cama, clóset, mesa de noche, mueble de TV, PS5 y planta
        ├── room/                  # Cascarón arquitectónico, techo galaxia, cortinas, puertas y Nanoleaf 'M'
        ├── scene/                 # Escena R3F (GamerRoomScene) y controlador de cámara/video (CameraRig)
        └── ui/                    # HUD responsivo, InspectorModal y controles táctiles (MobileControls)
```

---

## Controles y Atajos de Teclado

| Control / Tecla | Acción |
| :--- | :--- |
| **Clic / Toque en objeto** | Abre el inspector del elemento con especificaciones y controles rápidos |
| **Arrastrar / Rueda / Pellizco** | Orbitar y hacer zoom alrededor de la habitación (`Modo Órbita`) |
| **`1` – `9`** | Cambiar entre las 9 vistas de cámara (`Entrada Video`, `Setup Gamer`, `PC Panorámico`, `TV y PS5`, `Cama y Clóset`, `Vitrina`, `Techo Galaxia`, `Baño en Suite`, `Vista Libre`) |
| **`R`** | Iniciar / salir de **Modo Video** (tour cinematográfico automático) |
| **`F`** | Activar / desactivar **Modo Caminar** (`WASD` o flechas en PC; D-pad virtual en móvil) |
| **`V`** | Alternar entre **3ra Persona** y **1ra Persona** cuando el avatar está sentado o acostado |
| **`N`** | Cambiar patrón / estado de los paneles **Nanoleaf 'M'** |
| **`O`** | Abrir / cerrar la **puerta principal** |
| **`L`** | Encender / apagar las **lámparas ámbar** |
| **`T`** | Encender / apagar la **pantalla TV** |
| **`H`** | Ocultar / mostrar toda la interfaz (`HUD`) |
| **`?`** | Mostrar ayuda de atajos en pantalla |
| **`Esc`** | Cerrar inspector, salir de Modo Video / Caminar o levantar al avatar |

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

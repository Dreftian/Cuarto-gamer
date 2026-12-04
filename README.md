# Cuarto Gamer 3D — DopeGamingSetup

Recreación 3D interactiva en tiempo real de un **Cuarto Gamer** amplio y detallado (inspirado en `Cuarto.mp4`), con paleta refinada en blanco, negro, gris rata y gris plata, piso de madera oscura, iluminación neón atmosférica, **baño en suite amplio (`3.30m × 3.40m`)**, **avatar interactivo** con poses en silla, sofá y cama (1ra y 3ra persona), **Modo Video** cinematográfico automático, selector de **Calidad Gráfica** (`Auto / Alta / Fluida`), inspector de 32 objetos en 3D y controles responsivos para **escritorio, tablet y móvil**.

---

## Características Principales

- **Dormitorio Gamer Expandido (`5.60m × 5.30m × 2.85m`)**:
  - **Piso, Alfombra y Esquina Frontal Izquierda**: Duelas de madera oscura espresso/ébano satinada (`darkWoodFloor`), alfombra gris texturizada rectangular en el centro de la habitación y listones arquitectónicos gris plata/oscuro con **lámpara minimalista de piso** en la esquina frente-izquierda.
  - **Pared Izquierda — Escritorio Pro Mad Catz / Rubius (`2.90m`, `X = -2.75`, `Z:[-1.55, 1.35]`)**: Cubierta negro carbón con biseles rojo carmesí/gris plata/blanco, emblema luminoso **Mad Kat** de 3 garras, soporte K/Z de acero, cajonera blanca Alex de **4 cajones** (lata de Coca-Cola y audífonos encima), iluminación LED rojo/naranja inferior, monitor curvo ultrawide de 34" (juego de carreras), monitor vertical de 24" (Discord), mini pantalla ultrawide inferior (arte cyberpunk), parlantes blanco/gris plata, teclado mecánico 65%, mouse RGB, silla ergonómica **DOPEGAMINGSETUP**, panel geométrico 3D dorado detrás de los monitores, paneles **Nanoleaf 'M'** y **PC Gamer Panorámico** con auto deportivo blanco a escala, dejando `0.52m` de espacio libre antes del clóset esquinero.
  - **Pared del Fondo (`Z = -2.65`, izquierda a derecha)**: Clóset blanco al ras de la esquina trasera izquierda (`X = -2.75, Z = -2.65`) con puertas corredizas y columna derecha de repisas abiertas; pared de diseño con **listones verticales oscuros**, repisa flotante con arte geométrico monocromático y mesa de noche ancha (`0.64m`) con reloj digital y mini lámpara cálida sobre nicho LED suave cian-púrpura; y **cama King Size (`2.00m × 2.10m`)** con 4 almohadas blancas + 2 cojines en tonos gris rata, gris plata, blanco y negro bajo un panel oscuro con **3 tiras LED RGB escalonadas** (`cian`, `violeta`, `magenta`).
  - **Pared Derecha (`X = +2.85`), Sofá Pareja y Pared Frente-Derecha (`Z = +2.65`)**: Cortinas largas gris rata de piso a techo junto a la cama, lengua de suegra en maceta, espejo alto, **mini sofá tipo pareja (*loveseat*)** tapizado en gris rata/plata centrado frente al televisor y — directamente frente a la cama King y al sofá — la **TV OLED de 98" (`2.12m × 1.20m`)** sobre paneles acústicos hexagonales alineados sin desbordes, mueble extendido de `2.16m` con lámparas ámbar y colección completa de consolas (**PS5, DualSense, PS4, PS3, PS2, PS1 y Nintendo Switch**) y **38 cm+ de separación libre** hasta la vitrina curva de 5 niveles (Dragón, Goku, Iron Man, Gundam y cajas Pop).
  - **Techo Galaxia, Ventilador con Lámpara y Puertas sin Colisión**: Panel estrellado empotrado sobre el clóset y la silla, continuación en 90° de las 3 tiras RGB sobre la cama, **ventilador de techo de 5 aspas con lámpara LED central**, 4 focos empotrados y puertas desplazadas a la izquierda con **bisagra izquierda** (`doorway` `X:[-2.30, -1.42]`, `bathroomDoorway` `X:[-1.18, -0.35]`) que abren hacia paredes despejadas sin estorbar el escritorio ni el baño.
- **Baño Amplio en Suite (`3.30m × 3.40m`, `X:[-1.25, 2.05], Z:[2.65, 6.05]`)**:
  - Puerta con apertura limpia contra pared lateral vacía, pisos y paredes de loseta/pizarra procedural, lavamanos flotante amplio más allá del giro de puerta (flujo de agua animado), espejo con aro LED retroiluminado, sanitario moderno, toallero con banca de madera y cabina walk-in de cristal templado con regadera de lluvia activa.
- **Modo Video Automático (`R`)**:
  - Recorrido cinematográfico continuo por las 11 zonas principales del dormitorio y baño con apertura automática de puertas, controles de Pausa/Reanudar y Reiniciar, e indicador en pantalla de la zona filmada.
- **Avatar Interactivo (`Sentarse en silla` / `Sentarse en sofá` / `Echarse en cama`)**:
  - Personaje 3D articulado que se sienta frente al setup gamer, se relaja en el mini sofá pareja frente a la TV de 98" o se recuesta en la cama King Size, con cambio instantáneo entre vista en **3ra Persona** y **1ra Persona** (`V`).
- **Motor Visual, Calidad Gráfica y Texturas Procedurales**:
  - Selector **Calidad Gráfica (`Auto / Alta / Fluida`)** que adapta resolución (`dpr`), sombras de contacto, reflejos y postprocesado (**Bloom** selectivo, **Vignette**, **ACES Filmic**) en PC y móvil, usando texturas Canvas2D generadas 100% en código sin imágenes externas.
- **Interfaz 100% en Español (Latinoamérica) y Responsiva**:
  - Barra superior compacta sin recortes (`1280×800` a `1440×900+` y móvil `390×844`), barra inferior deslizable de vistas rápidas, hoja inferior (*bottom sheet*) en móvil/tablet, inspector interactivo sobre 32 elementos y D-pad táctil virtual en **Modo Caminar**.

---

## Stack Tecnológico

- **React 19** + **TypeScript**
- **Three.js** + **@react-three/fiber** + **@react-three/drei**
- **@react-three/postprocessing** + **postprocessing**
- **Zustand** (gestión de estado global de iluminación, calidad gráfica, Modo Video, ventilador/lámpara, baño, poses y cámara)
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
    │   └── room.ts                # Dimensiones 5.60×5.30m, zonas sin solapamiento, cámaras, video y 32 ítems
    ├── state/
    │   └── roomStore.ts           # Store Zustand (presets de luz, calidad, Modo Video, ventilador, baño y poses)
    ├── textures/
    │   └── proceduralTextures.ts  # Generadores CanvasTexture (madera oscura, pantallas, losetas, alfombra, etc.)
    └── components/
        ├── avatar/                # Personaje 3D articulado (GamerAvatar, AvatarBodyParts, avatarMath)
        ├── bathroom/              # Baño amplio en suite (BathroomZone, BathroomFixtures)
        ├── desk/                  # Escritorio Mad Catz 2.90m, monitores, PC RGB, silla y vitrina
        ├── living/                # Cama King Size, clóset, mesa de noche, TV 98", PS1-5 + Nintendo, Loveseat y planta
        ├── room/                  # Cascarón, listones, techo galaxia, ventilador con lámpara, cortinas, puertas y Nanoleaf 'M'
        ├── scene/                 # Escena R3F (GamerRoomScene) y controlador de cámara/video (CameraRig)
        └── ui/                    # HUD responsivo, InspectorModal y controles táctiles (MobileControls)
```

---

## Controles y Atajos de Teclado

| Control / Tecla | Acción |
| :--- | :--- |
| **Clic / Toque en objeto** | Abre el inspector del elemento con especificaciones y controles rápidos |
| **Arrastrar / Rueda / Pellizco** | Orbitar y hacer zoom alrededor de la habitación (`Modo Órbita`) |
| **`1` – `9`** | Cambiar entre las 9 vistas de cámara (`Entrada Video`, `Setup Gamer`, `PC Panorámico`, `TV 98" y Consolas`, `Cama y Clóset`, `Vitrina`, `Techo y Ventilador`, `Baño en Suite`, `Vista Libre`) |
| **`R`** | Iniciar / salir de **Modo Video** (tour cinematográfico automático) |
| **`F`** | Activar / desactivar **Modo Caminar** (`WASD` o flechas en PC; D-pad virtual en móvil) |
| **`V`** | Alternar entre **3ra Persona** y **1ra Persona** cuando el avatar está en silla, sofá o cama |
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
- **Node.js** `>= 20` (probado con Node `v24.20.0` / `v25.5.0`) y **npm**.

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

# Lazy Iron

Las distancias de un triatlón de larga distancia (3,862 km nadando, 180,2 km en bici y 42,2 km corriendo) repartidas en un mes y convertidas en juego. Web instalable pensada para el iPhone: sin cuentas, sin servidor y sin analítica.

## Instalar en el iPhone

1. Abre `https://robinn4k.github.io/diana_ironman/` en **Safari**.
2. Compartir → **Añadir a pantalla de inicio**.
3. Abre la app desde el icono y crea ahí el reto. Safari y la app instalada guardan los datos **por separado**.

Después de abrirla una vez con conexión, funciona sin ella. Cuando hay una versión nueva, la app avisa y espera: actualizar no borra datos.

## Copias de seguridad

Los datos viven solo en ese dispositivo. **Si borras la app de la pantalla de inicio, se borran.**

- Perfil → Copia de seguridad → **Guardar copia** → Guardar en Archivos → iCloud Drive.
- **Restaurar copia** comprueba el archivo, enseña un resumen y pide confirmación antes de reemplazar lo que haya.
- La copia incluye retos, plan, actividades, rutas GPS, premios y ajustes. No incluye una grabación GPS sin terminar ni la letra que hayas cargado.
- Contiene tus rutas y notas sin cifrar: guárdala donde guardarías algo personal.

## Desplegar en GitHub Pages

1. En el repositorio: **Settings → Pages → Source: GitHub Actions**.
2. Cada push a `main` pasa los tests, compila y publica (`.github/workflows/deploy.yml`). Las pull requests solo pasan tests y compilan.

La ruta base sale del nombre del repositorio.

## Desarrollo

```bash
npm install
```

```bash
npm run dev
```

```bash
npm test
```

```bash
npm run build
```

- `src/domain`: lógica pura y sus tests (plan, unidades, juego, GPS, copias).
- `src/db`: IndexedDB con Dexie. Una versión publicada no se edita: se añade otra con su migración, su paso en `MIGRATIONS` y sus tests.
- `src/i18n/`: todos los textos, en español (`es.ts`, la referencia), inglés y alemán. Un test comprueba que no falte ninguno.
- `src/assets/logros/`: pegatinas de los logros; `src/ui/medals.ts` dice cuál lleva cada uno.
- `npm run dev` no registra el service worker: para probarlo, `npm run build` y `npm run preview`.

Solo se guardan hechos (reto, plan y actividades). XP, nivel, racha y logros se calculan siempre, así que editar, borrar o restaurar los deja correctos.

**Modo desarrollo:** Perfil → «Modo de desarrollo». Usa una base de datos aparte y permite simular días cumplidos, a medias o fallados.

## Limitaciones

- **GPS:** una web no puede usarlo con la pantalla bloqueada. La app intenta mantenerla encendida; si aun así se para, el tiempo sigue, el hueco se marca y esa distancia no se suma. Se puede corregir a mano.
- **Mapa:** el fondo viene de OpenStreetMap y necesita conexión. OpenStreetMap recibe la zona que se está viendo. La silueta de la ruta se ve sin conexión.
- **Almacenamiento:** iOS puede borrar datos web si falta espacio. La app pide almacenamiento persistente, pero no es una garantía: haz copias.
- **Avisos:** no hay notificaciones.
- **Salud:** el plan reparte distancias; no es un entrenamiento personalizado ni consejo médico.

## Decisiones

- Los metros que faltan o sobran se reparten solos entre los días pendientes. Cambiar descansos, disciplinas o duración siempre pide confirmación.
- El día de hoy nunca cuenta como fallado hasta que termina. Anotar tarde cuenta en su fecha y puede recuperar la racha.
- Hay un reto activo; al empezar otro, el anterior se archiva.
- El nivel 10 puede llegar antes de acabar gracias a los extras; la Meta Final solo con los tres mundos completos.
- La arena de la paleta se usa un paso más oscura en los iconos para que se lean sobre blanco, y cada disciplina lleva siempre icono o texto.
- El idioma se elige al empezar o en Perfil → Ajustes, se guarda en cada dispositivo y por defecto es español. El nombre y la descripción de la instalación siguen en español.
- Los nombres de los gatitos y perritos no se traducen.
- Los logros sin foto llevan una mascota dibujada.

## Licencias de terceros

Letras incluidas: Comfortaa y Quicksand (SIL Open Font License). En Perfil → Letra de la app se puede cargar una fuente propia, que no sale del dispositivo. **No subas al repositorio fuentes comerciales**: es público. Mapa: © colaboradores de OpenStreetMap. Ilustraciones e iconos: propios.

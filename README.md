# Brújula de marketing

Aplicación web que analiza una base de datos de marketing (opiniones de clientes, encuestas de satisfacción, resultados de campañas…) y dice **qué hay que mejorar primero**.

Se sube un archivo CSV o Excel, se elige el objetivo (la nota, la satisfacción, la intención de recomendar, las ventas…) y la aplicación calcula qué factores lo mueven, cuáles están flojos y en qué grupos de clientes va peor. El resultado es un diagnóstico escrito en lenguaje sencillo, con gráficos y un informe descargable en PDF.

Todo se calcula en el navegador: los datos no se envían a ningún servidor.

## Cómo se usa

La aplicación funciona como un panel: a la izquierda hay un menú con las secciones y a la derecha se ve una sola sección cada vez. Arriba hay un filtro para analizar solo un grupo (por ejemplo, solo las familias) y botones para copiar el resumen, exportar a CSV, descargar el informe en PDF y cambiar a modo oscuro.

## Qué hace

**Resumen**
- **Plan de mejora**: nota de salud de 0 a 100, qué está fallando, qué funciona bien, plan paso a paso y cuánto subiría el objetivo si se aplica. Se puede escuchar en voz alta.
- **Diagnóstico**: las conclusiones escritas con palabras, ordenadas por prioridad.
- **Informe del análisis**: el análisis completo contado como un informe por fases (comprensión del negocio, comprensión de los datos, preparación, modelado, evaluación, despliegue y conclusiones), con preguntas como títulos, tablas y gráficos. Se descarga en PDF o se copia como texto.

**Prioridades**
- **Matriz de prioridades** (análisis importancia-desempeño): cruza el peso de cada factor con su nivel actual y lo clasifica en «Mejorar ya», «Mantener y comunicar», «Vigilar» o «Poca prioridad».
- **Peso de los factores**: regresión lineal múltiple (coeficientes, p-valores, R² y β tipificados) y la ganancia que daría mejorar cada factor.

**Herramientas**
- **Simulador «¿y si mejoro…?»**: se mueve la media de cada factor y se ve el objetivo previsto.
- **Calculadora de metas**: se elige a qué nota se quiere llegar y reparte la mejora entre los factores que más influyen. Copia los objetivos con fecha e indicador.
- **Ideas de marketing**: acciones concretas para arreglar lo que falla, mensajes para redes con los porcentajes reales de los datos, campañas para el peor grupo y una plantilla para responder a los clientes críticos.

**Promoción**
- **Vídeos para redes**: se elige la red (TikTok, Instagram Reels, YouTube Shorts, publicación cuadrada o YouTube horizontal) y la app ajusta el formato, avisa de la duración ideal, enseña las zonas que tapan los botones de la app y da el texto, el título y los hashtags de esa red, con las horas en que suele funcionar publicar. Hay ocho tipos de vídeo: **resumen del año (tipo Wrapped)**, **3 razones para venir**, **leyendo nuestras reseñas** (tarjetas con estrellas), **POV** (rótulos estilo TikTok), **¿adivinas?** (pregunta con opciones y respuesta), **última hora** (titulares de telediario con cinta de noticias), **lo que hemos mejorado** (qué criticaron y qué se está haciendo) e **historia elegante**. Se pueden poner **fotos y vídeos propios de fondo**, **texto palabra a palabra** como los subtítulos de TikTok y una **versión corta**. La música puede ser una de las cinco creadas en el navegador (sin derechos de autor) o **tu canción**: la app detecta su ritmo y cambia de escena en cada compás, y se puede elegir desde qué segundo empieza y el volumen. También da un guion para grabar un reel y un calendario de 4 semanas.
- **Wrapped del cliente**: crea un enlace con la marca del negocio. Cada cliente responde unas preguntas rápidas (noches o visitas, con quién vino, lo que más le gustó, su momento favorito y su nota) y le sale su propio vídeo tipo Wrapped, con una «personalidad viajera», para descargarlo o compartirlo directamente en sus historias. Las respuestas no se envían a ningún sitio. También descarga un cartel con QR para el enlace.
- **Bot de reseñas**: se pegan reseñas de Google, TripAdvisor o Booking (o se cargan las del archivo). Las clasifica en positivas, mixtas o negativas, detecta los temas que gustan y los que se critican, el idioma (español o inglés) y las **urgentes** (chinches, intoxicaciones, robos…). Escribe una respuesta personalizada para cada una, con tono cercano o formal, que se puede editar y copiar. Tiene filtros y un resumen de lo que más se critica.
- **QR para reseñas**: se pega el enlace de reseñas de Google o TripAdvisor y sale un cartel A4, una tarjeta de mesa, una pegatina o solo el QR, listo para imprimir. El QR se genera en el navegador. También prepara el mensaje para pedir reseñas por WhatsApp.
- **Tu marca y merchandising**: nombre, eslogan (con ideas sacadas de los datos), logo y colores, que se usan en toda la app, e **ideas de merchandising** sacadas de los datos: el producto estrella según el punto fuerte, regalos para los que repiten, una edición con un artista canario, un pack para el grupo que mejor lo pasa…
- **Música de fondo**: el botón 🎵 de arriba pone una música suave mientras se usa la web.

**App instalable**: la brújula se puede instalar en el móvil o en el ordenador con su icono (botón «📲 Instalar la app» o, en el iPhone, Compartir → «Añadir a pantalla de inicio») y funciona sin internet.

**Clientes**
- **Tipos de clientes** con k-medias (de 2 a 4 grupos, elegidos por la silueta) y el perfil de cada tipo.
- **Grupos**: ANOVA de un factor, mapa de qué falla en cada grupo y comparación cara a cara de dos grupos (t de Welch y d de Cohen).
- **Evolución** si hay una columna de fecha: media por mes, tendencia y mejor y peor mes.
- **Comentarios**: temas de los que hablan los clientes (comida, limpieza, precio, envío…), tono positivo o negativo, comentarios más críticos y palabras típicas de las notas bajas y altas.

**Datos**
- **Calidad y fiabilidad**: nota de calidad de los datos (filas completas, repetidas y atípicos), intervalo de confianza del 95 %, cuántas respuestas harían falta para un margen de error dado y factores que repiten información (correlaciones y VIF).
- **Explorar los datos**: tabla con buscador, orden por columnas y descarga de las filas.
- **Ajustes**: objetivo, factores, grupos, comentarios y fecha, detectados de forma automática.

**Asistente virtual**: un chat que responde preguntas sobre el análisis («¿qué tengo que mejorar?», «¿cómo va la comida?», «¿qué campañas hago?», «¿qué hace falta para llegar a 4,2?», «hazme un vídeo para TikTok», «quiero responder reseñas», «llévame a la matriz», «¿qué es el p-valor?»). Funciona con reglas de palabras clave, se le puede dictar la pregunta con el micrófono y puede leer las respuestas en voz alta.

## Qué datos sirven

Un archivo con **una fila por cliente, opinión o encuesta**, con:

- una columna numérica que sea el objetivo (por ejemplo, `puntuacion` o `recomendaria_0_10`);
- varias columnas numéricas que puedan influir en él (valoraciones de 1 a 10, aspectos codificados como −1, 0 y 1, precio, tiempo de entrega…);
- de forma opcional, columnas de grupos (canal, país, tipo de viaje…) y una columna de comentarios.

Se admiten CSV separados por coma, punto y coma o tabulador, con decimales con coma o con punto, y archivos de Excel (.xlsx).

## Ejemplos incluidos

- `opiniones_hotel.csv`: 99 opiniones de TripAdvisor de un hotel de Gran Canaria, con la puntuación, el tipo de viaje, el país, un resumen en español y nueve aspectos codificados como −1 (lo critica), 0 (no lo menciona) y 1 (lo elogia). Los resúmenes y la codificación son propios.
- `encuesta_tienda_inventada.csv`: encuesta de 240 clientes de una tienda online. **Los datos son inventados** y solo sirven para probar la aplicación.

## Cómo publicarla en GitHub Pages

1. Crear un repositorio nuevo en GitHub (por ejemplo, `brujula-marketing`), público.
2. Subir todos los archivos de esta carpeta, sueltos en la raíz, con **Add file → Upload files**.
3. En el repositorio, ir a **Settings → Pages**, elegir **Deploy from a branch**, rama `main` y carpeta `/ (root)`, y guardar.
4. En uno o dos minutos la aplicación queda publicada en `https://USUARIO.github.io/brujula-marketing/`.

Para probarla en el ordenador sin publicarla, hay que abrirla con un servidor local (los ejemplos se cargan con `fetch`), por ejemplo con `python -m http.server` dentro de la carpeta y abriendo `http://localhost:8000`.

## Estructura

```
index.html                     página de la aplicación
cliente.html, cliente.js       página del Wrapped del cliente (la que abren los clientes)
estilo.css                     diseño (modo claro y oscuro)
datos.js                       lectura de CSV y Excel y detección del tipo de columna
estadistica.js                 media, correlación, regresión múltiple, distribuciones t y F, ANOVA
analisis.js                    matriz de prioridades, ganancias, grupos, comentarios y diagnóstico
extras.js                      metas, ideas de marketing, temas y tono, cara a cara, calidad y fiabilidad
graficos.js                    gráficos en SVG con recuadros informativos
musica.js                      músicas generadas con Web Audio, canción propia con detección del ritmo
marca.js                       kit de la marca e ideas de merchandising
qr.js                          generador de códigos QR
anuncios.js                    vídeos para TikTok, Reels y Shorts, guion, textos y calendario
resenas.js                     bot de reseñas: clasificación y respuestas
promo.js                       carteles con QR y enlace del Wrapped del cliente
app.js                         interfaz: menú, secciones, filtro y exportación
asistente.js                   asistente virtual con voz
manifest.webmanifest, sw.js    lo que hace que se pueda instalar y funcione sin internet
icono-*.png                    iconos de la app
opiniones_hotel.csv            ejemplo real
encuesta_tienda_inventada.csv  ejemplo inventado
```

No necesita instalar nada. La única librería externa es SheetJS, que se descarga solo si se sube un archivo de Excel.

## Limitaciones

- Una relación estadística no demuestra que un factor sea la causa: el diagnóstico indica por dónde empezar.
- La regresión supone relaciones lineales. Si los factores explican poco del objetivo (R² bajo), la aplicación lo avisa.
- El análisis de comentarios cuenta palabras y usa un diccionario de temas y de tono; no entiende el contexto de cada frase ni la ironía.
- Las ideas de marketing salen de un catálogo de acciones por tema: son un punto de partida, no una estrategia cerrada.

---

Néstor · Grado en Ciencia e Ingeniería de Datos · Universidad de Las Palmas de Gran Canaria · Proyecto académico

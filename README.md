# Brújula de marketing

Aplicación web que analiza una base de datos de marketing (opiniones de clientes, encuestas de satisfacción, resultados de campañas…) y dice **qué hay que mejorar primero**.

Se sube un archivo CSV o Excel, se elige el objetivo (la nota, la satisfacción, la intención de recomendar, las ventas…) y la aplicación calcula qué factores lo mueven, cuáles están flojos y en qué grupos de clientes va peor. El resultado es un diagnóstico escrito en lenguaje sencillo, con gráficos y un informe descargable en PDF.

Todo se calcula en el navegador: los datos no se envían a ningún servidor.

## Qué hace

0. **Plan de mejora general**: nota de salud de 0 a 100, qué está fallando, qué funciona bien, plan paso a paso y cuánto subiría el objetivo si se aplica.
1. **Detecta el tipo de cada columna**: números, grupos (categorías), comentarios de texto, identificadores y fechas.
2. **Regresión lineal múltiple** del objetivo sobre los factores: coeficientes, p-valores, R² y coeficientes tipificados (β) para comparar factores con escalas distintas.
3. **Matriz de prioridades** (análisis importancia-desempeño): cruza el peso de cada factor con su nivel actual y lo clasifica en «Mejorar ya», «Mantener y comunicar», «Vigilar» o «Poca prioridad».
4. **Ganancia esperada**: cuánto subiría el objetivo si los casos por debajo de la media de cada factor llegaran a la media.
5. **Comparación de grupos** con ANOVA de un factor (por ejemplo, por canal de captación o por tipo de cliente).
6. **Análisis de comentarios**: palabras que se repiten en los casos con el objetivo bajo y en los casos con el objetivo alto.
7. **Diagnóstico automático** con las acciones ordenadas por prioridad.
8. **Satisfechos y críticos**: reparto de la escala 1-5, o NPS si la escala es de 0 a 10.
9. **Simulador «¿y si mejoro…?»**: se mueve la media de cada factor y se ve el objetivo previsto por la regresión.
10. **Tipos de clientes** con k-medias (de 2 a 4 grupos, elegidos por la silueta) y el perfil de cada tipo.
11. **Mapa por grupos**: media de cada factor en cada grupo, para saber qué falla en cada uno.
12. **Evolución en el tiempo** si hay una columna de fecha: media por mes y tendencia.
13. **Exportar** los resultados a CSV y el informe a PDF.
14. **Asistente virtual**: un chat que responde preguntas sobre el análisis («¿qué tengo que mejorar?», «¿cómo va la comida?», «¿qué es el p-valor?», «si el envío sube a 8…»). Funciona con reglas de palabras clave, se le puede dictar la pregunta con el micrófono y puede leer las respuestas en voz alta. El plan también se puede escuchar.

## Qué datos sirven

Un archivo con **una fila por cliente, opinión o encuesta**, con:

- una columna numérica que sea el objetivo (por ejemplo, `puntuacion` o `recomendaria_0_10`);
- varias columnas numéricas que puedan influir en él (valoraciones de 1 a 10, aspectos codificados como −1, 0 y 1, precio, tiempo de entrega…);
- de forma opcional, columnas de grupos (canal, país, tipo de viaje…) y una columna de comentarios.

Se admiten CSV separados por coma, punto y coma o tabulador, con decimales con coma o con punto, y archivos de Excel (.xlsx).

## Ejemplos incluidos

- `datos/opiniones_hotel.csv`: 99 opiniones de TripAdvisor de un hotel de Gran Canaria, con la puntuación, el tipo de viaje, el país, un resumen en español y nueve aspectos codificados como −1 (lo critica), 0 (no lo menciona) y 1 (lo elogia). Los resúmenes y la codificación son propios.
- `datos/encuesta_tienda_inventada.csv`: encuesta de 240 clientes de una tienda online. **Los datos son inventados** y solo sirven para probar la aplicación.

## Cómo publicarla en GitHub Pages

1. Crear un repositorio nuevo en GitHub (por ejemplo, `brujula-marketing`), público.
2. Subir todo el contenido de esta carpeta (`index.html`, `css/`, `js/`, `datos/` y este `README.md`) con **Add file → Upload files**, o con git:
   ```bash
   git init
   git add .
   git commit -m "Brújula de marketing"
   git branch -M main
   git remote add origin https://github.com/USUARIO/brujula-marketing.git
   git push -u origin main
   ```
3. En el repositorio, ir a **Settings → Pages**, elegir **Deploy from a branch**, rama `main` y carpeta `/ (root)`, y guardar.
4. En uno o dos minutos la aplicación queda publicada en `https://USUARIO.github.io/brujula-marketing/`.

Si los archivos se suben todos sueltos en la raíz del repositorio (sin las carpetas `css`, `js` y `datos`), hay que usar la versión de `index.html` que apunta a los archivos sueltos.

Para probarla en el ordenador sin publicarla, hay que abrirla con un servidor local (los ejemplos se cargan con `fetch`), por ejemplo con `python -m http.server` dentro de la carpeta y abriendo `http://localhost:8000`.

## Estructura

```
index.html          página de la aplicación
css/estilo.css      diseño
js/datos.js         lectura de CSV y Excel y detección del tipo de columna
js/estadistica.js   media, correlación, regresión múltiple, distribuciones t y F, ANOVA
js/analisis.js      matriz de prioridades, ganancias, grupos, comentarios y diagnóstico
js/graficos.js      gráficos en SVG con recuadros informativos
js/app.js           interfaz
js/asistente.js     asistente virtual con voz
datos/              archivos de ejemplo
```

No necesita instalar nada. La única librería externa es SheetJS, que se descarga solo si se sube un archivo de Excel.

## Limitaciones

- Una relación estadística no demuestra que un factor sea la causa: el diagnóstico indica por dónde empezar.
- La regresión supone relaciones lineales. Si los factores explican poco del objetivo (R² bajo), la aplicación lo avisa.
- El análisis de comentarios cuenta palabras; no entiende el contexto de cada frase.

---

Néstor · Grado en Ciencia e Ingeniería de Datos · Universidad de Las Palmas de Gran Canaria · Proyecto académico

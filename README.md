# Álgebra lineal interactiva

Laboratorio web para estudiar álgebra lineal con el libro **Álgebra lineal y sus aplicaciones** (D. C. Lay, S. R. Lay y J. J. McDonald, 5.ª ed., Pearson, 2016). Tiene una página por capítulo y en cada una herramientas interactivas para los temas de sus secciones: escribes tus propias matrices, arrastras vectores en el plano y ves cada paso de los algoritmos.

Todas las cuentas que se pueden hacer con fracciones se hacen **exactas**, como se resolverían a mano. Solo se aproxima cuando el resultado es irracional (valores propios irracionales, normas, SVD), y eso se indica con ≈.

## Cómo abrirlo

- **En tu computador:** abre `index.html` en el navegador. No hay que instalar nada ni compilar.
- **En línea:** con GitHub Pages activado (Settings → Pages → rama `main`, carpeta raíz), el sitio queda en `https://tat5umi.github.io/Algebra-lineal/`.

Las fórmulas se dibujan con [KaTeX](https://katex.org/), que se carga desde un CDN, así que hace falta conexión a internet para verlas formateadas.

## Contenido

| Capítulo | Herramientas |
|---|---|
| **1. Ecuaciones lineales** | Reducción por filas paso a paso, en modo automático (fases progresiva y regresiva) o manual (tú eliges cada operación elemental) · forma vectorial paramétrica de la solución · Gen{v₁, v₂} en el plano · independencia lineal con relación de dependencia · transformaciones lineales del plano con los ejemplos de la sección 1.9 · balanceo de ecuaciones químicas |
| **2. Álgebra de matrices** | Producto fila por columna con la entrada señalada · inversa por reducción de [A I] · teorema de la matriz invertible verificado afirmación por afirmación · factorización LU y solución de Ax = b · modelo de Leontief con la serie I + C + C² + ⋯ · coordenadas homogéneas en gráficos por computadora · Col A, Nul A, Fil A y teorema del rango |
| **3. Determinantes** | Expansión por cofactores por cualquier fila o columna · determinante por reducción por filas · regla de Cramer e inversa por la adjunta · área, orientación y transformación del círculo unitario |
| **4. Espacios vectoriales** | Independencia, bases y coordenadas en espacios de polinomios · sistemas de coordenadas en ℝ² · cambio de base con [C B] ∼ [I P] · ecuaciones en diferencias lineales · cadenas de Markov y vector de estado estable |
| **5. Valores propios** | ¿Cuándo es Ax paralelo a x? · ecuación característica exacta con multiplicidades y espacios propios · diagonalización y Aᵏ = PDᵏP⁻¹ · valores propios complejos como rotación y escala · retratos de fase discretos (5.6) y continuos (5.7) · método de las potencias y potencias inverso |
| **6. Ortogonalidad** | Producto interior y proyección en ℝ² · Gram–Schmidt exacto, factorización QR y proyección sobre un subespacio · mínimos cuadrados por ecuaciones normales · ajuste de rectas, parábolas y cúbicas con puntos arrastrables · Gram–Schmidt en espacios de polinomios (Legendre) · aproximación de Fourier |
| **7. Simétricas y SVD** | Diagonalización ortogonal y descomposición espectral exacta · formas cuadráticas, curvas de nivel y ejes principales · optimización restringida en el círculo unitario · SVD animada (Vᵀ, Σ, U) y SVD de matrices m × n con seudoinversa · análisis de componentes principales |
| **8. Geometría** | Coordenadas baricéntricas · envolvente convexa y Carathéodory · hiperplanos y separación de conjuntos · curvas de Bézier con De Casteljau |

Los menús **Ejemplos…** cargan matrices tomadas de los ejemplos del libro; cuando un ejemplo no viene del libro, se nombra por lo que muestra.

## Cómo usar las herramientas

- **Celdas de matrices:** aceptan enteros, fracciones (`3/4`) o decimales (`0.25`). Con Enter o las flechas se pasa de una celda a otra.
- **Pasos:** se recorren con ← y →, o se ven todos a la vez con «Ver todos».
- **Planos:** los puntos se arrastran con el ratón o con el dedo. El zoom se hace con Ctrl + rueda. En el ajuste de curvas, en los retratos de fase y en el capítulo 8, un clic agrega puntos.
- **Tema claro u oscuro:** se cambia con el botón ◐ de la barra superior.

## Estructura del código

```
index.html                 portada con el índice de capítulos
capitulos/cap1.html … cap8.html
assets/css/style.css       estilos (tema claro y oscuro)
assets/js/fraction.js      fracciones exactas con BigInt
assets/js/linalg.js        algoritmos: reducción por filas con pasos, inversa, LU,
                           determinantes, subespacios, polinomio característico,
                           valores propios, Gram–Schmidt, mínimos cuadrados, SVD
assets/js/ui.js            editor de matrices, reproductor de pasos, plano cartesiano
assets/js/capN.js          herramientas de cada capítulo
```

Son scripts clásicos, sin módulos, para que todo funcione abriendo los archivos directamente desde el disco.

---

Material de estudio basado en la estructura y los ejemplos del libro. Los textos de las herramientas son resúmenes propios, no reproducciones del libro.

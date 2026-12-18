/**
 * quizzes.js — Mini quiz de cada estación (3 preguntas).
 *
 * Clave = id_estacion (1 = ANG001 … 7 = ANG007).
 * Cada pregunta: { pregunta, opciones: [texto, …], correcta: índice en `opciones`, explicacion }.
 * Las opciones se mezclan en cada intento (ver prepararPreguntas), por lo que da igual
 * en qué posición escribas la correcta.
 *
 * IMPORTANTE: las estaciones 1 a 3 tienen poco texto en la app, así que sus preguntas usan
 * datos generales del Parque Angostura. Ajústalas para que coincidan con lo que dicen los
 * paneles físicos del Centro de Visitantes.
 */

export const QUIZ_ACIERTOS_MINIMOS = 2;

const quizzes = {
  /* ANG001 · Flora */
  1: [
    {
      pregunta: '¿Cuál de estas especies destaca la estación como parte de la flora nativa del entorno?',
      opciones: ['Arrayán', 'Eucalipto', 'Pino radiata', 'Álamo'],
      correcta: 0,
      explicacion: 'La estación destaca especies nativas como el arrayán y el coihue. El pino y el eucalipto son especies introducidas.',
    },
    {
      pregunta: '¿Qué significa que una especie sea «nativa»?',
      opciones: [
        'Crece de forma natural en la zona, sin haber sido traída por las personas',
        'Fue traída desde otro país para plantarla',
        'Solo crece en jardines y viveros',
        'Es una planta que no da flores',
      ],
      correcta: 0,
      explicacion: 'Una especie nativa es parte natural del ecosistema de un lugar y evolucionó allí.',
    },
    {
      pregunta: 'Colbún reforesta el entorno del embalse con árboles nativos. ¿Cuáles son algunos de ellos?',
      opciones: [
        'Quillay, maitén y ciprés',
        'Pino, eucalipto y álamo',
        'Palmera, jacarandá y plátano oriental',
        'Naranjo, limonero y olivo',
      ],
      correcta: 0,
      explicacion: 'Se han reforestado más de 150 hectáreas con árboles nativos como el quillay, el maitén y el ciprés, en terrenos antes ocupados por pinos y eucaliptos.',
    },
  ],

  /* ANG002 · Fauna */
  2: [
    {
      pregunta: '¿Cuál de estas aves aparece en las fotografías de la estación?',
      opciones: ['Loica', 'Pingüino', 'Tucán', 'Avestruz'],
      correcta: 0,
      explicacion: 'La galería de la estación muestra la garza grande, la loica, el carpinterito y las codornices.',
    },
    {
      pregunta: '¿Qué ave se reconoce por su pecho rojo intenso, más vistoso en el macho?',
      opciones: ['Loica', 'Garza grande', 'Codorniz', 'Carpinterito'],
      correcta: 0,
      explicacion: 'La loica luce un pecho rojo muy llamativo, sobre todo en la época reproductiva.',
    },
    {
      pregunta: '¿De qué se alimenta principalmente la garza grande?',
      opciones: [
        'Peces, anfibios e insectos acuáticos',
        'Frutos de los árboles',
        'Néctar de flores',
        'Carroña',
      ],
      correcta: 0,
      explicacion: 'La garza grande espera inmóvil en aguas poco profundas para capturar peces, anfibios e insectos acuáticos.',
    },
  ],

  /* ANG003 · Energía */
  3: [
    {
      pregunta: '¿Qué recurso se aprovecha en la Central Angostura para generar energía eléctrica?',
      opciones: ['El agua', 'El viento', 'El carbón', 'El sol'],
      correcta: 0,
      explicacion: 'Es una central hidroeléctrica: aprovecha la fuerza del agua para mover las turbinas.',
    },
    {
      pregunta: '¿Qué ríos aportan el agua que utiliza la Central Angostura?',
      opciones: ['Biobío y Huequecura', 'Maule y Loncomilla', 'Laja e Itata', 'Bueno y Calle-Calle'],
      correcta: 0,
      explicacion: 'La central utiliza las aguas de los ríos Huequecura y Biobío.',
    },
    {
      pregunta: 'El nivel del embalse Angostura varía solo cerca de 1 metro. ¿Qué beneficio tiene esto para la naturaleza?',
      opciones: [
        'Permite que crezca vegetación en las orillas, que sirve de refugio y alimento a las aves',
        'Hace que el embalse se vacíe cada día',
        'Evita que lleguen aves al embalse',
        'Impide que crezcan plantas en la ribera',
      ],
      correcta: 0,
      explicacion: 'Como casi no cambia de nivel, se desarrolla vegetación en la ribera, y eso favorece a las aves que lo habitan.',
    },
  ],

  /* ANG004 · Aves acuáticas (Pato real) */
  4: [
    {
      pregunta: '¿Qué rasgo permite reconocer al pato real?',
      opciones: [
        'Cara blanca y vientre blanco',
        'Pico rojo y patas azules',
        'Una cresta de plumas en la cabeza',
        'Cuello negro y pico gris',
      ],
      correcta: 0,
      explicacion: 'Se reconoce por su cara blanca, su vientre blanco y su dorso oscuro con plumas de borde claro.',
    },
    {
      pregunta: 'Según la ficha, ¿el pato real presenta dimorfismo sexual (machos y hembras distintos)?',
      opciones: [
        'No, machos y hembras se ven iguales',
        'Sí, el macho es mucho más colorido',
        'Solo durante el invierno',
        'Solo las hembras tienen la cara blanca',
      ],
      correcta: 0,
      explicacion: 'La ficha indica que el pato real no presenta dimorfismo sexual.',
    },
    {
      pregunta: '¿De qué se alimenta el pato real?',
      opciones: [
        'Vegetación acuática, pasto, semillas y algunos invertebrados',
        'Solo peces',
        'Solo carroña',
        'Néctar de flores',
      ],
      correcta: 0,
      explicacion: 'Su dieta se basa en vegetación acuática, pasto y semillas, y a veces invertebrados.',
    },
  ],

  /* ANG005 · Bosque nativo y pradera (Halcón peregrino) */
  5: [
    {
      pregunta: '¿Qué tipo de ave es el halcón peregrino?',
      opciones: [
        'Una rapaz de tamaño mediano',
        'Un ave buceadora',
        'Un colibrí',
        'Un ave corredora que no vuela',
      ],
      correcta: 0,
      explicacion: 'Es un ave rapaz de tamaño mediano, de cabeza negruzca, garganta blanca y manto gris.',
    },
    {
      pregunta: '¿Cuánto mide aproximadamente la envergadura (de punta a punta de las alas) del halcón peregrino?',
      opciones: ['100 a 110 cm', '20 a 30 cm', '3 a 4 metros', '50 a 60 cm'],
      correcta: 0,
      explicacion: 'La ficha señala una envergadura aproximada de 100 a 110 cm.',
    },
    {
      pregunta: '¿De qué se alimenta el halcón peregrino?',
      opciones: [
        'Aves menores y acuáticas; también roedores y reptiles',
        'Frutos y semillas',
        'Solo insectos',
        'Algas del embalse',
      ],
      correcta: 0,
      explicacion: 'Es un cazador: captura aves menores y acuáticas, y también roedores y reptiles.',
    },
  ],

  /* ANG006 · Pajonal, matorral y pradera (Trile) */
  6: [
    {
      pregunta: '¿Cómo es el trile macho?',
      opciones: [
        'Negro, con una zona amarilla en el hombro del ala',
        'Pardo moteado y más pequeño',
        'Blanco con una cresta',
        'Verde brillante',
      ],
      correcta: 0,
      explicacion: 'El macho es negro con una zona amarilla en el hombro del ala; la hembra es pardo variegada y más pequeña.',
    },
    {
      pregunta: '¿Dónde vive el trile?',
      opciones: [
        'En pajonales y juncales a orillas de ríos, lagos y humedales',
        'En desiertos sin agua',
        'En cuevas bajo tierra',
        'En la nieve de la alta cordillera',
      ],
      correcta: 0,
      explicacion: 'Habita pajonales y juncales a orillas de ríos, lagos, lagunas, tranques y humedales.',
    },
    {
      pregunta: '¿En qué meses se reproduce el trile, con nidos construidos en grupos entre los totorales?',
      opciones: ['Entre octubre y diciembre', 'Entre junio y agosto', 'Entre marzo y mayo', 'Solo en enero'],
      correcta: 0,
      explicacion: 'Se reproduce entre octubre y diciembre.',
    },
  ],

  /* ANG007 · Orillas de humedal y bosque nativo (Martín pescador) */
  7: [
    {
      pregunta: '¿Cómo busca alimento el martín pescador?',
      opciones: [
        'Desde posaderos cerca del agua, lanzándose a pescar',
        'Caminando por el pasto',
        'Buceando durante horas',
        'Siguiendo al ganado',
      ],
      correcta: 0,
      explicacion: 'Se posa en ramas junto al agua y se lanza en picada para capturar peces.',
    },
    {
      pregunta: '¿Dónde nidifica el martín pescador?',
      opciones: [
        'En barrancas de tierra, donde construye un túnel y una cavidad',
        'En la copa de los árboles más altos',
        'Flotando sobre el agua',
        'En nidos colgantes de totora',
      ],
      correcta: 0,
      explicacion: 'Excava un túnel en barrancas de tierra y construye una cavidad para sus huevos.',
    },
    {
      pregunta: '¿De qué se alimenta el martín pescador?',
      opciones: [
        'Peces, crustáceos, pequeños vertebrados e insectos',
        'Frutos',
        'Semillas',
        'Hojas',
      ],
      correcta: 0,
      explicacion: 'Su dieta incluye peces, crustáceos, pequeños vertebrados e insectos.',
    },
  ],
};

/** Mezcla un arreglo (Fisher-Yates). */
function mezclar(lista) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/**
 * Preguntas de una estación listas para mostrar, con las opciones en orden aleatorio.
 * Devuelve [{ pregunta, explicacion, opciones: [{ texto, correcta }] }].
 */
export function prepararPreguntas(idEstacion) {
  return (quizzes[idEstacion] ?? []).map((p) => ({
    pregunta: p.pregunta,
    explicacion: p.explicacion,
    opciones: mezclar(p.opciones.map((texto, i) => ({ texto, correcta: i === p.correcta }))),
  }));
}

export function tieneQuiz(idEstacion) {
  return (quizzes[idEstacion]?.length ?? 0) > 0;
}

export default quizzes;

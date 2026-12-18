/**
 * stations.js — Catálogo de estaciones y contenidos educativos de AngosturaPASS.
 *
 * ANG001–ANG003 corresponden al catálogo inicial del prototipo.
 * ANG004–ANG007 son estaciones temáticas propuestas a partir de las fichas
 * educativas aportadas para el proyecto. Sus códigos QR y ubicación física
 * deben validarse con el Centro antes de producir señalética definitiva.
 */

import garzaGrande from '../assets/estaciones/garza-grande.webp';
import loica from '../assets/estaciones/loica.webp';
import carpinteritoHembra from '../assets/estaciones/carpinterito-hembra.webp';
import codornices from '../assets/estaciones/codornices.webp';

const stations = [
  {
    id: 1,
    id_estacion: 1,
    codigo: 'ANG001',
    nombre: 'Estación Flora',
    categoria: 'Flora',
    subcategoria: 'Flora del entorno',
    emoji: '🌿',
    colorBg: '#e8f5e9',
    colorText: '#2e7d32',
    descripcion:
      'En esta estación el visitante podrá conocer distintas especies vegetales presentes en el entorno del Centro de Visitantes Angostura. El material inicial destaca especies nativas como el arrayán, el coihue y diversas plantas arbustivas.',
  },
  {
    id: 2,
    id_estacion: 2,
    codigo: 'ANG002',
    nombre: 'Estación Fauna',
    categoria: 'Fauna',
    subcategoria: 'Fauna del entorno',
    emoji: '🦅',
    colorBg: '#e3f2fd',
    colorText: '#1565c0',
    descripcion:
      'Esta estación funciona como una introducción a la diversidad de aves y otros animales asociados a los ambientes del entorno. Las estaciones temáticas siguientes profundizan en especies y hábitats descritos en las fichas educativas del proyecto.',
    galeria: [
      { src: garzaGrande, titulo: 'Garza grande', alt: 'Fotografía aportada al proyecto, identificada como garza grande.' },
      { src: loica, titulo: 'Loica', alt: 'Fotografía aportada al proyecto, identificada como loica.' },
      { src: carpinteritoHembra, titulo: 'Carpinterito hembra', alt: 'Fotografía aportada al proyecto, identificada como carpinterito hembra.' },
      { src: codornices, titulo: 'Codornices', alt: 'Fotografía aportada al proyecto, identificada como codornices.' },
    ],
  },
  {
    id: 3,
    id_estacion: 3,
    codigo: 'ANG003',
    nombre: 'Estación Energía',
    categoria: 'Energía',
    subcategoria: 'Energía hidroeléctrica',
    emoji: '⚡',
    colorBg: '#fff3e0',
    colorText: '#e65100',
    descripcion:
      'Esta estación entrega información relacionada con la generación de energía hidroeléctrica en la Central Angostura. Explica cómo se aprovecha el agua para producir energía eléctrica y la importancia de este proceso.',
  },
  {
    id: 4,
    id_estacion: 4,
    codigo: 'ANG004',
    nombre: 'Estación Aves acuáticas',
    categoria: 'Fauna',
    subcategoria: 'Aves acuáticas',
    emoji: '🦆',
    colorBg: '#e3f2fd',
    colorText: '#1565c0',
    estadoCatalogo: 'propuesta',
    descripcion:
      'Los humedales y cuerpos de agua ofrecen hábitat a distintas aves. Esta ficha presenta al Pato Real, una especie que utiliza humedales permanentes o temporales y también puede encontrarse en marismas, bahías y lagunas cordilleranas.',
    ficha: {
      nombreComun: 'Pato Real',
      nombreCientifico: 'Anas sibilatrix',
      caracteristicas:
        'Ave de tamaño mediano, con colores negros tornasolados, verdes y púrpuras. Se reconoce por su cara blanca, vientre blanco y dorso oscuro con plumas de borde claro. La ficha indica que no presenta dimorfismo sexual.',
      habitat:
        'Humedales permanentes o temporales, marismas, bahías y lagunas cordilleranas.',
      alimentacion:
        'Vegetación acuática, pasto, semillas y algunos invertebrados.',
      presenciaLocal:
        'La ficha educativa señala que es posible observarlo en el área de Ensenada, sector PMP y Forestación de Riberas del Embalse Angostura.',
      fuenteContenido: 'Ficha Aves acuáticas.pdf',
    },
  },
  {
    id: 5,
    id_estacion: 5,
    codigo: 'ANG005',
    nombre: 'Estación Bosque nativo y pradera',
    categoria: 'Fauna',
    subcategoria: 'Bosque nativo y pradera',
    emoji: '🪶',
    colorBg: '#e3f2fd',
    colorText: '#1565c0',
    estadoCatalogo: 'propuesta',
    descripcion:
      'Esta ficha aborda aves asociadas a ambientes abiertos y áreas arbustivas. La especie destacada es el Halcón Peregrino, un ave rapaz que puede observarse ocasionalmente en el sector de Ensenada del Embalse Angostura.',
    ficha: {
      nombreComun: 'Halcón Peregrino',
      nombreCientifico: 'Falco peregrinus',
      caracteristicas:
        'Ave rapaz de tamaño mediano, con una envergadura alar aproximada de 100 a 110 cm. Presenta cabeza negruzca, garganta y cuello delanteros blancos, manto superior gris y alas oscuras.',
      habitat:
        'En Chile se distribuye desde Arica hasta Tierra del Fuego y desde el nivel del mar hasta los 3.000 m s. n. m. Habita áreas arbustivas abiertas y es más abundante hacia la zona sur-austral.',
      alimentacion:
        'Aves menores y acuáticas; también incluye roedores y reptiles.',
      presenciaLocal:
        'La ficha indica que puede observarse de manera ocasional en el sector de Ensenada del Embalse Angostura.',
      estadoConservacion: 'Preocupación menor (según la ficha educativa entregada).',
      fuenteContenido: 'Ficha Aves de Bosque Nativo y Pradera.pdf',
    },
  },
  {
    id: 6,
    id_estacion: 6,
    codigo: 'ANG006',
    nombre: 'Estación Pajonal, matorral y pradera',
    categoria: 'Fauna',
    subcategoria: 'Pajonal, matorral y pradera',
    emoji: '🌾',
    colorBg: '#e3f2fd',
    colorText: '#1565c0',
    estadoCatalogo: 'propuesta',
    descripcion:
      'Esta ficha presenta aves que utilizan pajonales y juncales próximos a ríos, lagos, lagunas y humedales. La especie destacada es el Trile, que se alimenta principalmente de insectos y también de semillas.',
    ficha: {
      nombreComun: 'Trile',
      nombreCientifico: 'Agelasticus thilius',
      caracteristicas:
        'Ave pequeña con marcado dimorfismo sexual. El macho presenta plumaje negro y una zona amarilla en el hombro del ala; la hembra posee plumaje pardo variegado y es de menor tamaño.',
      habitat:
        'Pajonales y juncales a orillas de ríos, lagos, lagunas, tranques y humedales.',
      alimentacion: 'Principalmente insectos y también semillas.',
      presenciaLocal:
        'La ficha señala que es posible observarlo en el área de Ensenada, sector PMP y Forestación de Riberas del Embalse Angostura.',
      datoAdicional:
        'La ficha describe su reproducción entre octubre y diciembre, con nidos construidos en grupos entre los totorales.',
      fuenteContenido: 'Ficha Aves de Pajonal con Matorral y Pradera.pdf',
    },
  },
  {
    id: 7,
    id_estacion: 7,
    codigo: 'ANG007',
    nombre: 'Estación Orillas de humedal y bosque nativo',
    categoria: 'Fauna',
    subcategoria: 'Orillas de humedal y bosque nativo',
    emoji: '🐟',
    colorBg: '#e3f2fd',
    colorText: '#1565c0',
    estadoCatalogo: 'propuesta',
    descripcion:
      'Esta ficha aborda aves que utilizan ríos, arroyos, bahías y cuerpos de agua con zonas arboladas. La especie destacada es el Martín Pescador, que busca alimento desde posaderos próximos al agua.',
    ficha: {
      nombreComun: 'Martín Pescador',
      nombreCientifico: 'Megaceryle torquata',
      caracteristicas:
        'Ave de tamaño mediano, reconocible por su cabeza grande gris azulada, una cresta de plumas y partes inferiores de color rufo-castaño. La ficha describe diferencias de plumaje entre hembra y macho.',
      habitat:
        'Ríos, arroyos, bahías, canales marinos interiores y cuerpos de agua con zonas arboladas.',
      alimentacion: 'Peces, crustáceos, pequeños vertebrados e insectos.',
      presenciaLocal:
        'La ficha indica que es posible observarlo en el área de Ensenada, sector PMP y Forestación de Riberas del Embalse Angostura.',
      datoAdicional:
        'La ficha describe que nidifica en barrancas de tierra, donde construye un túnel y una cavidad para sus huevos.',
      fuenteContenido: 'Ficha Aves de orilla de Humedal y Bosque Nativo.pdf',
    },
  },
];

export default stations;

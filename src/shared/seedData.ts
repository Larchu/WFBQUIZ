import type { HallOfFameEntry, QuizQuestion, Team, YouTubeSong } from './types.ts';

export const DEFAULT_TEAMS: Team[] = [
  {
    id: 'team_faro',
    name: 'Faro Fisterra',
    color: '#F5A524',
    emblem: '☀',
    score: 0,
    streak: 0,
    correctCount: 0,
    reactionSamples: [],
    avgReactionMs: null,
    locked: false,
  },
  {
    id: 'team_atlantico',
    name: 'Atlántico',
    color: '#2EC4B6',
    emblem: '〰',
    score: 0,
    streak: 0,
    correctCount: 0,
    reactionSamples: [],
    avgReactionMs: null,
    locked: false,
  },
];

export const SEED_QUESTIONS: QuizQuestion[] = [
  // --- WORLD FAMILY BAR (1..6) ---
  {
    id: 'q_wfb_1',
    category: 'WORLD_FAMILY_BAR',
    difficulty: 1,
    correctIndex: 1,
    translations: {
      de: {
        prompt: 'In welcher Straße in Fisterra befindet sich die World Family Bar?',
        options: ['Rúa Real 12', 'Avenida da Coruña 63', 'Paseo da Ribeira 8', 'Camiño do Faro 101'],
        fact: 'Die World Family Bar empfängt Pilger und Einheimische in der Avenida da Coruña 63 im Herzen von Fisterra.',
      },
      en: {
        prompt: 'On which street in Fisterra is the World Family Bar located?',
        options: ['Rúa Real 12', 'Avenida da Coruña 63', 'Paseo da Ribeira 8', 'Camiño do Faro 101'],
        fact: 'World Family Bar welcomes pilgrims and locals right at Avenida da Coruña 63 in Fisterra.',
      },
      es: {
        prompt: '¿En qué calle de Fisterra se encuentra el World Family Bar?',
        options: ['Rúa Real 12', 'Avenida da Coruña 63', 'Paseo da Ribeira 8', 'Camiño do Faro 101'],
        fact: 'El World Family Bar recibe a peregrinos y vecinos en la Avenida da Coruña 63, en pleno Fisterra.',
      },
    },
  },
  {
    id: 'q_wfb_2',
    category: 'WORLD_FAMILY_BAR',
    difficulty: 3,
    correctIndex: 0,
    translations: {
      de: {
        prompt: 'Unter welchem liebevollen Beinamen ist die Rückkehr und Geschichte der World Family Bar vielen Gästen bekannt?',
        options: ['El Regreso', 'La Tormenta', 'Casa Blanca', 'O Barco Novo'],
        fact: '„El Regreso“ steht für das Wiederkommen — so wie viele Pilger nach Fisterra und in die World Family Bar zurückkehren.',
      },
      en: {
        prompt: 'Under what memorable name is the spirit of return at World Family Bar known to many regulars?',
        options: ['El Regreso', 'La Tormenta', 'Casa Blanca', 'O Barco Novo'],
        fact: '“El Regreso” means “The Return” — just like pilgrims who keep finding their way back to Fisterra.',
      },
      es: {
        prompt: '¿Con qué entrañable nombre conocen muchos clientes habituales la historia y vuelta del World Family Bar?',
        options: ['El Regreso', 'La Tormenta', 'Casa Blanca', 'O Barco Novo'],
        fact: '«El Regreso» simboliza volver a casa, igual que tantos peregrinos regresan a Fisterra.',
      },
    },
  },
  {
    id: 'q_wfb_3',
    category: 'WORLD_FAMILY_BAR',
    difficulty: 5,
    correctIndex: 2,
    translations: {
      de: {
        prompt: 'Woher stammt der fangfrische Fisch, der in Fisterra und der Bar-Küche verarbeitet wird?',
        options: ['Aus einem Binnensee in Lugo', 'Direkt per Flug aus Madrid', 'Von der Fisterra-Lonja (Fischbörse)', 'Aus einer Zucht in León'],
        fact: 'Die Lonja de Fisterra am Hafen ist eine der bekanntesten touristischen Fischauktionen Galiciens.',
      },
      en: {
        prompt: 'Where does the fresh daily catch served in Fisterra’s kitchen come from?',
        options: ['An inland lake in Lugo', 'Flown in from Madrid', 'The Fisterra Lonja (fish auction)', 'A farm in León'],
        fact: 'The Lonja de Fisterra right down by the harbour is Galicia’s famed daily coastal fish auction.',
      },
      es: {
        prompt: '¿De dónde procede el pescado fresco del día que se disfruta en Fisterra y en el bar?',
        options: ['De un lago interior de Lugo', 'Traído en avión desde Madrid', 'De la Lonja de Fisterra', 'De un criadero en León'],
        fact: 'La Lonja de Fisterra, junto al puerto, es una de las lonjas pesqueras más emblemáticas de Galicia.',
      },
    },
  },
  {
    id: 'q_wfb_4',
    category: 'WORLD_FAMILY_BAR',
    difficulty: 7,
    correctIndex: 3,
    translations: {
      de: {
        prompt: 'Welche kulinarische Kombination zeichnet die World Family Bar besonders für internationale Pilger aus?',
        options: ['Nur Tiefkühlpizza', 'Ausschließlich Steaks', 'Reines Sushi-Band', 'Vegane/vegetarische Küche & frischer Fisch'],
        fact: 'Hier sitzen vegane Pilger, Vegetarier und Liebhaber frischer Atlantik-Küche gemütlich an einem Tisch.',
      },
      en: {
        prompt: 'Which culinary combination makes World Family Bar a favourite for international pilgrims?',
        options: ['Frozen pizza only', 'Steakhouse only', 'Conveyor-belt sushi only', 'Vegan/vegetarian dishes & fresh local fish'],
        fact: 'Vegan hikers, vegetarians, and Atlantic seafood lovers all share the same colourful table here.',
      },
      es: {
        prompt: '¿Qué combinación culinaria hace especial al World Family Bar para peregrinos de todo el mundo?',
        options: ['Solo pizza congelada', 'Únicamente chuletones', 'Cinta de sushi', 'Cocina vegana/vegetariana y pescado fresco'],
        fact: 'Aquí comparten mesa peregrinos veganos, vegetarianos y amantes del pescado fresco del Atlántico.',
      },
    },
  },
  {
    id: 'q_wfb_5',
    category: 'WORLD_FAMILY_BAR',
    difficulty: 10,
    correctIndex: 1,
    translations: {
      de: {
        prompt: 'Was prägt die Abende und das Interieur der World Family Bar am meisten?',
        options: ['Sterile Bürowände & Stille', 'Boho-Kunst-Deko, Live-Musik & Open-Mic-Jams', 'Kasino-Automaten & Neon-Röhren', 'Fußballstadion-Flutlicht'],
        fact: 'Treibholz, handgemachte Boho-Kunst, Gitarren und spontane Open-Mic-Sessions machen jede Nacht einzigartig.',
      },
      en: {
        prompt: 'What defines the atmosphere and nights inside World Family Bar most closely?',
        options: ['Sterile office walls & silence', 'Boho art decor, live music & open-mic jams', 'Casino slot machines', 'Stadium floodlights'],
        fact: 'Driftwood, handmade boho artwork, warm lighting, and spontaneous open-mic jams define every evening.',
      },
      es: {
        prompt: '¿Qué define mejor el ambiente y las noches del World Family Bar?',
        options: ['Paredes de oficina y silencio', 'Decoración boho artística, música en vivo y jams', 'Máquinas tragaperras', 'Focos de estadio'],
        fact: 'Arte boho, madera a la deriva, guitarras y sesiones espontáneas de micro abierto hacen única cada noche.',
      },
    },
  },
  {
    id: 'q_wfb_6',
    category: 'WORLD_FAMILY_BAR',
    difficulty: 12,
    correctIndex: 2,
    translations: {
      de: {
        prompt: 'Was bedeutet das WLAN-Passwort der Bar („buscamadera“) wörtlich auf Deutsch?',
        options: ['Wellenreiter', 'Sternensucher', 'Holzsucher (Treibholz-Sucher)', 'Musikfreund'],
        fact: '„Buscar“ (suchen) + „madera“ (Holz) — eine Hommage an die gesammelten Treibholz-Kunstwerke der Atlantikküste!',
      },
      en: {
        prompt: 'What does the bar Wi-Fi password “buscamadera” literally translate to in English?',
        options: ['Wave rider', 'Star seeker', 'Wood seeker (driftwood hunter)', 'Music lover'],
        fact: '“Buscar” (to seek) + “madera” (wood) — a nod to the Atlantic driftwood art found around Fisterra.',
      },
      es: {
        prompt: '¿Qué evoca literalmente la contraseña Wi-Fi del bar («buscamadera»)?',
        options: ['Jinete de olas', 'Buscador de estrellas', 'Quien busca madera (a la deriva)', 'Amante del café'],
        fact: 'Un guiño a la búsqueda de madera a la deriva por las playas de la Costa da Morte para crear arte.',
      },
    },
  },

  // --- FISTERRA / FINIS TERRAE (7..12) ---
  {
    id: 'q_fis_1',
    category: 'FISTERRA',
    difficulty: 2,
    correctIndex: 0,
    translations: {
      de: {
        prompt: 'Welche Kilometerzahl steht auf dem berühmten Pilger-Meilenstein am Kap Fisterra?',
        options: ['0,00 km', '10,00 km', '99,9 km', '777 km'],
        fact: 'Der 0,00-km-Stein vor dem Leuchtturm markiert für viele Pilger das symbolische Ziel am Atlantik.',
      },
      en: {
        prompt: 'What distance is carved into the famous pilgrim milestone at Cape Fisterra?',
        options: ['0.00 km', '10.00 km', '99.9 km', '777 km'],
        fact: 'The 0.00 km stone beside the lighthouse marks the symbolic end of the pilgrimage overlooking the Atlantic.',
      },
      es: {
        prompt: '¿Qué cifra figura en el famoso mojón del peregrino junto al Faro de Fisterra?',
        options: ['0,00 km', '10,00 km', '99,9 km', '777 km'],
        fact: 'El hito del kilómetro 0,00 marca el final simbólico del camino frente al océano Atlántico.',
      },
    },
  },
  {
    id: 'q_fis_2',
    category: 'FISTERRA',
    difficulty: 4,
    correctIndex: 2,
    translations: {
      de: {
        prompt: 'Wie heißt der lange, weiße Sandstrand, über den Pilger kurz vor Fisterra oft barfuß einlaufen?',
        options: ['Playa de la Concha', 'Praia das Catedrais', 'Praia da Langosteira', 'Playa de Bolonia'],
        fact: 'Die rund 2 km lange Praia da Langosteira empfängt ankommende Pilger mit ruhigem, kristallklarem Wasser.',
      },
      en: {
        prompt: 'What is the name of the long white beach where arriving pilgrims often walk barefoot into Fisterra?',
        options: ['Playa de la Concha', 'Praia das Catedrais', 'Praia da Langosteira', 'Playa de Bolonia'],
        fact: 'Stretching roughly 2 km, Praia da Langosteira greets arriving walkers with sheltered turquoise waters.',
      },
      es: {
        prompt: '¿Cómo se llama la larga playa de arena blanca por la que muchos peregrinos entran descalzos en Fisterra?',
        options: ['Playa de la Concha', 'Praia das Catedrais', 'Praia da Langosteira', 'Playa de Bolonia'],
        fact: 'Con casi 2 km de longitud, la Praia da Langosteira da la bienvenida a quienes llegan a Fisterra.',
      },
    },
  },
  {
    id: 'q_fis_3',
    category: 'FISTERRA',
    difficulty: 6,
    correctIndex: 1,
    translations: {
      de: {
        prompt: 'Wie heißt die offizielle Pilgerurkunde, die man nach dem Marsch von Santiago nach Fisterra erhält?',
        options: ['Atlantica', 'Fisterrana', 'Galiciana', 'Muxiana'],
        fact: 'Die Fisterrana wurde 1997 von der Gemeinde Fisterra eingeführt; wer nach Muxía weitergeht, erhält dort die Muxiana.',
      },
      en: {
        prompt: 'What is the name of the official pilgrim certificate awarded in Fisterra after walking from Santiago?',
        options: ['Atlantica', 'Fisterrana', 'Galiciana', 'Muxiana'],
        fact: 'Introduced in 1997 by the town of Fisterra; continuing onward to Muxía earns the Muxiana.',
      },
      es: {
        prompt: '¿Cómo se llama el certificado oficial que reciben los peregrinos al llegar a Fisterra desde Santiago?',
        options: ['Atlántica', 'Fisterrana', 'Galiciana', 'Muxiana'],
        fact: 'La Fisterrana se otorga desde 1997; quienes continúan hasta Muxía reciben además la Muxiana.',
      },
    },
  },
  {
    id: 'q_fis_4',
    category: 'FISTERRA',
    difficulty: 8,
    correctIndex: 3,
    translations: {
      de: {
        prompt: 'Welche bekannte romanisch-gotische Kirche steht am Weg hinauf zum Kap Fisterra und beherbergt den Santo Cristo?',
        options: ['Catedral de Tui', 'San Martiño Pinario', 'Santa Eulalia de Bóveda', 'Igrexa de Santa María das Areas'],
        fact: 'Die Igrexa de Santa María das Areas stammt aus dem 12. Jahrhundert und bewahrt den legendären Santo Cristo de Fisterra.',
      },
      en: {
        prompt: 'Which historic church stands along the climb to Cape Fisterra and houses the Santo Cristo de Fisterra?',
        options: ['Catedral de Tui', 'San Martiño Pinario', 'Santa Eulalia de Bóveda', 'Igrexa de Santa María das Areas'],
        fact: 'Dating back to the 12th century, Santa María das Areas safeguards the revered Santo Cristo de Fisterra.',
      },
      es: {
        prompt: '¿Qué histórica iglesia se encuentra subiendo hacia el cabo y guarda el Santo Cristo de Fisterra?',
        options: ['Catedral de Tui', 'San Martiño Pinario', 'Santa Eulalia de Bóveda', 'Igrexa de Santa María das Areas'],
        fact: 'Originaria del siglo XII, la Igrexa de Santa María das Areas custodia el famoso Santo Cristo de Fisterra.',
      },
    },
  },
  {
    id: 'q_fis_5',
    category: 'FISTERRA',
    difficulty: 11,
    correctIndex: 0,
    translations: {
      de: {
        prompt: 'In welchem Jahr wurde der achteckige Leuchtturm von Cabo Fisterra (Faro de Fisterra) in Betrieb genommen?',
        options: ['1853', '1712', '1928', '1965'],
        fact: 'Der 17 m hohe Granitturm thront 138 m über dem Meer und warnt seit 1853 Schiffe an der Costa da Morte.',
      },
      en: {
        prompt: 'In what year was the octagonal Cabo Fisterra lighthouse first built and lit?',
        options: ['1853', '1712', '1928', '1965'],
        fact: 'The 17 m granite tower stands 138 m above the ocean, guiding ships past the Costa da Morte since 1853.',
      },
      es: {
        prompt: '¿En qué año se construyó el faro octogonal de Cabo Fisterra?',
        options: ['1853', '1712', '1928', '1965'],
        fact: 'Su torre octogonal de granito de 17 m se alza a 138 m sobre el nivel del mar desde 1853.',
      },
    },
  },
  {
    id: 'q_fis_6',
    category: 'FISTERRA',
    difficulty: 14,
    correctIndex: 2,
    translations: {
      de: {
        prompt: 'Welches alte römische Sonnenheiligtum soll der Legende nach auf dem Vorgebirge von Fisterra gestanden haben?',
        options: ['Templum Neptuni', 'Forum Atlanticum', 'Ara Solis', 'Turris Augusti'],
        fact: '„Ara Solis“ (Altar der Sonne) — schon die Römer glaubten, hier versinke die Sonne zischend am Ende der bekannten Welt.',
      },
      en: {
        prompt: 'What legendary ancient altar to the sun is said to have stood on the headland of Finis Terrae?',
        options: ['Templum Neptuni', 'Forum Atlanticum', 'Ara Solis', 'Turris Augusti'],
        fact: '“Ara Solis” (Altar of the Sun) reflects ancient awe at watching the sun dip into the Atlantic at the edge of the known world.',
      },
      es: {
        prompt: '¿Cómo se llamaba el legendario altar dedicado al sol situado en el promontorio de Finis Terrae?',
        options: ['Templum Neptuni', 'Forum Atlanticum', 'Ara Solis', 'Turris Augusti'],
        fact: 'El Ara Solis (Altar del Sol) inspiró el asombro de las legiones romanas al ver ponerse el sol en el océano.',
      },
    },
  },

  // --- DIE CAMINOS (13..18) ---
  {
    id: 'q_cam_1',
    category: 'CAMINOS',
    difficulty: 2,
    correctIndex: 1,
    translations: {
      de: {
        prompt: 'Welche Farbe haben die weltberühmten Wegweiser-Pfeile auf dem Jakobsweg?',
        options: ['Rot', 'Gelb', 'Violett', 'Weiß'],
        fact: 'Der Pfarrer Elías Valiña aus O Cebreiro begann in den 1980er-Jahren mit gelber Straßenfarbe, die Route zu markieren.',
      },
      en: {
        prompt: 'What colour are the iconic painted waymarking arrows along the Camino de Santiago?',
        options: ['Red', 'Yellow', 'Purple', 'White'],
        fact: 'Father Elías Valiña of O Cebreiro pioneered the yellow arrows in the 1980s using leftover road paint.',
      },
      es: {
        prompt: '¿De qué color son las icónicas flechas pintadas que guían el Camino de Santiago?',
        options: ['Rojas', 'Amarillas', 'Moradas', 'Blancas'],
        fact: 'El párroco Elías Valiña de O Cebreiro popularizó las flechas amarillas en los años 80.',
      },
    },
  },
  {
    id: 'q_cam_2',
    category: 'CAMINOS',
    difficulty: 4,
    correctIndex: 0,
    translations: {
      de: {
        prompt: 'Wie heißt die Jakobsmuschel — das Symbol aller Pilger — auf Spanisch und Galicisch?',
        options: ['Vieira', 'Estrella', 'Perla', 'Concha Negra'],
        fact: 'Die Rillen der Vieira laufen an einem Punkt zusammen — genau wie alle Camino-Wege nach Santiago und Fisterra.',
      },
      en: {
        prompt: 'What is the scallop shell — symbol of the Camino — called in Galician and Spanish?',
        options: ['Vieira', 'Estrella', 'Perla', 'Concha Negra'],
        fact: 'The grooves of the vieira converge at one point, symbolizing routes from all over Europe meeting in Galicia.',
      },
      es: {
        prompt: '¿Qué nombre recibe la concha símbolo de los peregrinos en gallego y español?',
        options: ['Vieira', 'Estrella', 'Perla', 'Ostra'],
        fact: 'Los surcos de la vieira convergen en un solo punto, como todos los caminos hacia Galicia.',
      },
    },
  },
  {
    id: 'q_cam_3',
    category: 'CAMINOS',
    difficulty: 6,
    correctIndex: 2,
    translations: {
      de: {
        prompt: 'Mindestens wie viele Kilometer müssen Fußpilger für die offizielle Compostela-Urkunde in Santiago zurücklegen?',
        options: ['25 km', '50 km', '100 km', '250 km'],
        fact: 'Zu Fuß oder zu Pferd sind es mindestens 100 km (mit dem Fahrrad 200 km) mit zwei Stempeln pro Tag in Galicien.',
      },
      en: {
        prompt: 'At least how many kilometres must walkers complete to receive the official Compostela certificate?',
        options: ['25 km', '50 km', '100 km', '250 km'],
        fact: 'Walking requires the final 100 km (200 km by bicycle) with at least two daily stamps in the Credencial.',
      },
      es: {
        prompt: '¿Cuál es la distancia mínima a pie para obtener la Compostela oficial en Santiago?',
        options: ['25 km', '50 km', '100 km', '250 km'],
        fact: 'A pie o a caballo se requieren los últimos 100 km (200 km en bicicleta) sellando la credencial.',
      },
    },
  },
  {
    id: 'q_cam_4',
    category: 'CAMINOS',
    difficulty: 9,
    correctIndex: 3,
    translations: {
      de: {
        prompt: 'Welcher Jakobsweg gilt als der älteste dokumentierte Pilgerweg nach Santiago (begonnen von König Alfons II. in Oviedo)?',
        options: ['Camino Inglés', 'Camino Portugués', 'Camino Francés', 'Camino Primitivo'],
        fact: 'Im 9. Jahrhundert pilgerte König Alfons II. von Asturien von Oviedo aus über die Berge auf dem Camino Primitivo.',
      },
      en: {
        prompt: 'Which Camino route is considered the oldest recorded pilgrimage path, first walked from Oviedo by King Alfonso II?',
        options: ['Camino Inglés', 'Camino Portugués', 'Camino Francés', 'Camino Primitivo'],
        fact: 'In the 9th century, King Alfonso II of Asturias crossed the mountains from Oviedo along the Camino Primitivo.',
      },
      es: {
        prompt: '¿Qué ruta jacobea se considera la más antigua documentada, iniciada desde Oviedo por Alfonso II?',
        options: ['Camino Inglés', 'Camino Portugués', 'Camino Francés', 'Camino Primitivo'],
        fact: 'En el siglo IX, el rey Alfonso II el Casto partió desde Oviedo dando origen al Camino Primitivo.',
      },
    },
  },
  {
    id: 'q_cam_5',
    category: 'CAMINOS',
    difficulty: 13,
    correctIndex: 1,
    translations: {
      de: {
        prompt: 'Welche rund 1.000 km lange historische Route führt von Sevilla im Süden Spaniens bis nach Galicien?',
        options: ['Camino del Norte', 'Vía de la Plata', 'Camino de Invierno', 'Camino Catalán'],
        fact: 'Die Vía de la Plata folgt einer alten römischen Handelsstraße durch Andalusien, Extremadura und Kastilien.',
      },
      en: {
        prompt: 'Which historic ~1,000 km route leads north from Seville in southern Spain toward Galicia?',
        options: ['Camino del Norte', 'Vía de la Plata', 'Camino de Invierno', 'Camino Catalán'],
        fact: 'The Vía de la Plata follows an ancient Roman road through Andalusia, Extremadura, and Castile.',
      },
      es: {
        prompt: '¿Qué ruta histórica de unos 1.000 km sube desde Sevilla hacia Galicia?',
        options: ['Camino del Norte', 'Vía de la Plata', 'Camino de Invierno', 'Camino Catalán'],
        fact: 'La Vía de la Plata sigue antiguas calzadas romanas por Andalucía, Extremadura y Castilla y León.',
      },
    },
  },
  {
    id: 'q_cam_6',
    category: 'CAMINOS',
    difficulty: 15,
    correctIndex: 0,
    translations: {
      de: {
        prompt: 'Wie weit ist der direkte Weg von Santiago de Compostela bis zum Kap Fisterra ungefähr?',
        options: ['ca. 89 km', 'ca. 35 km', 'ca. 162 km', 'ca. 215 km'],
        fact: 'Die meisten Pilger wandern die rund 89 km von Santiago über Negreira, Olveiroa und Cee in 3 bis 4 Tagen bis ans Kap!',
      },
      en: {
        prompt: 'Roughly how far is the Camino from Santiago de Compostela to Cape Fisterra?',
        options: ['approx. 89 km', 'approx. 35 km', 'approx. 162 km', 'approx. 215 km'],
        fact: 'Most pilgrims walk the ~89 km via Negreira, Olveiroa, and Cee in 3 to 4 unforgettable days.',
      },
      es: {
        prompt: '¿Qué distancia aproximada hay a pie desde Santiago de Compostela hasta el Cabo Fisterra?',
        options: ['unos 89 km', 'unos 35 km', 'unos 162 km', 'unos 215 km'],
        fact: 'La mayoría de los peregrinos recorren los ~89 km por Negreira, Olveiroa y Cee en 3 o 4 etapas.',
      },
    },
  },
];

export const SEED_SONGS: YouTubeSong[] = [
  {
    id: 'song_rick_astley',
    youtubeId: 'dQw4w9WgXcQ',
    title: 'Never Gonna Give You Up',
    artist: 'Rick Astley',
    year: 1987,
    genre: '80s Pop / Dance',
    startSeconds: 18,
    clipSeconds: 35,
    riffPreset: 0,
    hint: {
      de: 'Weltberühmter 80er-Dance-Pop-Hit mit Kultstatus — sofort erkennbares Drum-Intro!',
      en: 'World-famous 1987 dance-pop anthem with an unmistakable drum intro!',
      es: 'Famosísimo éxito dance-pop de 1987 con una intro de batería inconfundible.',
    },
  },
  {
    id: 'song_queen_bohemian',
    youtubeId: 'fJ9rUzIMcZQ',
    title: 'Bohemian Rhapsody',
    artist: 'Queen',
    year: 1975,
    genre: 'Classic Rock',
    startSeconds: 55,
    clipSeconds: 35,
    riffPreset: 0,
    hint: {
      de: 'Legendäre britische Rock-Oper aus den 70ern — „Mama, just killed a man…“',
      en: 'Legendary 1970s British rock opera — everyone sings along!',
      es: 'Mítica ópera rock británica de los 70 que canta todo el bar.',
    },
  },
  {
    id: 'song_manu_chao',
    youtubeId: 'rs6Y4kZ8qtw',
    title: 'Me Gustas Tú',
    artist: 'Manu Chao',
    year: 2001,
    genre: 'Latin / Boho',
    startSeconds: 18,
    clipSeconds: 35,
    riffPreset: 1,
    hint: {
      de: 'Absoluter Pilger- & Bar-Klassiker auf Spanisch und Französisch.',
      en: 'Ultimate pilgrim bar anthem blending Spanish and French lyrics.',
      es: 'Clásico absoluto de bar y peregrinos en español y francés.',
    },
  },
  {
    id: 'song_bob_marley',
    youtubeId: 'HNBCVM4KbUM',
    title: 'Three Little Birds',
    artist: 'Bob Marley & The Wailers',
    year: 1977,
    genre: 'Reggae',
    startSeconds: 20,
    clipSeconds: 35,
    riffPreset: 2,
    hint: {
      de: 'Sonnenuntergangs-Reggae aus Jamaika: „Don’t worry about a thing…“',
      en: 'Sunset reggae from Jamaica — every little thing is gonna be alright.',
      es: 'Reggae de atardecer desde Jamaica: todo va a salir bien.',
    },
  },
  {
    id: 'song_journey_dont_stop',
    youtubeId: '1k8craCGpgs',
    title: "Don't Stop Believin'",
    artist: 'Journey',
    year: 1981,
    genre: 'Arena Rock',
    startSeconds: 16,
    clipSeconds: 35,
    riffPreset: 3,
    hint: {
      de: 'Unverkennbares 80er-Piano-Intro und weltberühmter Bar-Mitsing-Refrain.',
      en: 'Unmistakable 1980s piano intro and iconic late-night singalong.',
      es: 'Piano inconfundible de los 80 y coro mítico para cantar a pleno pulmón.',
    },
  },
  {
    id: 'song_gipsy_kings',
    youtubeId: '7qbEt_lSib4',
    title: 'Bamboléo',
    artist: 'Gipsy Kings',
    year: 1987,
    genre: 'Rumba Flamenca',
    startSeconds: 28,
    clipSeconds: 35,
    riffPreset: 4,
    hint: {
      de: 'Feurige Rumba-Gitarren — ab dem ersten Akkord tanzt die ganze Bar.',
      en: 'Fiery rumba flamenca guitars that get the whole room moving.',
      es: 'Guitarras de rumba flamenca que ponen a bailar a toda la sala.',
    },
  },
  {
    id: 'song_fleetwood_dreams',
    youtubeId: 'mrZRURcb1cM',
    title: 'Dreams',
    artist: 'Fleetwood Mac',
    year: 1977,
    genre: 'Soft Rock',
    startSeconds: 24,
    clipSeconds: 35,
    riffPreset: 5,
    hint: {
      de: 'Hypnotischer Zwei-Akkord-Groove vom Album „Rumours“.',
      en: 'Hypnotic two-chord groove from the iconic 1977 album Rumours.',
      es: 'Ritmo hipnótico de dos acordes del legendario álbum Rumours.',
    },
  },
  {
    id: 'song_aha_take_on_me',
    youtubeId: 'djV11Xbc914',
    title: 'Take On Me',
    artist: 'a-ha',
    year: 1985,
    genre: 'Synth-Pop',
    startSeconds: 18,
    clipSeconds: 35,
    riffPreset: 0,
    hint: {
      de: 'Norwegischer 80er-Synthie-Ohrwurm mit gezeichnetem Kult-Musikvideo.',
      en: 'Norwegian 80s synth-pop classic famous for its pencil-sketch video.',
      es: 'Éxito synth-pop noruego de los 80 famoso por su videoclip dibujado.',
    },
  },
  {
    id: 'song_oasis_wonderwall',
    youtubeId: 'bx1Bh8ZvH84',
    title: 'Wonderwall',
    artist: 'Oasis',
    year: 1995,
    genre: 'Britpop',
    startSeconds: 19,
    clipSeconds: 35,
    riffPreset: 3,
    hint: {
      de: 'Kein Open-Mic-Abend weltweit kommt ohne diese Akustikgitarre aus.',
      en: 'No open-mic night on Earth is complete without this acoustic riff.',
      es: 'Ninguna noche de micro abierto en el mundo se escapa de esta guitarra.',
    },
  },
  {
    id: 'song_jarabe_flaca',
    youtubeId: 'r2g0pM3PMNQ',
    title: 'La Flaca',
    artist: 'Jarabe de Palo',
    year: 1996,
    genre: 'Spanish Rock',
    startSeconds: 25,
    clipSeconds: 35,
    riffPreset: 4,
    hint: {
      de: 'Spanischer Kult-Song über eine Begegnung in Havanna.',
      en: 'Beloved Spanish rock anthem inspired by a night in Havana.',
      es: 'Himno inolvidable del pop-rock español nacido en La Habana.',
    },
  },
  {
    id: 'song_nena_99',
    youtubeId: 'Fpu5a0Bl8eY',
    title: '99 Luftballons',
    artist: 'Nena',
    year: 1983,
    genre: 'NDW / Pop',
    startSeconds: 42,
    clipSeconds: 35,
    riffPreset: 1,
    hint: {
      de: 'Deutscher Welthit von 1983 — kennt auch jeder Pilger aus Australien!',
      en: 'German 1983 global smash hit sung around the world.',
      es: 'Éxito mundial alemán de 1983 conocido en cualquier rincón del planeta.',
    },
  },
  {
    id: 'song_earth_wind_september',
    youtubeId: 'Gs069dndIYk',
    title: 'September',
    artist: 'Earth, Wind & Fire',
    year: 1978,
    genre: 'Disco / Funk',
    startSeconds: 19,
    clipSeconds: 35,
    riffPreset: 2,
    hint: {
      de: 'Glitzernde Discokugel-Pflicht: „Do you remember the 21st night…“',
      en: 'Pure disco-ball joy — “Do you remember the 21st night…”',
      es: 'Pura energía de bola de discoteca: la noche del 21…',
    },
  },
  {
    id: 'song_toto_africa',
    youtubeId: 'FTQbiNvZqaY',
    title: 'Africa',
    artist: 'Toto',
    year: 1982,
    genre: 'Classic Pop-Rock',
    startSeconds: 46,
    clipSeconds: 35,
    riffPreset: 5,
    hint: {
      de: 'Legendärer 80er-Refrain über Regen auf einem ganzen Kontinent.',
      en: 'Iconic 80s chorus blessing the rains down on an entire continent.',
      es: 'Estribillo mítico de los 80 que bendice las lluvias de todo un continente.',
    },
  },
];

export const SEED_HALL_OF_FAME: HallOfFameEntry[] = [
  {
    id: 'hof_1',
    date: '2026-10-18T22:30:00.000Z',
    mode: 'TEAM',
    winnerName: 'Peregrinos del Norte',
    points: 64200,
    categoryHighlight: 'Die Caminos',
    playersCount: 14,
  },
  {
    id: 'hof_2',
    date: '2026-10-25T23:10:00.000Z',
    mode: 'TEAM',
    winnerName: 'Buscamadera Crew',
    points: 48500,
    categoryHighlight: 'Songtitel erraten',
    playersCount: 18,
  },
  {
    id: 'hof_3',
    date: '2026-11-02T22:45:00.000Z',
    mode: 'SOLO',
    winnerName: 'Sofía (Camino Primitivo)',
    points: 3920,
    categoryHighlight: 'Fisterra & Finis Terrae',
    playersCount: 11,
  },
];

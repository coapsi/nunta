// Sabloane de jocuri, de editat in aplicatie.

export const GAME_TYPES = {
  quiz: {
    label: 'Quiz',
    title: 'Cât de bine ne cunoști?',
    blurb: 'Întrebări cu un singur răspuns corect. Răspunsurile rapide iau mai multe puncte, iar la final apare podiumul.',
    howto: [
      'Alege răspunsul corect la întrebările despre voi (cele marcate cu galben).',
      'Porniți-l între feluri, când stă toată lumea la masă.',
      'Cine răspunde corect și repede ia mai multe puncte. Clasamentul apare din 3 în 3 întrebări.',
      'Pregătiți un premiu mic pentru primul loc.',
    ],
    color: 'from-fuchsia-500 to-violet-600',
  },
  vote: {
    label: 'Cine e mai probabil să…',
    title: 'Cine e mai probabil să…',
    blurb: 'Întrebări amuzante despre voi și invitați. Ecranul arată cine pe cine a votat.',
    howto: ['Folosiți ca variante oameni pe care îi știe toată sala.', 'Porniți-l între feluri. Fiecare întrebare durează 15 secunde.', 'Pilotul automat trece singur la următoarea întrebare, ca să puteți rămâne la masă.'],
    color: 'from-sky-500 to-indigo-600',
  },
  thisorthat: {
    label: 'Asta sau aia',
    title: 'Asta sau aia',
    blurb: 'Două variante, toată sala votează. Rapid și bun de încălzit atmosfera.',
    howto: ['Merge bine la început, cât se așază lumea.', 'Fiecare întrebare are 12 secunde.', 'Ecranul arată cum s-a împărțit sala.'],
    color: 'from-emerald-500 to-teal-600',
  },
  charades: {
    label: 'Mimă pe echipe',
    title: 'Mimă pe echipe',
    blurb: 'Echipele mimează cuvinte de nuntă. Doar cine mimează vede cuvântul, pe telefon.',
    howto: [
      'Invitații intră cu telefonul și sunt împărțiți automat pe echipe.',
      'La fiecare tură, telefonul celui care mimează arată cuvântul. Apasă „Ghicit” sau „Pas”.',
      'Echipa lui ghicește cu voce tare. Ecranul arată timpul și scorul.',
    ],
    color: 'from-amber-500 to-orange-600',
  },
};

const opts = (...o) => o;

export function seedQuestions(type, bride = 'Mireasa', groom = 'Mirele') {
  // correct: null = raspunsul corect e de ales de voi, in editor.
  if (type === 'quiz')
    return [
      { q: 'Unde s-au cunoscut mirii?', options: opts('La școală', 'La serviciu', 'Prin prieteni', 'Online'), correct: null },
      { q: 'Unde a fost prima lor întâlnire?', options: opts('La restaurant', 'La cinema', 'La o plimbare', 'La un concert'), correct: null },
      { q: 'Unde a avut loc cererea în căsătorie?', options: opts('Acasă', 'Într-o excursie în străinătate', 'La restaurant', 'În fața familiei'), correct: 1 },
      { q: 'De când sunt împreună?', options: opts('2023', '2024', '2025', '2026'), correct: 2 },
      { q: 'Cine a spus primul „te iubesc”?', options: opts(bride, groom), correct: null },
      { q: 'Cine gătește mai bine?', options: opts(bride, groom, 'Amândoi', 'Aplicația de livrare'), correct: null },
      { q: 'Cine întârzie de obicei?', options: opts(bride, groom), correct: null },
      { q: 'Unde a fost prima lor excursie împreună?', options: opts('La mare', 'La munte', 'Într-un oraș din străinătate', 'În vizită la familie'), correct: null },
      { q: 'Unde pleacă în luna de miere?', options: opts('Grecia', 'Maldive', 'Italia', 'E o surpriză'), correct: null },
      { q: 'Ce aniversare a căsătoriei este „de hârtie”?', options: opts('Prima', 'A 5-a', 'A 10-a', 'A 25-a'), correct: 0 },
      { q: 'Câți ani marchează nunta de argint?', options: opts('10', '15', '25', '40'), correct: 2 },
      { q: 'Câți ani marchează nunta de aur?', options: opts('20', '30', '40', '50'), correct: 3 },
      { q: 'Ce aruncă mireasa invitaților necăsătoriți?', options: opts('Buchetul', 'Voalul', 'Un pantof', 'O panglică'), correct: 0 },
      { q: 'În limbajul florilor, care floare înseamnă dragoste?', options: opts('Crinul alb', 'Floarea-soarelui', 'Trandafirul roșu', 'Margareta'), correct: 2 },
      { q: 'Ce se fură, de obicei, la o nuntă românească?', options: opts('Tortul', 'Mireasa', 'Pantoful mirelui', 'Buchetul'), correct: 1 },
    ];
  if (type === 'vote')
    return [
      { q: 'Cine e mai probabil să plângă primul azi?', options: opts(bride, groom, 'Nașa', 'Mama miresei') },
      { q: 'Cine e mai probabil să rămână ultimul pe ringul de dans?', options: opts(bride, groom, 'Nașul', 'Tata mirelui') },
      { q: 'Cine e mai probabil să uite o aniversare?', options: opts(bride, groom) },
      { q: 'Cine e mai probabil să cheltuie toți banii din plicuri?', options: opts(bride, groom) },
      { q: 'Cine e mai probabil să se rătăcească în luna de miere?', options: opts(bride, groom) },
      { q: 'Cine câștigă orice ceartă?', options: opts(bride, groom) },
      { q: 'Cine e mai probabil să adopte un animal fără să-l întrebe pe celălalt?', options: opts(bride, groom) },
      { q: 'Cine ține telecomanda?', options: opts(bride, groom) },
    ];
  if (type === 'thisorthat')
    return [
      { q: 'Munte sau mare?', options: opts('Munte', 'Mare') },
      { q: 'Cafea sau ceai?', options: opts('Cafea', 'Ceai') },
      { q: 'Sarmale sau friptură?', options: opts('Sarmale', 'Friptură') },
      { q: 'Manele sau rock?', options: opts('Manele', 'Rock') },
      { q: 'Dansezi până dimineața sau pleci la miezul nopții?', options: opts('Până dimineața', 'La miezul nopții') },
      { q: 'Vin sau bere?', options: opts('Vin', 'Bere') },
      { q: 'Pisici sau câini?', options: opts('Pisici', 'Câini') },
      { q: 'Nuntă mare sau nuntă mică?', options: opts('Mare', 'Mică') },
    ];
  return [
    'Primul dans', 'Aruncatul buchetului', 'Tăierea tortului', 'Furatul miresei', 'Nașul', 'Hora', 'Luna de miere', 'Verighetele',
    'Rochia de mireasă', 'Fotograful', 'DJ-ul', 'Selfie cu mirii', 'Cununia religioasă', 'Starea civilă', 'Darul', 'Plicul cu bani',
    'Soacra', 'Mărturiile', 'Open bar', 'Ciorba de potroace', 'Coroana miresei', 'Voalul', 'Tortul de shoturi', 'Discursul nașului',
    'Ringul de dans', 'Vals', 'Limuzina', 'Lumânările de cununie', 'Confetti', 'Mahmureala de a doua zi',
  ].map((q) => ({ q }));
}

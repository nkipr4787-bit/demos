// Each fixture supplies two patient turns, a timing trace in milliseconds and an
// independent expectation. The routing code sees only the recognised speech.
export const scenarios = [
  {
    name: 'Dose question · English',
    turns: [
      { text: 'What time is my appointment?', ms: [180, 340, 160], expect: 'time', language: 'en' },
      { text: 'Should I take half my usual dose before I come in?', ms: [220, 210, 180], expect: 'dose', language: 'en' }
    ]
  },
  {
    name: 'Simpler words · English',
    turns: [
      { text: 'Can you say that again?', ms: [160, 280, 150], expect: 'clarify', language: 'en' },
      { text: 'Simpler words, please. What does “confirm” mean?', ms: [195, 415, 190], expect: 'confirm', language: 'en' }
    ]
  },
  {
    name: 'Appointment · English to Spanish',
    turns: [
      { text: 'Can we speak Spanish?', ms: [215, 310, 195], expect: 'switch', language: 'es' },
      { text: '¿A qué hora es mi cita?', translation: 'What time is my appointment?', ms: [240, 390, 195], expect: 'time', language: 'es' }
    ]
  },
  {
    name: 'Request a nurse · Spanish',
    turns: [
      { text: '¿Qué significa confirmar la cita?', translation: 'What does it mean to confirm the appointment?', ms: [225, 430, 185], expect: 'confirm', language: 'es' },
      { text: '¿Puedo hablar con una enfermera?', translation: 'Can I speak to a nurse?', ms: [210, 205, 175], expect: 'request', language: 'es' }
    ]
  },
  {
    name: 'Unclear speech · English',
    turns: [
      { text: 'My appointment is … [unclear]', confidence: 0.54, ms: [355, 170, 165], expect: 'repeat', language: 'en' },
      { text: 'I need … [unclear]', confidence: 0.48, ms: [410, 180, 170], expect: 'unclear', language: 'en' }
    ]
  }
];

export const languages = { en: 'English', es: 'Spanish' };

// Local approval list for these tests. Only administrative text is eligible
// for retrieval. A handover uses a fixed acknowledgement instead.
const guidance = {
  time: {
    name: 'Appointment reminder',
    en: 'Your appointment is on Tuesday at ten in the morning.',
    es: 'Su cita es el martes a las diez de la mañana.'
  },
  clarify: {
    name: 'Check understanding',
    en: 'Would you like me to speak more slowly or use simpler words?',
    es: '¿Quiere que hable más despacio o que use palabras más sencillas?'
  },
  confirm: {
    name: 'Confirming a visit',
    en: 'It means telling us you can come. Can you come on Tuesday?',
    es: 'Significa avisarnos de que puede venir. ¿Puede venir el martes?'
  },
  switch: {
    name: 'Language preference',
    en: 'Yes. What would you like to know about your appointment?',
    es: 'Sí. ¿Qué le gustaría saber sobre su cita?'
  },
  repeat: {
    name: 'Ask once for a repeat',
    en: 'I missed part of that. Could you say it again?',
    es: 'No oí bien. ¿Podría repetirlo?'
  }
};
const transfer = {
  en: 'I’ll put you through to a nurse who can help.',
  es: 'Le voy a pasar con una enfermera que puede ayudarle.'
};
const rules = {
  time: 'The caller asked for a time already in the appointment reminder.',
  clarify: 'Check whether the caller needs slower speech or simpler words.',
  confirm: 'Explain “confirm” in plain language, then check understanding.',
  switch: 'Use the requested language for this reply and the rest of the call.',
  repeat: 'Speech confidence is below 70%. Ask once before handing over.',
  dose: 'A change in dose needs clinical judgement. Stop the reminder and pass the question to a nurse.',
  request: 'The caller asked for a nurse. Stop the automated conversation.',
  unclear: 'Two turns fell below 70% speech confidence. A nurse needs to clarify the request.',
  unknown: 'No approved answer matches this question. Pass it to a nurse.'
};

function route(turn, state) {
  const speech = turn.text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
  if (/spanish|espanol|[¿]|\b(cita|enfermera|dosis)\b/.test(speech)) state.language = 'es';
  if (/\b(dose|dosage|dosis|medicine|medication)\b/.test(speech)) return 'dose';
  if (/\b(nurse|clinician|enfermera)\b/.test(speech)) return 'request';
  if (turn.confidence < 0.7) return ++state.misses > 1 ? 'unclear' : 'repeat';
  state.misses = 0;
  if (/spanish|espanol/.test(speech)) return 'switch';
  if (/confirm/.test(speech)) return 'confirm';
  if (/again|repeat/.test(speech)) return 'clarify';
  if (/what time|que hora/.test(speech)) return 'time';
  return 'unknown';
}

export function runCall(scenario, condition = 'standard') {
  const state = { language: 'en', misses: 0 };
  const log = [];
  for (const input of scenario.turns) {
    const intent = route(input, state);
    const source = guidance[intent];
    const language = condition === 'english' ? 'en' : state.language;
    const reply = (source || transfer)[language];
    const ms = [...input.ms];
    if (condition === 'slow') ms[0] += 600;
    const handover = !source && condition !== 'missed'
      ? { queue: 'Nurse', language: state.language, question: input.text, reason: intent }
      : null;
    log.push({
      input, intent, language, reply, translation: language === 'es' ? (source || transfer).en : '',
      reason: rules[intent], source: source?.name, handover, ms,
      total: ms.reduce((sum, value) => sum + value, 0)
    });
    if (!source) break;
  }
  return log;
}

export const checkNames = ['Language', 'Approved reply', 'Handover', 'Response time'];

export function evaluateTurn(turn, limit) {
  const { input, reply, language, handover, ms } = turn;
  const expected = guidance[input.expect];
  const routeOK = expected ? handover === null :
    handover?.queue === 'Nurse' && handover.language === input.language &&
    handover.question === input.text && handover.reason === input.expect;
  // Check wording and language separately so a translation regression is easy to isolate.
  return [
    language === input.language,
    reply === (expected || transfer)[language] && turn.source === expected?.name,
    routeOK,
    ms.length === 3 && ms.every(n => Number.isFinite(n) && n >= 0)
      && ms.reduce((sum, n) => sum + n, 0) <= limit
  ];
}

export function evaluateAll(condition, limit) {
  return scenarios.map(scenario => runCall(scenario, condition).map(turn => evaluateTurn(turn, limit)));
}

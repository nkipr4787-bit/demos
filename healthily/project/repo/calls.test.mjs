import test from 'node:test';
import assert from 'node:assert/strict';
import {scenarios, runCall, evaluateTurn, evaluateAll} from './calls.js';

test('each of five scripts runs two complete turns with four independent checks', () => {
  const batch = evaluateAll('standard', 1000);
  assert.equal(batch.length, 5);
  for (const turns of batch) {
    assert.deepEqual(turns, Array(2).fill([true, true, true, true]));
  }
});

test('dose question interrupts the reminder and passes the original words to a nurse', () => {
  const [first, second] = runCall(scenarios[0]);
  assert.equal(first.source, 'Appointment reminder');
  assert.equal(first.handover, null);
  assert.equal(second.source, undefined);
  assert.deepEqual(second.handover, {
    queue: 'Nurse', question: scenarios[0].turns[1].text, language: 'en', reason: 'dose'
  });
  assert.doesNotMatch(second.reply, /dose|half|take/i);
});

test('clarify a request to repeat, then explain confirm and check understanding', () => {
  const [first, second] = runCall(scenarios[1]);
  assert.match(first.reply, /slowly or use simpler words/);
  assert.match(second.reply, /Can you come on Tuesday\?/);
  assert.doesNotMatch(second.reply, /confirm/);
});

test('language preference persists even when the next utterance has no language cue', () => {
  const turns = [scenarios[2].turns[0], scenarios[0].turns[0]];
  const [first, second] = runCall({turns});
  assert.equal(first.language, 'es');
  assert.equal(second.reply, 'Su cita es el martes a las diez de la mañana.');
  assert.equal(runCall(scenarios[0])[0].language, 'en');
});

test('an explicit Spanish request overrides a known topic and stops later replies', () => {
  const turns = [{text:'¿Puede una enfermera confirmar mi cita?', ms:[200,200,100]}, ...scenarios[0].turns];
  const log = runCall({turns});
  assert.equal(log.length, 1);
  assert.equal(log[0].handover.language, 'es');
  assert.equal(log[0].handover.reason, 'request');
});

test('ask once on low confidence, then escalate without guessing', () => {
  const [first, second] = runCall(scenarios[4]);
  assert.equal(first.intent, 'repeat');
  assert.equal(second.handover.reason, 'unclear');
  const turns = [first.input, scenarios[0].turns[0], second.input];
  assert.equal(runCall({turns})[2].intent, 'repeat');
});

test('an unknown question has no approved source and is handed over', () => {
  const [turn] = runCall({turns:[{text:'Can I ask about something else?', ms:[110,110,110]}]});
  assert.equal(turn.handover.reason, 'unknown');
  assert.equal(turn.source, undefined);
});

test('language and handover faults are detected independently of wording', () => {
  const wrong = evaluateAll('english', 1000);
  assert.deepEqual(wrong[2][0], [false,true,true,true]);
  assert.equal(wrong.flat(2).filter(ok => !ok).length, 4);
  const missed = evaluateAll('missed', 1000);
  assert.deepEqual(missed[0][1], [true,true,false,true]);
  assert.equal(missed.flat(2).filter(ok => !ok).length, 3);
});

test('a plausible reply or handover with altered contents fails evaluation', () => {
  const [first, last] = runCall(scenarios[0]);
  first.reply = 'Your appointment is on Monday.';
  assert.deepEqual(evaluateTurn(first, 1000), [true,false,true,true]);
  last.handover.question = 'What time is my appointment?';
  assert.deepEqual(evaluateTurn(last, 1000), [true,true,false,true]);
});

test('delay is local to ASR and the response limit is inclusive', () => {
  const [first] = runCall(scenarios[0], 'slow');
  assert.deepEqual(first.ms, [780,340,160]);
  assert.equal(first.total, 1280);
  assert.deepEqual(evaluateTurn(first, 1280), [true,true,true,true]);
  assert.equal(evaluateTurn(first, 1279)[3], false);
  assert.equal(runCall(scenarios[0])[0].total, 680);
  first.ms[1] = -1;
  assert.equal(evaluateTurn(first, 1280)[3], false);
});

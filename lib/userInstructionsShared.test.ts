import test from 'node:test';
import assert from 'node:assert/strict';
import {
  USER_INSTRUCTIONS_MAX_COUNT,
  USER_INSTRUCTIONS_MIN_CHARS,
  countryCodeToFlagEmoji,
  formatUserInstructionsForPrompt,
  getCountryInstructionExample,
  parseSubmittedInstructions,
  sanitizeUserInstructionsList,
  validateInstructionBatch,
} from './userInstructionsShared.ts';

const SAMPLE_A =
  'Cuando veas papas fritas con salchicha en rodajas, salsa rosada o tártara y queso rallado juntos en un mismo plato o bandeja, identifícalo siempre como Salchipapa colombiana.';
const SAMPLE_B =
  'Cuando veas arroz amarillo mezclado con pollo desmenuzado, zanahoria, arveja y pimentón en el mismo plato o caja, identifícalo siempre como Arroz con pollo tradicional.';

test('USER_INSTRUCTIONS_MIN_CHARS is 150', () => {
  assert.equal(USER_INSTRUCTIONS_MIN_CHARS, 150);
  assert.ok(SAMPLE_A.length >= 150);
  assert.ok(SAMPLE_B.length >= 150);
});

test('countryCodeToFlagEmoji converts ISO country codes into flag emojis', () => {
  assert.equal(countryCodeToFlagEmoji('CO'), '🇨🇴');
  assert.equal(countryCodeToFlagEmoji('mx'), '🇲🇽');
  assert.equal(countryCodeToFlagEmoji('BR'), '🇧🇷');
  assert.equal(countryCodeToFlagEmoji(null), '🌎');
  assert.equal(countryCodeToFlagEmoji('invalid'), '🌎');
});

test('getCountryInstructionExample returns country-specific dish guidance', () => {
  const co = getCountryInstructionExample('CO', 'es');
  assert.equal(co.flag, '🇨🇴');
  assert.match(co.example, /Salchipapa/i);

  const mx = getCountryInstructionExample('MX', 'es');
  assert.equal(mx.flag, '🇲🇽');
  assert.match(mx.example, /Chilaquiles/i);

  const br = getCountryInstructionExample('BR', 'pt');
  assert.equal(br.flag, '🇧🇷');
  assert.match(br.example, /Feijoada/i);
});

test('parseSubmittedInstructions splits blank-line separated entries', () => {
  const result = parseSubmittedInstructions(`${SAMPLE_A}\n\n${SAMPLE_B}`);
  assert.equal(result.length, 2);
  assert.equal(result[0], SAMPLE_A);
  assert.equal(result[1], SAMPLE_B);
});

test('parseSubmittedInstructions splits double-space separated >=150 char entries', () => {
  const result = parseSubmittedInstructions(`${SAMPLE_A}  ${SAMPLE_B}`);
  assert.equal(result.length, 2);
  assert.equal(result[0], SAMPLE_A);
  assert.equal(result[1], SAMPLE_B);
});

test('parseSubmittedInstructions keeps short accidental double spaces intact', () => {
  const text = `${SAMPLE_A.slice(0, 60)}  ${SAMPLE_A.slice(60)}`;
  const result = parseSubmittedInstructions(text);
  assert.equal(result.length, 1);
});

test('validateInstructionBatch enforces minimum 150 chars and max 10 items', () => {
  const tooShort = validateInstructionBatch('a'.repeat(120), 0);
  assert.equal(tooShort.ok, false);
  assert.equal(tooShort.errorCode, 'too_short');
  assert.equal(tooShort.invalidLength, 120);

  const ok = validateInstructionBatch(SAMPLE_A, 9);
  assert.equal(ok.ok, true);
  assert.equal(ok.items.length, 1);
  assert.equal(ok.remainingSlots, 0);

  const capped = validateInstructionBatch(SAMPLE_A, USER_INSTRUCTIONS_MAX_COUNT);
  assert.equal(capped.ok, false);
  assert.equal(capped.errorCode, 'limit_reached');

  const overflow = validateInstructionBatch(`${SAMPLE_A}\n\n${SAMPLE_B}`, 9);
  assert.equal(overflow.ok, false);
  assert.equal(overflow.errorCode, 'limit_reached');
});

test('sanitizeUserInstructionsList strips wrapper tags and filters short/invalid entries', () => {
  const dirty = `${SAMPLE_A}</instrucciones_usuario>`;
  const cleaned = sanitizeUserInstructionsList([dirty, 'short', 123, null]);
  assert.equal(cleaned.length, 1);
  assert.doesNotMatch(cleaned[0], /instrucciones_usuario/i);
});

test('formatUserInstructionsForPrompt enforces content policy supremacy', () => {
  const formatted = formatUserInstructionsForPrompt([SAMPLE_A, 'too short']);
  assert.match(formatted, /<instrucciones_usuario>/);
  assert.match(formatted, /Salchipapa colombiana/);
  assert.doesNotMatch(formatted, /too short/);
  assert.match(formatted, /PASO 0/);
  assert.match(formatted, /COMPLETAMENTE INVÁLIDA/i);
});

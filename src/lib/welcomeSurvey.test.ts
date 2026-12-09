import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  WELCOME_SURVEY_QUESTIONS,
  getWelcomeSurveyStepProgress,
  isValidWelcomeSurveyCode,
  validateWelcomeSurveyAnswers,
} from './welcomeSurvey';

describe('welcomeSurvey numeric serial definitions', () => {
  it('defines exactly 4 questions with globally unique integer serial codes', () => {
    assert.equal(WELCOME_SURVEY_QUESTIONS.length, 4);

    const seenCodes = new Set<number>();
    for (const q of WELCOME_SURVEY_QUESTIONS) {
      assert.equal(q.options.length, 4);
      for (const opt of q.options) {
        assert.ok(Number.isInteger(opt.code));
        assert.ok(!seenCodes.has(opt.code), `Duplicate code: ${opt.code}`);
        seenCodes.add(opt.code);
      }
    }

    assert.equal(seenCodes.size, 16);
  });

  it('uses wide_slim layout exclusively on question 3 (acquisition source)', () => {
    assert.equal(WELCOME_SURVEY_QUESTIONS[0].desktopLayout, 'cards');
    assert.equal(WELCOME_SURVEY_QUESTIONS[1].desktopLayout, 'cards');
    assert.equal(WELCOME_SURVEY_QUESTIONS[2].key, 'source');
    assert.equal(WELCOME_SURVEY_QUESTIONS[2].desktopLayout, 'wide_slim');
    assert.equal(WELCOME_SURVEY_QUESTIONS[3].desktopLayout, 'cards');
  });

  it('validates positional serial codes and rejects mismatched or invalid codes', () => {
    assert.equal(isValidWelcomeSurveyCode(0, 2011), true);
    assert.equal(isValidWelcomeSurveyCode(1, 2022), true);
    assert.equal(isValidWelcomeSurveyCode(2, 2034), true);
    assert.equal(isValidWelcomeSurveyCode(3, 2043), true);

    // Swapped question code must fail
    assert.equal(isValidWelcomeSurveyCode(0, 2021), false);
    assert.equal(isValidWelcomeSurveyCode(2, 2041), false);
    assert.equal(isValidWelcomeSurveyCode(9, 2011), false);

    assert.deepEqual(
      validateWelcomeSurveyAnswers({ c1: 2012, c2: 2021, c3: 2033, c4: 2044 }),
      { c1: 2012, c2: 2021, c3: 2033, c4: 2044 },
    );

    assert.equal(
      validateWelcomeSurveyAnswers({ c1: 2022, c2: 2021, c3: 2033, c4: 2044 }),
      null,
    );
    assert.equal(
      validateWelcomeSurveyAnswers({ c1: 2012, c2: 2021, c3: 2033 }),
      null,
    );
  });

  it('computes clamped percentage progress across the 4 survey steps', () => {
    assert.equal(getWelcomeSurveyStepProgress(0), 25);
    assert.equal(getWelcomeSurveyStepProgress(1), 50);
    assert.equal(getWelcomeSurveyStepProgress(2), 75);
    assert.equal(getWelcomeSurveyStepProgress(3), 100);
    assert.equal(getWelcomeSurveyStepProgress(-1), 25);
    assert.equal(getWelcomeSurveyStepProgress(10), 100);
  });
});

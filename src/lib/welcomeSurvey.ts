export type WelcomeSurveyQuestionKey = 'role' | 'size' | 'source' | 'goal';

export type WelcomeSurveyDesktopLayout = 'cards' | 'wide_slim';

export type WelcomeSurveyIconKey =
  | 'agency'
  | 'founder'
  | 'entrepreneur'
  | 'developer'
  | 'solo'
  | 'small_team'
  | 'growing_team'
  | 'enterprise'
  | 'search'
  | 'social'
  | 'video'
  | 'referral'
  | 'bot_catalog'
  | 'automation'
  | 'agency_mode'
  | 'optimize_images';

export interface WelcomeSurveyOptionSpec {
  code: number;
  optionKey: string;
  icon: WelcomeSurveyIconKey;
}

export interface WelcomeSurveyQuestionSpec {
  key: WelcomeSurveyQuestionKey;
  stepNumber: 1 | 2 | 3 | 4;
  desktopLayout: WelcomeSurveyDesktopLayout;
  validCodes: readonly [number, number, number, number];
  options: readonly WelcomeSurveyOptionSpec[];
}

export interface WelcomeSurveyCodes {
  c1: number;
  c2: number;
  c3: number;
  c4: number;
}

export const WELCOME_SURVEY_QUESTIONS: readonly WelcomeSurveyQuestionSpec[] = [
  {
    key: 'role',
    stepNumber: 1,
    desktopLayout: 'cards',
    validCodes: [2011, 2012, 2013, 2014],
    options: [
      { code: 2011, optionKey: 'agency', icon: 'agency' },
      { code: 2012, optionKey: 'founder', icon: 'founder' },
      { code: 2013, optionKey: 'entrepreneur', icon: 'entrepreneur' },
      { code: 2014, optionKey: 'developer', icon: 'developer' },
    ],
  },
  {
    key: 'size',
    stepNumber: 2,
    desktopLayout: 'cards',
    validCodes: [2021, 2022, 2023, 2024],
    options: [
      { code: 2021, optionKey: 'solo', icon: 'solo' },
      { code: 2022, optionKey: 'small_team', icon: 'small_team' },
      { code: 2023, optionKey: 'growing_team', icon: 'growing_team' },
      { code: 2024, optionKey: 'enterprise', icon: 'enterprise' },
    ],
  },
  {
    key: 'source',
    stepNumber: 3,
    desktopLayout: 'wide_slim',
    validCodes: [2031, 2032, 2033, 2034],
    options: [
      { code: 2031, optionKey: 'search', icon: 'search' },
      { code: 2032, optionKey: 'social', icon: 'social' },
      { code: 2033, optionKey: 'video', icon: 'video' },
      { code: 2034, optionKey: 'referral', icon: 'referral' },
    ],
  },
  {
    key: 'goal',
    stepNumber: 4,
    desktopLayout: 'cards',
    validCodes: [2041, 2042, 2043, 2044],
    options: [
      { code: 2041, optionKey: 'bot_catalog', icon: 'bot_catalog' },
      { code: 2042, optionKey: 'automation', icon: 'automation' },
      { code: 2043, optionKey: 'agency_mode', icon: 'agency_mode' },
      { code: 2044, optionKey: 'optimize_images', icon: 'optimize_images' },
    ],
  },
] as const;

export function isValidWelcomeSurveyCode(
  questionIndex: number,
  code: number,
): boolean {
  const spec = WELCOME_SURVEY_QUESTIONS[questionIndex];
  if (!spec || !Number.isInteger(code)) return false;
  return spec.options.some((opt) => opt.code === code);
}

export function validateWelcomeSurveyAnswers(
  answers: Partial<WelcomeSurveyCodes> | null | undefined,
): WelcomeSurveyCodes | null {
  if (!answers) return null;
  const { c1, c2, c3, c4 } = answers;
  if (
    typeof c1 !== 'number' ||
    typeof c2 !== 'number' ||
    typeof c3 !== 'number' ||
    typeof c4 !== 'number'
  ) {
    return null;
  }
  if (
    !isValidWelcomeSurveyCode(0, c1) ||
    !isValidWelcomeSurveyCode(1, c2) ||
    !isValidWelcomeSurveyCode(2, c3) ||
    !isValidWelcomeSurveyCode(3, c4)
  ) {
    return null;
  }
  return { c1, c2, c3, c4 };
}

export function getWelcomeSurveyStepProgress(stepIndex: number): number {
  const total = WELCOME_SURVEY_QUESTIONS.length;
  const clamped = Math.max(0, Math.min(total - 1, Math.floor(stepIndex)));
  return Math.round(((clamped + 1) / total) * 100);
}

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  detectAiResponseLocaleFromRequest,
  detectLocaleFromRequest,
} from './localeDetection.ts';

describe('detectLocaleFromRequest global English default', () => {
  it('returns English default even when geo country or Spanish Accept-Language headers are sent', async () => {
    const res = await detectLocaleFromRequest(
      {
        'cf-ipcountry': 'CO',
        'x-vercel-ip-country': 'MX',
        'accept-language': 'es-ES,es;q=0.9,pt-BR;q=0.8',
      },
      '181.50.10.20',
    );

    assert.deepEqual(res, {
      locale: 'en',
      countryCode: null,
      source: 'default',
    });
  });

  it('returns English default when no headers are present', async () => {
    const res = await detectLocaleFromRequest({});
    assert.deepEqual(res, {
      locale: 'en',
      countryCode: null,
      source: 'default',
    });
  });
});

describe('detectAiResponseLocaleFromRequest IP/geo detection for AI responses', () => {
  it('detects Spanish from Colombian/Mexican geo header', async () => {
    const res = await detectAiResponseLocaleFromRequest({
      'cf-ipcountry': 'CO',
      'accept-language': 'en-US,en;q=0.9',
    });
    assert.deepEqual(res, {
      locale: 'es',
      countryCode: 'CO',
      replyLanguageName: 'Spanish',
      source: 'geo',
    });
  });

  it('detects Portuguese from Brazilian geo header', async () => {
    const res = await detectAiResponseLocaleFromRequest({
      'x-vercel-ip-country': 'BR',
    });
    assert.deepEqual(res, {
      locale: 'pt',
      countryCode: 'BR',
      replyLanguageName: 'Portuguese',
      source: 'geo',
    });
  });

  it('detects French reply language hint from FR geo header while keeping locale supported', async () => {
    const res = await detectAiResponseLocaleFromRequest({
      'cf-ipcountry': 'FR',
    });
    assert.deepEqual(res, {
      locale: 'en',
      countryCode: 'FR',
      replyLanguageName: 'French',
      source: 'geo',
    });
  });

  it('falls back to Accept-Language when no geo IP is present', async () => {
    const res = await detectAiResponseLocaleFromRequest({
      'accept-language': 'es-CO,es;q=0.9,en;q=0.7',
    });
    assert.deepEqual(res, {
      locale: 'es',
      countryCode: null,
      replyLanguageName: 'Spanish',
      source: 'header',
    });
  });
});

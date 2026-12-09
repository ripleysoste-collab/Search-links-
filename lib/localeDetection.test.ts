import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { detectLocaleFromRequest } from './localeDetection.ts';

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

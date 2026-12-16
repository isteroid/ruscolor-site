import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LEADS_ENDPOINT } from '../src/config/site.ts';
import { buildLeadPayload, sendLead } from '../src/lib/leads.ts';

const FAKE_ENDPOINT = 'https://leads.test.invalid/submit';

describe('lead payload', () => {
  it('includes name, contact, empty honeypot, RAL, finish and the opening button', () => {
    const payload = buildLeadPayload({
      name: '  Анна ',
      contact: ' anna@example.com ',
      website: '',
      ral: ' RAL 6021 ',
      finish: ' Мат ',
      page: 'Образец',
    });

    assert.deepEqual(payload, {
      name: 'Анна',
      contact: 'anna@example.com',
      website: '',
      RAL: 'RAL 6021',
      Фактура: 'Мат',
      page: 'Образец',
    });
  });

  it('omits page when no button opened the form', () => {
    const payload = buildLeadPayload({
      name: 'Анна',
      contact: '+79990000000',
      website: '',
      ral: 'RAL 9010',
      finish: 'Глянец',
    });
    assert.equal('page' in payload, false);
  });

  it('keeps a filled honeypot exactly as typed', () => {
    const payload = buildLeadPayload({
      name: 'Бот',
      contact: 'bot@example.com',
      website: ' https://spam.example ',
      ral: '',
      finish: '',
    });
    assert.equal(payload.website, ' https://spam.example ');
  });
});

describe('sendLead', () => {
  it('posts JSON through the injected fetch and never calls the live endpoint', async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const mockFetch: typeof fetch = async (url, init) => {
      const target = String(url);
      assert.notEqual(target, LEADS_ENDPOINT);
      assert.equal(target.includes('workers.dev'), false);
      calls.push({ url: target, init: init ?? {} });
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    };

    await sendLead(
      FAKE_ENDPOINT,
      buildLeadPayload({
        name: 'Анна',
        contact: 'anna@example.com',
        website: '',
        ral: 'RAL 3020',
        finish: 'Шагрень',
        page: 'КП',
      }),
      mockFetch,
    );

    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, FAKE_ENDPOINT);
    assert.equal(calls[0].init.method, 'POST');
    const headers = calls[0].init.headers as Record<string, string>;
    assert.equal(headers['Content-Type'], 'application/json');
    assert.deepEqual(JSON.parse(String(calls[0].init.body)), {
      name: 'Анна',
      contact: 'anna@example.com',
      website: '',
      RAL: 'RAL 3020',
      Фактура: 'Шагрень',
      page: 'КП',
    });
  });

  it('rejects a response that is not ok', async () => {
    const mockFetch: typeof fetch = async () =>
      new Response(JSON.stringify({ ok: false }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });

    await assert.rejects(() =>
      sendLead(
        FAKE_ENDPOINT,
        buildLeadPayload({
          name: 'Анна',
          contact: 'anna@example.com',
          website: '',
          ral: 'RAL 9010',
          finish: 'Глянец',
        }),
        mockFetch,
      ),
    );
  });

  it('rejects a failed request without touching the network', async () => {
    const mockFetch: typeof fetch = async () => {
      throw new Error('offline');
    };

    await assert.rejects(
      () =>
        sendLead(
          FAKE_ENDPOINT,
          buildLeadPayload({
            name: 'Анна',
            contact: 'anna@example.com',
            website: '',
            ral: '',
            finish: 'Муар',
            page: 'Технолог',
          }),
          mockFetch,
        ),
      /offline/,
    );
  });
});

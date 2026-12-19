import test from 'node:test';
import assert from 'node:assert/strict';
import { api } from './services';
import { requestApi, sessionCheckEvent } from './client';

test('coupon acquisition sends one authenticated, CSRF-protected atomic request', async () => {
  const originalFetch = globalThis.fetch;
  const originalDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const requests: Array<{ url: string; options: RequestInit }> = [];
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { cookie: 'csrftoken=test-csrf' } });
  globalThis.fetch = (async (url: string | URL | Request, options: RequestInit = {}) => {
    requests.push({ url: String(url), options });
    return new Response(JSON.stringify({ coupon: { token: 'test-token' }, recipe_set: { id: 8 } }), {
      status: 201, headers: { 'Content-Type': 'application/json' },
    });
  }) as typeof fetch;
  try {
    const body = { template_id: 6, branch_id: 2, recipe_id: 3, items: [{ lot_id: 84, quantity: 1 }] };
    const result = await api.coupons.acquire(body);
    assert.equal(result.recipe_set.id, 8);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].url, '/api/v1/me/coupon-acquisitions');
    assert.equal(requests[0].options.method, 'POST');
    assert.equal(requests[0].options.credentials, 'include');
    assert.deepEqual(JSON.parse(String(requests[0].options.body)), body);
    assert.equal((requests[0].options.headers as Record<string, string>)['X-CSRFToken'], 'test-csrf');
  } finally {
    globalThis.fetch = originalFetch;
    if (originalDocument) Object.defineProperty(globalThis, 'document', originalDocument);
    else Reflect.deleteProperty(globalThis, 'document');
  }
});

test('only private 401 responses request an authoritative session check', async () => {
  const originalFetch = globalThis.fetch;
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  const target = new EventTarget();
  Object.defineProperty(globalThis, 'window', { configurable: true, value: target });
  let checks = 0;
  target.addEventListener(sessionCheckEvent, () => { checks += 1; });
  try {
    for (const [path, status] of [['/auth/me', 401], ['/auth/login', 401], ['/me/profile', 403], ['/me/profile', 500], ['/me/profile', 401]] as const) {
      globalThis.fetch = async () => new Response('{}', { status });
      await assert.rejects(requestApi(path));
      assert.equal(checks, path === '/me/profile' && status === 401 ? 1 : 0);
    }
    globalThis.fetch = async () => { throw new TypeError('offline'); };
    await assert.rejects(requestApi('/me/profile'));
    assert.equal(checks, 1);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow);
    else Reflect.deleteProperty(globalThis, 'window');
  }
});

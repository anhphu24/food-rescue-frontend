import test from 'node:test';
import assert from 'node:assert/strict';
import { signedInDestination } from './authNavigation';

test('customer sign-in resumes the requested coupon or profile and rejects unknown destinations', () => {
  for (const path of ['/mypage', '/my-coupons', '/my-coupons/abc-123', '/coupon-confirm', '/ai-recipes', '/recipe-set/3']) {
    assert.equal(signedInDestination('customer', { returnTo: path }), path);
  }
  for (const path of ['/auth', '/store/settings', '//example.test', 'https://example.test/', '/mypage/../store', '/my-coupons/abc?next=external']) {
    assert.equal(signedInDestination('customer', { returnTo: path }), '/mypage');
  }
});

test('only shop sessions resume management routes', () => {
  assert.equal(signedInDestination('shop', { returnTo: '/store/lots' }), '/store/lots');
  assert.equal(signedInDestination('shop', { returnTo: '/my-coupons' }), '/store');
  assert.equal(signedInDestination(undefined, null), '/');
  assert.equal(signedInDestination('customer', null), '/mypage');
});

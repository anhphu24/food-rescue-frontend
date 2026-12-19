import test from 'node:test';
import { accountInitial } from './accountIdentity';
import assert from 'node:assert/strict';
import { couponToDisplay } from '../api/adapters';
import type { Coupon, RecipeSet } from '../api/types';
import {
  CUSTOMER_SCREENS,
  SCREENS,
  STORE_SCREENS,
  parseScreenIdFromHash,
} from '../data/screens';

test('all 17 screens are registered cleanly with canonical hash routes and aliases', () => {
  assert.equal(SCREENS.length, 17);
  assert.equal(CUSTOMER_SCREENS.length, 10);
  assert.equal(STORE_SCREENS.length, 7);

  for (const screen of SCREENS) {
    assert.equal(parseScreenIdFromHash(`#/${screen.id}`), screen.id);
  }

  assert.equal(parseScreenIdFromHash('#/c04_ai'), 'c04');
  assert.equal(parseScreenIdFromHash('#/s02_b'), 's02-b');
  assert.equal(parseScreenIdFromHash('#/s02b'), 's02-b');
  assert.equal(parseScreenIdFromHash('#/unknown'), 'c01');
  assert.equal(parseScreenIdFromHash(''), 'c01');
});

test('coupon display uses persisted recipe-set purchase snapshots', () => {
  const coupon: Coupon = { token: '00000000-0000-0000-0000-000000000001', template_id: 3,
    recipe_set_id: 8, branch_id: 2, chain_name: 'Test', branch_name: 'Shibuya',
    title: 'Set coupon', terms: 'At cashier', discount_kind: 'yen', discount_value: '50.00',
    issued_at: '2026-12-01T00:00:00Z', expires_at: '2026-12-07T00:00:00Z', status: 'ACQUIRED' };
  const recipeSet: RecipeSet = { id: 8, customer_id: 4, branch_id: 2, recipe_id: 5,
    created_at: '2026-12-01T00:00:00Z', items: [{ id: 9, lot_id: 10, quantity: 2,
      product_name_snapshot: 'トマト', spec_snapshot: '2個', jan_snapshot: '4901234567894',
      regular_price_snapshot: '250.00', sale_price_snapshot: '180.00', shelf_location_snapshot: '青果' }] };
  const displayed = couponToDisplay(coupon, recipeSet);
  assert.equal(displayed.items.length, 1);
  assert.equal(displayed.items[0].name, 'トマト');
  assert.equal(displayed.items[0].price, 180);
  assert.equal(JSON.stringify(displayed.items).includes('青果'), false);
  assert.equal(displayed.status, 'ACQUIRED');
});

test('account avatar uses the first display character of the current user', () => {
  assert.equal(accountInitial(' 山田 太郎 '), '山');
  assert.equal(accountInitial('𠮷田'), '𠮷');
  assert.equal(accountInitial('Anh Phú'), 'A');
  assert.equal(accountInitial('   '), '人');
});

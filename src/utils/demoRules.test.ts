import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_CUSTOMER_COUPONS, INITIAL_RECIPES, INITIAL_STORES } from '../data/seedData';
import {
  CUSTOMER_SCREENS,
  SCREENS,
  STORE_SCREENS,
  parseScreenIdFromHash,
} from '../data/screens';
import { calculateRecipeSetPricing } from './foodRescueLogic';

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

test('gyudon demo coupon totals match the current recipe data', () => {
  const recipe = INITIAL_RECIPES.find((item) => item.id === 'recipe-gyudon');
  const active = INITIAL_CUSTOMER_COUPONS.find((item) => item.id === 'cp-active-1');
  assert.ok(recipe);
  assert.ok(active);
  const selected = recipe.ingredients.map((item) => item.id);
  const pricing = calculateRecipeSetPricing(recipe.ingredients, selected, active.discountAmountYen, active.minItemsRequired);
  assert.equal(pricing.shelfDiscountTotal, 702);
  assert.equal(pricing.finalTotal, 602);
  assert.equal(active.status, 'ACQUIRED');
  assert.equal(active.items.length, 3);
  assert.equal(INITIAL_STORES.length, 3);
});

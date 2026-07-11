import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

const read = (relativePath) => fs.readFileSync(path.join(repoRoot, relativePath), 'utf8');

test('InventoryPanel cancel buttons are explicitly non-submitting', () => {
  const inventoryPanel = read('src/components/InventoryPanel.tsx');

  assert.match(
    inventoryPanel,
    /<button[^>]*(type="button"[^>]*onClick=\{\(\) => setAddingNew\(false\)\}|onClick=\{\(\) => setAddingNew\(false\)\}[^>]*type="button")/,
    'The add-new inventory drawer cancel button should use type="button".'
  );

  assert.match(
    inventoryPanel,
    /<button[^>]*(type="button"[^>]*onClick=\{\(\) => setRestockIngredient\(null\)\}|onClick=\{\(\) => setRestockIngredient\(null\)\}[^>]*type="button")/,
    'The restock drawer cancel button should use type="button".'
  );
});

test('MenuPanel cancel button is explicitly non-submitting', () => {
  const menuPanel = read('src/components/MenuPanel.tsx');

  assert.match(
    menuPanel,
    /<button[^>]*(type="button"[^>]*onClick=\{cancelForm\}|onClick=\{cancelForm\}[^>]*type="button")/,
    'The menu editor cancel button should use type="button".'
  );
});

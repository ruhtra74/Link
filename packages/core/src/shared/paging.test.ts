import { beforeEach, describe, expect, it } from 'vitest';

import { updateCompany } from '../accounts/company';
import { countAlerts, listAlerts, markAlertRead } from '../alerts/alerts';
import { countBurstTemplates, createBurstTemplate, listBurstTemplates } from '../burst/burst';
import { countCategories, createCategory, listCategories, updateCategory } from '../catalog/categories';
import { countCustomers, createCustomer, searchCustomers } from '../catalog/customers';
import { countItems, createProduct, createService, listItems, setItemArchived, setPurchasePrice } from '../catalog/items';
import { countPaymentMethods, createPaymentMethod, listPaymentMethods } from '../catalog/payment-methods';
import type { Actor } from '../context';
import { countStockMovements, enableStockTracking, getStockSummary, listStockMovements, recordStockEntry, recordStockLoss } from '../stock/stock';
import { createTestContext, type TestContext } from '../testing/context';
import { bootstrapCompany } from '../testing/fixtures';

let ctx: TestContext;
let boss: Actor;
beforeEach(async () => {
  ctx = await createTestContext();
  boss = (await bootstrapCompany(ctx)).actor;
  await updateCompany(ctx, boss, { stockEnabled: true });
});

const names = <T extends { name: string }>(list: T[]) => list.map((x) => x.name);

describe('pagination des listes', () => {
  it('articles : pages, décompte, filtres de suivi et de réapprovisionnement', async () => {
    const a = await createProduct(ctx, boss, { name: 'A', referencePrice: 100 });
    const b = await createProduct(ctx, boss, { name: 'B', referencePrice: 100 });
    const c = await createProduct(ctx, boss, { name: 'C', referencePrice: 100 });
    await createService(ctx, boss, { name: 'Coupe', referencePrice: 2000 });
    const old = await createProduct(ctx, boss, { name: 'D', referencePrice: 100 });
    await setItemArchived(ctx, boss, old.id, true);

    expect(names(await listItems(ctx, boss, { type: 'PRODUCT', limit: 2 }))).toEqual(['A', 'B']);
    expect(names(await listItems(ctx, boss, { type: 'PRODUCT', limit: 2, offset: 2 }))).toEqual(['C']);
    expect(await countItems(ctx, boss, { type: 'PRODUCT' })).toBe(3);
    expect(await countItems(ctx, boss, { type: 'PRODUCT', includeArchived: true })).toBe(4);

    await enableStockTracking(ctx, boss, a.id, { initialQuantity: 10, alertThreshold: 3 });
    await enableStockTracking(ctx, boss, b.id, { initialQuantity: 2, alertThreshold: 3 });
    expect(names(await listItems(ctx, boss, { stockTracked: true }))).toEqual(['A', 'B']);
    expect(names(await listItems(ctx, boss, { type: 'PRODUCT', stockTracked: false }))).toEqual(['C']);
    expect(names(await listItems(ctx, boss, { stockTracked: true, needsRestock: true }))).toEqual(['B']);
    expect(await countItems(ctx, boss, { stockTracked: true, needsRestock: true })).toBe(1);
    void c;
  });

  it('résumé du stock calculé par la base', async () => {
    const a = await createProduct(ctx, boss, { name: 'A', referencePrice: 100 });
    const b = await createProduct(ctx, boss, { name: 'B', referencePrice: 100 });
    const c = await createProduct(ctx, boss, { name: 'C', referencePrice: 100 });
    await setPurchasePrice(ctx, boss, a.id, 50);
    await setPurchasePrice(ctx, boss, c.id, 80);
    await enableStockTracking(ctx, boss, a.id, { initialQuantity: 10 });
    await enableStockTracking(ctx, boss, b.id, { initialQuantity: 4 }); // sans prix d'achat
    await enableStockTracking(ctx, boss, c.id, { initialQuantity: 0 }); // rupture
    expect(await getStockSummary(ctx, boss)).toEqual({ value: 500, tracked: 3, missingPrice: 1, toRestock: 1 });
  });

  it('catégories, modes de paiement, clients, modèles de rafale', async () => {
    for (const name of ['Soins', 'Boissons', 'Accessoires']) await createCategory(ctx, boss, { name, appliesTo: 'BOTH' });
    const off = await createCategory(ctx, boss, { name: 'Zéro', appliesTo: 'BOTH' });
    await updateCategory(ctx, boss, off.id, { isActive: false });
    expect(names(await listCategories(ctx, boss, { includeInactive: true, limit: 2, offset: 2 }))).toEqual(['Soins', 'Zéro']);
    expect(await countCategories(ctx, boss)).toBe(3);
    expect(await countCategories(ctx, boss, { includeInactive: true })).toBe(4);

    for (const name of ['Espèces', 'Mobile Money', 'Carte']) await createPaymentMethod(ctx, boss, { name });
    expect(names(await listPaymentMethods(ctx, boss, { limit: 1, offset: 1 }))).toEqual(['Espèces']);
    expect(await countPaymentMethods(ctx, boss)).toBe(3);

    for (const name of ['Awa', 'Bintou', 'Awa Diallo']) await createCustomer(ctx, boss, { name });
    expect(names(await searchCustomers(ctx, boss, '', 2, 1))).toEqual(['Awa Diallo', 'Bintou']);
    expect(await countCustomers(ctx, boss, 'awa')).toBe(2);

    const item = await createService(ctx, boss, { name: 'Coupe', referencePrice: 2000 });
    for (const name of ['Coupe', 'Barbe']) await createBurstTemplate(ctx, boss, { name, lines: [{ itemId: item.id, quantity: 1 }] });
    expect(names(await listBurstTemplates(ctx, boss, { limit: 1 }))).toEqual(['Barbe']);
    expect(await countBurstTemplates(ctx, boss)).toBe(2);
  });

  it('mouvements de stock et alertes', async () => {
    const a = await createProduct(ctx, boss, { name: 'A', referencePrice: 100 });
    await enableStockTracking(ctx, boss, a.id, { initialQuantity: 5, alertThreshold: 2 });
    await recordStockEntry(ctx, boss, a.id, { quantity: 1 });
    await recordStockLoss(ctx, boss, a.id, { quantity: 4 }); // 2 : stock bas → alerte
    await recordStockLoss(ctx, boss, a.id, { quantity: 3 }); // −1 : négatif → alerte
    expect(await countStockMovements(ctx, boss, a.id)).toBe(4);
    expect((await listStockMovements(ctx, boss, a.id, 2, 2)).map((m) => m.type)).toEqual(['ENTRY', 'INVENTORY']);

    expect(await countAlerts(ctx, boss)).toBe(2);
    const [latest] = await listAlerts(ctx, boss, { limit: 1 });
    await markAlertRead(ctx, boss, latest!.id);
    expect(await countAlerts(ctx, boss, { unreadOnly: true })).toBe(1);
    expect(await listAlerts(ctx, boss, { limit: 1, offset: 1 })).toHaveLength(1);
  });
});

import { test, expect } from '@playwright/test';
test('REG-ANG-SMOKE-01 — REGULA starts and explicitly declares disconnected API', async ({page}) => {
 const errors:string[]=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/');
 await expect(page.getByRole('heading',{name:'REGULA',exact:true})).toBeVisible();
 await expect(page.getByText('Prototype — API non connectée. Aucun résultat de conformité disponible.')).toBeVisible();
 expect(errors).toEqual([]);
});
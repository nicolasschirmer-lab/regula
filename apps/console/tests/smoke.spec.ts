import { test, expect } from '@playwright/test';
test('REG-ANG-SMOKE-01 — REGULA starts and explicitly declares disconnected API', async ({page}) => {
 const errors:string[]=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/');
 await expect(page.getByRole('heading',{name:'REGULA',exact:true})).toBeVisible();
 await expect(page.getByText('Prototype — API non connectée. Aucun résultat de conformité disponible.')).toBeVisible();
 expect(errors).toEqual([]);
});
test('REG-ANG-NAV-01 — navigation selects each module', async ({page}) => {
 await page.goto('/');
 for(const name of ['Recherche réglementaire','Veille','Comparaison des textes','Règles','Impacts','Tableau de bord']){
  const button=page.getByRole('button',{name,exact:true});
  await button.click();
  await expect(button).toHaveAttribute('aria-current','page');
  await expect(page.getByRole('heading',{name,exact:true})).toBeVisible();
 }
});
test('REG-ANG-NAV-02 — mobile navigation fits viewport', async ({page}) => {
 await page.setViewportSize({width:390,height:844});
 await page.goto('/');
 await page.getByRole('button',{name:'Veille',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Veille',exact:true})).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});

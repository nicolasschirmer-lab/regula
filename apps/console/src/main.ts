import { Component, ChangeDetectionStrategy, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
@Component({selector:'regula-root',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,template:`
<header><h1>REGULA</h1><p>Intelligence réglementaire</p></header>
<div class="layout"><nav aria-label="Navigation principale">
@for (item of sections; track item) {
<button type="button" [attr.aria-current]="active() === item ? 'page' : null" (click)="active.set(item)">{{item}}</button>
}
</nav><main><h2>{{active()}}</h2><p role="status">Prototype — API non connectée. Aucun résultat de conformité disponible.</p><section><p>Module en préparation. Les données réglementaires ne sont pas encore accessibles.</p></section></main></div>
`,styles:[`:host{display:block;font:16px system-ui;color:#17283b;max-width:1200px;margin:auto;padding:1rem}header{border-bottom:1px solid #ccd5df}h1{margin-bottom:0}.layout{display:grid;grid-template-columns:230px minmax(0,1fr);gap:1.5rem;margin-top:1rem}nav{display:flex;flex-direction:column;gap:.5rem}button{text-align:left;padding:.8rem;border:1px solid #ccd5df;background:white;color:#17283b;border-radius:6px;cursor:pointer}button[aria-current]{background:#17283b;color:white}button:focus-visible{outline:3px solid #0075aa;outline-offset:2px}main{min-width:0}section{padding:1rem;background:#f3f6fa} @media(max-width:650px){.layout{grid-template-columns:1fr}nav{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}}`]})
class App { readonly sections=['Tableau de bord','Recherche réglementaire','Veille','Comparaison des textes','Règles','Impacts']; readonly active=signal(this.sections[0]); }
bootstrapApplication(App).catch(() => { console.error('Échec du démarrage REGULA'); });

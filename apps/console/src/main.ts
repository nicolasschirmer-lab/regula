import { Component, ChangeDetectionStrategy } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
@Component({selector:'regula-root',standalone:true,changeDetection:ChangeDetectionStrategy.OnPush,template:`<main><header><h1>REGULA</h1><p>Intelligence réglementaire</p></header><section><h2>Console de qualification</h2><p>Prototype — API non connectée. Aucun résultat de conformité disponible.</p></section></main>`,styles:[`:host{display:block;font:16px system-ui;color:#17283b}main{max-width:960px;margin:2rem auto;padding:1rem}header{border-bottom:1px solid #ccd5df}section{padding:1rem;background:#f3f6fa;margin-top:1rem}`]})
class App {}
bootstrapApplication(App).catch(() => { console.error('Échec du démarrage REGULA'); });

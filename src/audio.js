// Musiques (fichiers CC0, voir CREDITS.md) et bruitages synthétisés.
'use strict';
const Son = {
  muet: false, ctx: null, piste: null, lecteur: null, dernier: 0,
  musique(nom) {
    if (this.piste === nom) return;
    this.piste = nom;
    if (!this.lecteur) { this.lecteur = new Audio(); this.lecteur.loop = true; this.lecteur.volume = 0.35; }
    this.lecteur.src = 'assets/musique/' + nom + (nom === 'expedition' ? '.ogg' : '.mp3');
    this.reprendre();
  },
  reprendre() { if (this.lecteur && !this.muet) this.lecteur.play().catch(() => {}); },
  basculer() {
    this.muet = !this.muet;
    if (this.muet && this.lecteur) this.lecteur.pause(); else this.reprendre();
  },
  bip(freq, duree, type = 'square', vol = 0.05, glisse = 1) {
    if (this.muet) return;
    this.ctx = this.ctx || new AudioContext();
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * glisse, t + duree);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + duree);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + duree);
  },
  jouer(ev) {
    if (ev === 'piece') { const n = performance.now(); if (n - this.dernier < 45) return; this.dernier = n; this.bip(900 + Math.random() * 300, 0.07, 'square', 0.025, 1.5); }
    else if (ev === 'mort') this.bip(200, 0.1, 'triangle', 0.08, 0.4);
    else if (ev === 'largage') this.bip(300, 0.12, 'triangle', 0.1, 2);
    else if (ev === 'evolution') [0, 90, 180].forEach((d, i) => setTimeout(() => this.bip(440 * (1 + i * 0.3), 0.2, 'square', 0.06), d));
    else if (ev === 'langue') this.bip(500, 0.3, 'sawtooth', 0.05, 0.25);
    else if (ev === 'rot') this.bip(150, 0.8, 'sawtooth', 0.12, 0.4);
  },
};

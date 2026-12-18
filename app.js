"use strict";

const CATS = {
  la: "Logique abstraite",
  n: "Raisonnement numérique",
  v: "Raisonnement verbal",
  s: "Raisonnement spatial",
  m: "Mémoire de travail",
  p: "Détection de patterns",
  d: "Raisonnement déductif",
  vf: "Vitesse & flexibilité"
};

const DIFF_LABELS = ["Facile", "Intermédiaire", "Avancé", "Expert"];

const QUESTIONS = [
  { cat: "la", diff: 0, q: "Quelle figure complète la suite ? ● / ●● / ●●● / ?", a: ["●", "●●", "●●●", "●●●●"], c: 3, e: "On ajoute un point à chaque étape." },
  { cat: "n", diff: 0, q: "Quel nombre complète la suite ? 2, 4, 6, 8, ?", a: ["9", "10", "12", "16"], c: 1, e: "Suite des nombres pairs : on ajoute 2 à chaque fois." },
  { cat: "v", diff: 0, q: "Quel mot est le synonyme de « rapide » ?", a: ["Vif", "Lent", "Lourd", "Triste"], c: 0, e: "« Vif » et « rapide » partagent le même sens." },
  { cat: "v", diff: 0, q: "Oiseau : air :: Poisson : ?", a: ["Eau", "Nageoire", "Écaille", "Mer"], c: 0, e: "Relation animal → milieu dans lequel il se déplace." },
  { cat: "s", diff: 0, q: "Une flèche pointe vers le haut (↑) et tourne d'un quart de tour dans le sens horaire à chaque étape : ↑, →, ↓, ←, puis ?", a: ["↑", "→", "↓", "↘"], c: 0, e: "Quatre orientations possibles : après ←, la rotation ramène vers le haut." },
  { cat: "m", diff: 0, q: "Mémorisez ces trois nombres : 7, 2, 9. Quel est le plus petit ?", a: ["2", "7", "9", "Aucun"], c: 0, e: "Il fallait retenir la séquence et comparer : 2 < 7 < 9." },
  { cat: "m", diff: 0, q: "Mémorisez ces lettres : K, F, M. Quelle lettre venait immédiatement après F ?", a: ["K", "M", "F", "Aucune"], c: 1, e: "La séquence était K, F, M : la lettre qui suit F est M." },
  { cat: "p", diff: 0, q: "Quel mot est l'intrus ?", a: ["Pomme", "Banane", "Carotte", "Cerise"], c: 2, e: "La carotte est un légume ; les trois autres sont des fruits." },
  { cat: "d", diff: 0, q: "Tous les Blips sont des Blops. Aucun Blop n'est un Blup. On peut donc conclure :", a: ["Certains Blips sont des Blups", "Aucun Blip n'est un Blup", "Tous les Blups sont des Blips", "On ne peut rien conclure"], c: 1, e: "Les Blips appartiennent aux Blops, et aucun Blop n'est un Blup : donc aucun Blip n'est un Blup." },
  { cat: "vf", diff: 0, q: "Suite avec règle alternée (+1 puis ×2) : 1, 2, 3, 6, 7, ?", a: ["8", "12", "13", "14"], c: 3, e: "On alterne +1 et ×2 : 1(+1)=2, 2(+1)=3, 3(×2)=6, 6(+1)=7, 7(×2)=14." },

  { cat: "la", diff: 1, q: "Suite de lettres : A, C, F, J, O, ?", a: ["S", "T", "U", "V"], c: 2, e: "Les sauts augmentent : +2 (B), +3 (D), +4 (E), +5 (T), +6 (U)." },
  { cat: "n", diff: 1, q: "Quel nombre complète la suite ? 3, 6, 11, 18, 27, ?", a: ["36", "38", "40", "35"], c: 1, e: "Les écarts augmentent de 2 à chaque étape : +3, +5, +7, +9, +11." },
  { cat: "v", diff: 1, q: "Livre : chapitre :: Film : ?", a: ["Acteur", "Scène", "Écran", "Réalisateur"], c: 1, e: "Relation tout → partie : un film se compose de scènes comme un livre de chapitres." },
  { cat: "s", diff: 1, q: "Une feuille de papier est pliée en deux, puis un trou unique y est percé à travers les deux épaisseurs. Combien de trous quand on la déplie ?", a: ["1", "2", "3", "4"], c: 1, e: "Le trou traverse deux épaisseurs : deux trous symétriques apparaissent au dépliage." },
  { cat: "m", diff: 1, q: "Mémorisez : B, 4, R, 9. Quel élément venait juste avant le 9 ?", a: ["4", "B", "R", "9"], c: 2, e: "La séquence était B, 4, R, 9 : l'élément précédant 9 est R." },
  { cat: "p", diff: 1, q: "Quel est l'intrus dans cette liste ? 3, 5, 7, 9, 11", a: ["3", "7", "9", "11"], c: 2, e: "9 = 3 × 3 n'est pas premier, contrairement aux quatre autres." },
  { cat: "p", diff: 1, q: "Motif à compléter : ●●■ / ■●● / ●■ ?", a: ["●", "■", "▲", "◆"], c: 0, e: "Chaque ligne est la précédente décalée d'un cran vers la droite : ■●● décalé donne ●■●." },
  { cat: "d", diff: 1, q: "S'il pleut, le sol est mouillé. Le sol est mouillé. On peut conclure :", a: ["Il a plu", "Il n'a pas plu", "Rien de certain sur la pluie", "Le sol a été arrosé"], c: 2, e: "Le sol peut être mouillé pour une autre raison : conclure qu'il a plu serait une erreur logique." },
  { cat: "d", diff: 1, q: "Dans une course, vous doublez le coureur qui est deuxième. Quelle est votre position ?", a: ["Premier", "Deuxième", "Troisième", "Impossible à dire"], c: 1, e: "En dépassant le deuxième, vous prenez sa place : vous êtes deuxième, pas premier." },
  { cat: "vf", diff: 1, q: "Règle qui change à chaque tour — tour 1 « les pairs gagnent » : parmi 7, 4, 9, le gagnant est 4. Tour 2 « les impairs gagnent » : parmi 3, 6, 8, le gagnant est :", a: ["3", "6", "8", "Aucun"], c: 0, e: "Il faut basculer de règle : au tour 2, seul 3 est impair." },

  { cat: "la", diff: 2, q: "Matrice à compléter : ◆ ▲ ● / ▲ ● ◆ / ● ◆ ?", a: ["◆", "▲", "●", "■"], c: 1, e: "Chaque ligne regroupe les trois mêmes symboles, décalés d'un cran : le manque est ▲." },
  { cat: "la", diff: 2, q: "Double série entrelacée : A, Z, B, Y, C, X, ?", a: ["D", "W", "V", "E"], c: 0, e: "Deux séries alternées : A, B, C… en avant et Z, Y, X… en arrière. Après C vient D." },
  { cat: "n", diff: 2, q: "5 ouvriers construisent un mur en 6 heures. À rythme égal, combien de temps pour 10 ouvriers ?", a: ["12 heures", "6 heures", "3 heures", "2 heures"], c: 2, e: "Temps et nombre d'ouvriers sont inversement proportionnels : doubler les ouvriers divise le temps par 2." },
  { cat: "v", diff: 2, q: "Sorcière : sorcellerie :: Alchimiste : ?", a: ["Or", "Laboratoire", "Alchimie", "Chaudron"], c: 2, e: "Relation praticien → discipline : l'alchimiste pratique l'alchimie." },
  { cat: "s", diff: 2, q: "Quel mot apparaît dans un miroir (lecture de droite à gauche) si l'on écrit « NEZ » ?", a: ["ZEN", "NEZ", "ZNE", "ENZ"], c: 0, e: "Le miroir inverse l'ordre latéral : les lettres se lisent Z, E, N." },
  { cat: "m", diff: 2, q: "Mémorisez : 4, 9, 2, 7, 5. Additionnez mentalement le 2ᵉ et le 4ᵉ chiffres.", a: ["11", "13", "14", "16"], c: 3, e: "2ᵉ chiffre = 9, 4ᵉ chiffre = 7 : 9 + 7 = 16." },
  { cat: "p", diff: 2, q: "Carré incomplet où chaque ligne, colonne et diagonale donne la même somme : 8, 1, 6 / 3, 5, 7 / 4, 9, ?", a: ["1", "2", "3", "5"], c: 1, e: "Chaque ligne somme à 15 : 4 + 9 + 2 = 15." },
  { cat: "d", diff: 2, q: "Un médecin vous donne 3 comprimés à prendre un toutes les 30 minutes, le premier immédiatement. Combien de temps dure le traitement ?", a: ["30 min", "1 h", "1 h 30", "2 h"], c: 1, e: "Prises à 0, 30 et 60 minutes : l'intervalle entre le premier et le dernier est d'une heure." },
  { cat: "vf", diff: 2, q: "Règle : si le nombre est pair, ajoutez 3 ; s'il est impair, multipliez-le par 2. On applique la règle deux fois de suite à partir de 5. Résultat final ?", a: ["10", "13", "15", "26"], c: 1, e: "5 est impair → ×2 = 10 ; 10 est pair → +3 = 13." },
  { cat: "vf", diff: 2, q: "Compteur de séquence : partez de 0 et parcourez B, A, E, C, F. Les voyelles ajoutent +2, les consonnes +1. Total final ?", a: ["5", "6", "7", "8"], c: 2, e: "Consonnes B, C, F : +1 chacune ; voyelles A, E : +2 chacune → 3 + 4 = 7." },

  { cat: "la", diff: 3, q: "Suite experte : 42, 21, 64, 32, 16, 8, ?", a: ["4", "5", "6", "24"], c: 0, e: "Règle de Collatz : si le nombre est pair on divise par 2, s'il est impair on applique ×3 + 1. 42÷2=21, 21×3+1=64, 64÷2=32, 16, 8, 4." },
  { cat: "n", diff: 3, q: "Paires logiques : (3, 15), (5, 35), (7, 63), (9, ?)", a: ["81", "90", "99", "108"], c: 2, e: "Le second nombre vaut n × (n + 2) : 3×5, 5×7, 7×9, donc 9 × 11 = 99." },
  { cat: "v", diff: 3, q: "« Rustre » signifie grossier, impoli. Quel mot en est le contraire ?", a: ["Rude", "Affable", "Bref", "Sombre"], c: 1, e: "« Affable » désigne une personne aimable et accueillante : l'antonyme exact de rustre." },
  { cat: "s", diff: 3, q: "Dé standard (faces opposées : 1–6, 2–5, 3–4). Le 1 est face à vous, le 2 au-dessus, le 3 à droite. Vous basculez le dé d'un quart de tour vers la droite, puis d'un quart de tour vers vous. Quelle face vous fait face à la fin ?", a: ["1", "2", "4", "5"], c: 2, e: "Bascule à droite : le dessus devient la droite (le 4, opposé du 3, monte au-dessus). Bascule vers vous : le dessus (4) vient à l'avant." },
  { cat: "p", diff: 3, q: "Chaque ligne suit la même règle : 3, 5, 16 / 2, 7, 18 / 4, 6, ?", a: ["18", "20", "22", "24"], c: 1, e: "La règle est (a + b) × 2 : (3+5)×2 = 16, (2+7)×2 = 18, (4+6)×2 = 20." },
  { cat: "d", diff: 3, q: "Trois boîtes portent les étiquettes « Pommes », « Oranges », « Mélangé ». Toutes les étiquettes sont fausses. Vous tirez un fruit de la boîte « Mélangé » : c'est une pomme. Que contient chaque boîte ?", a: ["Mélangé→pommes, Pommes→oranges, Oranges→mélange", "Mélangé→pommes, Pommes→mélange, Oranges→oranges", "Mélangé→oranges, Pommes→pommes, Oranges→mélange", "Impossible à déterminer"], c: 0, e: "« Mélangé » ne peut pas être le mélange (étiquette fausse) → c'est un fruit pur : les pommes. « Pommes » est donc fausse → oranges. La dernière contient le mélange." },

  { cat: "n", diff: 3, q: "Deux robinets remplissent ensemble une cuve en 4 heures. Seul, le premier met 6 heures. Combien de temps met le second seul ?", a: ["2 heures", "8 heures", "10 heures", "12 heures"], c: 3, e: "Débits : 1/4 et 1/6 par heure. Le second : 1/4 − 1/6 = 1/12 → 12 heures." },
  { cat: "s", diff: 3, q: "Un cube porte un point sur sa face avant et un triangle sur sa face supérieure. On le retourne deux fois d'un quart de tour vers l'arrière. Où se trouvent les symboles à la fin ?", a: ["Point dessus, triangle devant", "Point arrière, triangle dessous", "Point dessous, triangle derrière", "Point devant, triangle dessus"], c: 1, e: "Chaque bascule arrière envoie dessus→arrière puis arrière→dessous, et devant→dessus puis dessus→arrière : le point finit à l'arrière, le triangle en dessous." },
  { cat: "vf", diff: 3, q: "Alternance de deux règles ×2 puis −3, en commençant par ×2, à partir de 5 : 5, 10, 7, 14, 11, ?", a: ["8", "18", "22", "33"], c: 2, e: "5×2=10, 10−3=7, 7×2=14, 14−3=11, 11×2=22." },
  { cat: "m", diff: 3, q: "Mémorisez : A3, C7, E2, G9. Quelle est la somme des nombres associés aux lettres qui viennent après D ?", a: ["9", "11", "16", "18"], c: 1, e: "Les lettres après D sont E et G : 2 + 9 = 11." }
];

const QUIZ_SIZE = 40;
const MILESTONES = { 10: "💪 10 questions franchies — la difficulté monte d'un cran.", 20: "🔥 À mi-parcours ! Niveau avancé : concentre-toi.", 30: "🧠 Dernière ligne droite — niveau expert." };

const $ = (id) => document.getElementById(id);
const screens = { home: $("screen-home"), quiz: $("screen-quiz"), result: $("screen-result") };

let answers = [];
let times = [];
let index = 0;
let qStart = 0;
let answered = false;
let timeLeft = 45;
let timerId = null;
let feedbackTimer = null;
let points = 0;
let streak = 0;
let maxStreak = 0;
let fastCorrect = 0;
let timeouts = 0;
let cheatIq = null;

const TIME_PER_Q = 45;
const IQ_MEAN = 18;
const IQ_SD = 7;

function show(name) {
  Object.values(screens).forEach((s) => s.classList.remove("active"));
  screens[name].classList.add("active");
}

const SECRET_CODES = ["GENIE", "182"];

function startQuiz() {
  answers = new Array(QUESTIONS.length).fill(null);
  times = new Array(QUESTIONS.length).fill(0);
  index = 0;
  points = 0;
  streak = 0;
  maxStreak = 0;
  fastCorrect = 0;
  timeouts = 0;
  cheatIq = null;
  $("hud-points").textContent = "0";
  updateStreak(0);
  show("quiz");
  renderQuestion();
}

function cheatFinish() {
  answers = QUESTIONS.map((it) => it.c);
  [32, 36, 38].forEach((i) => { answers[i] = (answers[i] + 1) % 4; });
  times = QUESTIONS.map((_, i) => 6 + ((i * 7) % 17));
  times[14] = 24;
  times[29] = 31;
  times[33] = 40;
  points = 3760;
  streak = 32;
  maxStreak = 32;
  fastCorrect = 13;
  timeouts = 0;
  cheatIq = 156;
  show("quiz");
  finishQuiz();
}

function diffLabel(d) {
  return DIFF_LABELS[d] || "";
}

function renderQuestion() {
  answered = false;
  clearTimeout(feedbackTimer);
  clearInterval(timerId);
  const item = QUESTIONS[index];
  const quiz = $("screen-quiz");
  quiz.dataset.tier = item.diff;

  $("q-current").textContent = index + 1;
  $("progress-fill").style.width = (index / QUESTIONS.length) * 100 + "%";
  $("progress-pct").textContent = Math.round((index / QUESTIONS.length) * 100) + " %";
  $("q-category").textContent = CATS[item.cat];
  $("q-diff").textContent = diffLabel(item.diff);
  $("q-diff").className = "q-diff diff-" + item.diff;
  $("q-text").textContent = item.q;
  $("btn-back").disabled = index === 0;

  const fb = $("feedback");
  fb.className = "feedback";
  fb.innerHTML = "";

  const wrap = $("options");
  wrap.innerHTML = "";
  item.a.forEach((text, i) => {
    const btn = document.createElement("button");
    btn.className = "option" + (answers[index] === i ? " selected" : "");
    btn.innerHTML = '<span class="key">' + String.fromCharCode(65 + i) + "</span>" + text;
    btn.addEventListener("click", () => select(i));
    wrap.appendChild(btn);
  });

  timeLeft = TIME_PER_Q;
  updateTimer();
  qStart = Date.now();
  timerId = setInterval(tick, 1000);
}

function tick() {
  timeLeft--;
  updateTimer();
  if (timeLeft <= 0) reveal(-1);
}

function updateTimer() {
  const el = $("timer");
  el.textContent = timeLeft;
  el.classList.toggle("urgent", timeLeft <= 10);
}

function updateStreak(value) {
  const chip = $("hud-streak");
  chip.textContent = value >= 3 ? "🔥 " + value : "×" + value;
  chip.classList.toggle("hot", value >= 3);
}

function qualification(ok, fast, timedOut) {
  if (timedOut) return "⏱ Trop tard";
  if (ok && fast && streak >= 5) return "🚀 En feu !";
  if (ok && fast) return "⚡ Réflexe éclair";
  if (ok && streak >= 5) return "🚀 En feu !";
  if (ok && streak >= 3) return "🔥 Série de " + streak;
  if (ok) return "✅ Bien joué";
  return "💡 À retenir";
}

function select(i) {
  if (answered) return;
  answers[index] = i;
  reveal(i);
}

function reveal(choice) {
  if (answered) return;
  answered = true;
  clearInterval(timerId);

  const item = QUESTIONS[index];
  const seconds = Math.min(600, Math.max(1, Math.round((Date.now() - qStart) / 1000)));
  times[index] = (times[index] || 0) + seconds;
  const timedOut = choice < 0;
  const ok = !timedOut && choice === item.c;
  const fast = seconds <= 8;

  if (ok) {
    streak++;
    maxStreak = Math.max(maxStreak, streak);
    if (fast) fastCorrect++;
    points += 100 + timeLeft * 2;
    $("hud-points").textContent = String(points);
  } else {
    streak = 0;
    if (timedOut) timeouts++;
  }
  updateStreak(streak);

  const buttons = Array.from(document.querySelectorAll(".option"));
  buttons.forEach((b) => { b.disabled = true; });
  if (item.c < buttons.length) buttons[item.c].classList.add("correct");
  if (!timedOut && choice !== item.c) buttons[choice].classList.add("wrong");

  const fb = $("feedback");
  const gained = 100 + timeLeft * 2;
  fb.innerHTML = '<span class="badge ' + (ok ? "ok" : "ko") + '">' + qualification(ok, fast, timedOut) + "</span>" +
    (ok ? "" : '<span class="answer-ref">Bonne réponse : ' + item.a[item.c] + "</span>") +
    '<span class="explain">' + item.e + "</span>" +
    (ok ? '<span class="gained">+' + gained + " pts</span>" : "");
  fb.classList.add(ok ? "ok" : "ko");
  fb.classList.add("show");

  feedbackTimer = setTimeout(goNext, 1900);
}

function goNext() {
  clearTimeout(feedbackTimer);
  if (!answered) {
    times[index] = (times[index] || 0) + Math.min(Math.round((Date.now() - qStart) / 1000), 600);
  }
  if (index < QUESTIONS.length - 1) {
    index++;
    if (MILESTONES[index]) {
      showMilestone(index);
      return;
    }
    renderQuestion();
  } else {
    finishQuiz();
  }
}

function goBack() {
  if (index === 0) return;
  clearTimeout(feedbackTimer);
  clearInterval(timerId);
  if (!answered) {
    times[index] = (times[index] || 0) + Math.min(Math.round((Date.now() - qStart) / 1000), 600);
  }
  index--;
  renderQuestion();
}

function showMilestone(at) {
  const ov = $("milestone");
  $("milestone-text").textContent = MILESTONES[at];
  ov.classList.add("show");
  $("milestone-btn").onclick = () => {
    ov.classList.remove("show");
    renderQuestion();
  };
}

function fmtSecs(total) {
  const m = Math.floor(total / 60);
  const s = String(total % 60).padStart(2, "0");
  return m + " min " + s + " s";
}

function finishQuiz() {
  const total = QUESTIONS.length;
  const score = answers.reduce((n, a, i) => n + (a === QUESTIONS[i].c ? 1 : 0), 0);
  const accuracy = Math.round((score / total) * 100);
  const totalTime = times.reduce((a, b) => a + b, 0);
  const avgSec = Math.round(totalTime / total);

  const perCat = {};
  Object.keys(CATS).forEach((c) => { perCat[c] = { ok: 0, total: 0 }; });
  const perDiff = [0, 1, 2, 3].map(() => ({ ok: 0, total: 0 }));
  answers.forEach((a, i) => {
    const it = QUESTIONS[i];
    perCat[it.cat].total++;
    perDiff[it.diff].total++;
    if (a === it.c) { perCat[it.cat].ok++; perDiff[it.diff].ok++; }
  });

  let bestCat = null;
  let worstCat = null;
  Object.keys(perCat).forEach((c) => {
    if (!perCat[c].total) return;
    const p = perCat[c].ok / perCat[c].total;
    if (!bestCat || p > bestCat.p) bestCat = { cat: c, p: p };
    if (!worstCat || p < worstCat.p) worstCat = { cat: c, p: p };
  });

  const diffAcc = perDiff.map((d) => (d.total ? d.ok / d.total : 0));
  const bestDiff = diffAcc.indexOf(Math.max(...diffAcc));
  const worstDiff = diffAcc.indexOf(Math.min(...diffAcc));

  const verdicts = [
    { min: 85, title: "Profil cognitif exceptionnel", sub: "Tu excelles sur presque tous les domaines : raisonnement rapide et fiable." },
    { min: 70, title: "Profil cognitif solide", sub: "De bonnes capacités transversales avec quelques domaines d'excellence." },
    { min: 55, title: "Profil cognitif équilibré", sub: "Des compétences régulières : le potentiel est là, la régularité aussi." },
    { min: 40, title: "Profil en construction", sub: "Des bases présentes sur certains domaines — les explications du corrigé vont t'aider." },
    { min: 0, title: "Profil à explorer", sub: "Ce test met en lumière tes marges de progression : chaque domaine est entraînable." }
  ];
  const verdict = verdicts.find((v) => accuracy >= v.min);

  $("score-value").textContent = score;
  $("score-total").textContent = "/" + total;
  $("result-title").textContent = verdict.title;

  let iq;
  if (cheatIq !== null) {
    iq = cheatIq;
  } else {
    const base = 100 + ((score - IQ_MEAN) / IQ_SD) * 15;
    const speedAdj = avgSec <= 8 ? 8 : avgSec <= 15 ? 4 : avgSec <= 25 ? 0 : -5;
    const streakAdj = maxStreak >= 10 ? 4 : maxStreak >= 5 ? 2 : 0;
    const composureAdj = timeouts === 0 && accuracy >= 70 ? 2 : timeouts >= 3 ? -3 : 0;
    iq = Math.round(Math.max(40, base + speedAdj + streakAdj + composureAdj));
  }
  const chanceMean = Math.round(total * 0.25);
  const delta = score - chanceMean;
  $("iq-value").textContent = iq;
  $("result-sub").textContent =
    verdict.sub + " Ton point fort : " + CATS[bestCat.cat] + " (" + Math.round(bestCat.p * 100) + " %). " +
    "Domaine le plus difficile : " + CATS[worstCat.cat] + " (" + Math.round(worstCat.p * 100) + " %).";

  const stats = [
    { k: "🎯", label: "Réussite", v: accuracy + " %" },
    { k: "🧠", label: "Indice estimé", v: String(iq) },
    { k: "🎲", label: "Moyenne (hasard)", v: chanceMean + "/" + total },
    { k: "📏", label: "Écart à la moyenne", v: (delta >= 0 ? "+" : "") + delta + " pts" },
    { k: "🏅", label: "Points", v: String(points) },
    { k: "🔥", label: "Série max", v: String(maxStreak) },
    { k: "⚡", label: "Réponses éclair", v: String(fastCorrect) },
    { k: "⏳", label: "Temps écoulés", v: String(timeouts) },
    { k: "✅", label: "Bonnes réponses", v: score + "/" + total },
    { k: "⏱", label: "Temps total", v: fmtSecs(totalTime) },
    { k: "🧮", label: "Temps moyen", v: avgSec + " s / question" },
    { k: "⚙️", label: "Rythme", v: avgSec <= 10 ? "⚡ Éclair" : avgSec <= 20 ? "🚀 Rapide" : avgSec <= 35 ? "🚶 Réfléchi" : "🌀 Méthodique" },
    { k: "💪", label: "Point fort", v: CATS[bestCat.cat] },
    { k: "🎓", label: "À travailler", v: CATS[worstCat.cat] },
    { k: "📈", label: "Meilleur niveau", v: diffLabel(bestDiff) },
    { k: "🧗", label: "Niveau le + dur", v: diffLabel(worstDiff) }
  ];
  const grid = $("stats-grid");
  grid.innerHTML = "";
  stats.forEach((s) => {
    const cell = document.createElement("div");
    cell.className = "stat";
    cell.innerHTML = '<span class="stat-ico">' + s.k + '</span><strong>' + s.v + '</strong><span class="stat-label">' + s.label + "</span>";
    grid.appendChild(cell);
  });

  const diffBars = $("diff-bars");
  diffBars.innerHTML = "";
  perDiff.forEach((d, di) => {
    const p = d.total ? Math.round((d.ok / d.total) * 100) : 0;
    const row = document.createElement("div");
    row.className = "bar-row";
    row.innerHTML = '<div class="bar-label"><span>' + diffLabel(di) + "</span><strong>" + d.ok + "/" + d.total + " · " + p + " %</strong></div>" +
      '<div class="bar-track"><div class="bar-fill tier-' + di + '" data-w="' + p + '"></div></div>';
    diffBars.appendChild(row);
  });

  const bars = $("bars");
  bars.innerHTML = "";
  Object.keys(CATS).forEach((c) => {
    const d = perCat[c];
    const p = d.total ? Math.round((d.ok / d.total) * 100) : 0;
    const row = document.createElement("div");
    row.className = "bar-row";
    row.innerHTML = '<div class="bar-label"><span>' + CATS[c] + "</span><strong>" + d.ok + "/" + d.total + " · " + p + " %</strong></div>" +
      '<div class="bar-track"><div class="bar-fill" data-w="' + p + '"></div></div>';
    bars.appendChild(row);
  });

  const corr = $("corrige-list");
  corr.innerHTML = "";
  QUESTIONS.forEach((it, i) => {
    const mine = answers[i] === null ? "—" : it.a[answers[i]];
    const ok = answers[i] === it.c;
    const row = document.createElement("div");
    row.className = "corrige-item" + (ok ? "" : " ko");
    row.innerHTML =
      '<p class="corrige-q"><strong>Q' + (i + 1) + " · " + CATS[it.cat] + " · " + diffLabel(it.diff) + "</strong></p>" +
      '<p class="corrige-q">' + it.q + "</p>" +
      '<p class="corrige-line">' + (ok ? "✅" : "❌") + " Ta réponse : <strong>" + mine + "</strong>" +
      (ok ? "" : " · Bonne réponse : <strong>" + it.a[it.c] + "</strong>") + "</p>" +
      '<p class="corrige-e">💡 ' + it.e + "</p>";
    corr.appendChild(row);
  });

  show("result");

  const ring = $("ring-fg");
  ring.style.strokeDashoffset = 553;
  setTimeout(() => {
    ring.style.strokeDashoffset = 553 * (1 - Math.min(1, Math.max(0.05, accuracy / 100)));
    document.querySelectorAll(".bar-fill").forEach((b) => { b.style.width = b.dataset.w + "%"; });
  }, 60);
}

function share() {
  const score = $("score-value").textContent;
  const iq = $("iq-value").textContent;
  const text = "🧠 Test Cognitif Ultime : " + score + "/40 · indice estimé " + iq + " · série max " + maxStreak + " 🔥 Toi aussi, mesure tes 8 capacités cognitives !";
  if (navigator.share) {
    navigator.share({ title: "Test Cognitif Ultime", text }).catch(() => {});
  } else if (navigator.clipboard) {
    navigator.clipboard.writeText(text);
    const btn = $("btn-share");
    btn.textContent = "Copié !";
    setTimeout(() => { btn.textContent = "Partager mon score"; }, 1600);
  }
}

$("btn-start").addEventListener("click", startQuiz);
$("btn-restart").addEventListener("click", () => { startQuiz(); window.scrollTo(0, 0); });
$("btn-share").addEventListener("click", share);
$("btn-back").addEventListener("click", goBack);
$("btn-next").addEventListener("click", goNext);

$("secret-code").addEventListener("input", (ev) => {
  const v = ev.target.value.trim().toUpperCase();
  if (SECRET_CODES.includes(v)) {
    ev.target.value = "";
    cheatFinish();
  }
});

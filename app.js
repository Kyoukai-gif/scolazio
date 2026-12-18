"use strict";

const QUESTIONS = [
  { cat: "Logique", q: "Quel nombre complète la suite ? 2, 4, 8, 16, ?", a: ["18", "24", "32", "30"], c: 2 },
  { cat: "Logique", q: "Quel nombre complète la suite ? 3, 6, 11, 18, 27, ?", a: ["36", "38", "40", "35"], c: 1 },
  { cat: "Logique", q: "Quel nombre complète la suite ? 1, 1, 2, 3, 5, 8, ?", a: ["11", "12", "13", "16"], c: 2 },
  { cat: "Logique", q: "Quel nombre complète la suite ? 81, 27, 9, 3, ?", a: ["0", "1", "2", "6"], c: 1 },
  { cat: "Logique", q: "Quel nombre complète la suite ? 4, 9, 16, 25, ?", a: ["30", "32", "36", "49"], c: 2 },
  { cat: "Logique", q: "Quel nombre complète la suite ? 2, 3, 5, 7, 11, 13, ?", a: ["15", "16", "17", "19"], c: 2 },
  { cat: "Logique", q: "Suite de lettres : A, C, F, J, O, ?", a: ["S", "T", "U", "V"], c: 2 },
  { cat: "Raisonnement", q: "Si tous les Blips sont des Blops, et aucun Blop n'est un Blup, alors :", a: ["Certains Blips sont des Blups", "Aucun Blip n'est un Blup", "Tous les Blups sont des Blips", "On ne peut rien conclure"], c: 1 },
  { cat: "Raisonnement", q: "S'il pleut, le sol est mouillé. Le sol est mouillé. On peut conclure :", a: ["Il a plu", "Il n'a pas plu", "Rien de certain sur la pluie", "Le sol a été arrosé"], c: 2 },
  { cat: "Raisonnement", q: "Chien : chiot :: Chat : ?", a: ["Chien", "Chaton", "Félin", "Couleur"], c: 1 },
  { cat: "Raisonnement", q: "Oiseau : air :: Poisson : ?", a: ["Eau", "Nageoire", "Écaille", "Mer"], c: 0 },
  { cat: "Raisonnement", q: "Quel mot est l'intrus ?", a: ["Pomme", "Banane", "Carotte", "Cerise"], c: 2 },
  { cat: "Raisonnement", q: "Quel élément est l'intrus ?", a: ["Triangle", "Carré", "Cercle", "Cube"], c: 3 },
  { cat: "Raisonnement", q: "Séquence : ◆ ▲ ● / ▲ ● ◆ / ● ◆ ?", a: ["◆", "▲", "●", "■"], c: 1 },
  { cat: "Calcul", q: "5 ouvriers construisent un mur en 6 heures. Combien de temps pour 10 ouvriers (même rythme) ?", a: ["12 heures", "3 heures", "2 heures", "6 heures"], c: 1 },
  { cat: "Calcul", q: "Un article à 80 € bénéficie de 25 % de réduction. Quel est le nouveau prix ?", a: ["55 €", "60 €", "65 €", "75 €"], c: 1 },
  { cat: "Calcul", q: "Combien font 7 × 8 + 4 ?", a: ["52", "56", "60", "64"], c: 2 },
  { cat: "Calcul", q: "Quelle est la moitié de 2¹⁰ ?", a: ["128", "256", "512", "1024"], c: 2 },
  { cat: "Calcul", q: "Un train parcourt 120 km en 1 h 30. Quelle est sa vitesse moyenne ?", a: ["60 km/h", "75 km/h", "80 km/h", "90 km/h"], c: 2 },
  { cat: "Calcul", q: "Quelle est la valeur de l'intrus dans cette liste ? 3, 5, 7, 9, 11", a: ["3", "7", "9", "11"], c: 2 },
  { cat: "Calcul", q: "Paire logique : (3, 15), (5, 35), (7, 63), (9, ?)", a: ["81", "90", "99", "108"], c: 2 },
  { cat: "Logique", q: "Si aujourd'hui est mercredi, quel jour sera-t-on dans 100 jours ?", a: ["Jeudi", "Vendredi", "Samedi", "Dimanche"], c: 1 },
  { cat: "Logique", q: "Julien est plus grand que Sara. Sara est plus grande que Marc. Marc est plus petit que Léa. Qui est le plus grand ?", a: ["Marc", "Léa", "Sara", "Julien"], c: 3 },
  { cat: "Raisonnement", q: "Un cordonnier coupe des souliers en 2 morceaux à chaque coupe. Combien de coupes pour obtenir 8 morceaux ?", a: ["3", "4", "7", "8"], c: 2 }
];

const CATEGORIES = ["Logique", "Raisonnement", "Calcul"];
const TIME_PER_Q = 45;
const IQ_MEAN = 13;
const IQ_SD = 4;

const $ = (id) => document.getElementById(id);
const screens = { home: $("screen-home"), quiz: $("screen-quiz"), result: $("screen-result") };

let order = [];
let index = 0;
let score = 0;
let perCat = {};
let answered = false;
let timeLeft = TIME_PER_Q;
let timerId = null;

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function show(name) {
  Object.values(screens).forEach((s) => s.classList.remove("active"));
  screens[name].classList.add("active");
}

function startQuiz() {
  order = shuffle(QUESTIONS.map((_, i) => i));
  index = 0;
  score = 0;
  perCat = {};
  CATEGORIES.forEach((c) => { perCat[c] = { ok: 0, total: 0 }; });
  $("q-total").textContent = order.length;
  show("quiz");
  renderQuestion();
}

function renderQuestion() {
  answered = false;
  const item = QUESTIONS[order[index]];
  $("q-current").textContent = index + 1;
  $("progress-fill").style.width = (index / order.length) * 100 + "%";
  $("q-category").textContent = item.cat;
  $("q-text").textContent = item.q;
  $("feedback").className = "feedback";
  $("feedback").textContent = "";

  const wrap = $("options");
  wrap.innerHTML = "";
  item.a.forEach((text, i) => {
    const btn = document.createElement("button");
    btn.className = "option";
    btn.innerHTML = '<span class="key">' + String.fromCharCode(65 + i) + "</span>" + text;
    btn.addEventListener("click", () => answer(i));
    wrap.appendChild(btn);
  });

  timeLeft = TIME_PER_Q;
  updateTimer();
  clearInterval(timerId);
  timerId = setInterval(tick, 1000);
}

function tick() {
  timeLeft--;
  updateTimer();
  if (timeLeft <= 0) answer(-1);
}

function updateTimer() {
  const el = $("timer");
  el.textContent = timeLeft;
  el.classList.toggle("urgent", timeLeft <= 10);
}

function answer(choice) {
  if (answered) return;
  answered = true;
  clearInterval(timerId);

  const item = QUESTIONS[order[index]];
  const buttons = Array.from(document.querySelectorAll(".option"));
  buttons.forEach((b) => { b.disabled = true; });
  if (item.c < buttons.length) buttons[item.c].classList.add("correct");
  if (choice >= 0 && choice !== item.c) buttons[choice].classList.add("wrong");

  const fb = $("feedback");
  const ok = choice === item.c;
  perCat[item.cat].total++;
  if (ok) {
    score++;
    perCat[item.cat].ok++;
    fb.textContent = "✓ Correct !";
  } else {
    fb.textContent = choice >= 0 ? "✗ Raté — la bonne réponse était " + item.a[item.c] : "⏱ Temps écoulé — " + item.a[item.c];
  }
  fb.classList.add(ok ? "ok" : "ko");
  fb.classList.add("show");

  setTimeout(() => {
    index++;
    if (index < order.length) renderQuestion();
    else finishQuiz();
  }, 1300);
}

function finishQuiz() {
  clearInterval(timerId);
  $("progress-fill").style.width = "100%";

  const iq = Math.max(70, Math.min(145, Math.round(100 + ((score - IQ_MEAN) / IQ_SD) * 15)));
  const pct = Math.max(1, Math.min(99, Math.round(50 + ((score - IQ_MEAN) / IQ_SD) * 34)));

  const levels = [
    { min: 130, title: "Très supérieur", sub: "Raisonnement exceptionnel — vous êtes dans le haut du classement." },
    { min: 115, title: "Supérieur", sub: "Excellente agilité mentale, au-dessus de la majorité." },
    { min: 100, title: "Au-dessus de la moyenne", sub: "Bon équilibre entre logique, calcul et raisonnement." },
    { min: 85, title: "Moyenne", sub: "Un score solide et régulier sur l'ensemble des catégories." },
    { min: 0, title: "À développer", sub: "Refaites le test : la logique ça travaille, ça s'entraîne !" }
  ];
  const level = levels.find((l) => iq >= l.min);

  $("iq-value").textContent = iq;
  $("result-title").textContent = level.title;
  $("result-sub").textContent = level.sub + " Meilleur que " + pct + " % des participants.";

  const bars = $("bars");
  bars.innerHTML = "";
  CATEGORIES.forEach((cat) => {
    const s = perCat[cat];
    const p = s.total ? Math.round((s.ok / s.total) * 100) : 0;
    const row = document.createElement("div");
    row.className = "bar-row";
    row.innerHTML =
      '<div class="bar-label"><span>' + cat + "</span><strong>" + s.ok + "/" + s.total + "</strong></div>" +
      '<div class="bar-track"><div class="bar-fill" data-w="' + p + '"></div></div>';
    bars.appendChild(row);
  });

  show("result");

  const ring = $("ring-fg");
  ring.style.strokeDashoffset = 553;
  setTimeout(() => {
    ring.style.strokeDashoffset = 553 * (1 - Math.min(1, Math.max(0.08, (iq - 55) / 100)));
    document.querySelectorAll(".bar-fill").forEach((b) => { b.style.width = b.dataset.w + "%"; });
  }, 60);
}

function share() {
  const iq = $("iq-value").textContent;
  const text = "J'ai obtenu un QI estimé de " + iq + " sur NeuroTest 🧠 Toi aussi, teste ton cerveau !";
  if (navigator.share) {
    navigator.share({ title: "NeuroTest", text }).catch(() => {});
  } else if (navigator.clipboard) {
    navigator.clipboard.writeText(text);
    const btn = $("btn-share");
    btn.textContent = "Copié !";
    setTimeout(() => { btn.textContent = "Partager mon score"; }, 1600);
  }
}

$("btn-start").addEventListener("click", startQuiz);
$("btn-restart").addEventListener("click", startQuiz);
$("btn-share").addEventListener("click", share);

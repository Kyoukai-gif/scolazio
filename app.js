"use strict";

const QUESTIONS = [
  { cat: "Logique", q: "Quel nombre complète la suite ? 2, 4, 8, 16, ?", a: ["18", "24", "32", "30"], c: 2, e: "Chaque terme double le précédent." },
  { cat: "Logique", q: "Quel nombre complète la suite ? 3, 6, 11, 18, 27, ?", a: ["36", "38", "40", "35"], c: 1, e: "Les écarts augmentent de 2 : +3, +5, +7, +9, +11." },
  { cat: "Logique", q: "Quel nombre complète la suite ? 1, 1, 2, 3, 5, 8, ?", a: ["11", "12", "13", "16"], c: 2, e: "Suite de Fibonacci : chaque terme est la somme des deux précédents." },
  { cat: "Logique", q: "Quel nombre complète la suite ? 81, 27, 9, 3, ?", a: ["0", "1", "2", "6"], c: 1, e: "On divise par 3 à chaque étape." },
  { cat: "Logique", q: "Quel nombre complète la suite ? 4, 9, 16, 25, ?", a: ["30", "32", "36", "49"], c: 2, e: "Ce sont les carrés parfaits : 2², 3², 4², 5², 6²." },
  { cat: "Logique", q: "Quel nombre complète la suite ? 2, 3, 5, 7, 11, 13, ?", a: ["15", "16", "17", "19"], c: 2, e: "Ce sont les nombres premiers consécutifs." },
  { cat: "Logique", q: "Suite de lettres : A, C, F, J, O, ?", a: ["S", "T", "U", "V"], c: 2, e: "On saute 1, 2, 3, 4 puis 5 lettres entre chaque." },
  { cat: "Logique", q: "Si aujourd'hui est mercredi, quel jour sera-t-on dans 100 jours ?", a: ["Jeudi", "Vendredi", "Samedi", "Dimanche"], c: 1, e: "100 = 14 × 7 + 2, donc 2 jours après mercredi." },
  { cat: "Logique", q: "Julien est plus grand que Sara. Sara est plus grande que Léa. Léa est plus grande que Marc. Qui est le plus grand ?", a: ["Marc", "Léa", "Sara", "Julien"], c: 3, e: "En chaînant les inégalités : Julien > Sara > Léa > Marc." },
  { cat: "Raisonnement", q: "Si tous les Blips sont des Blops, et aucun Blop n'est un Blup, alors :", a: ["Certains Blips sont des Blups", "Aucun Blip n'est un Blup", "Tous les Blups sont des Blips", "On ne peut rien conclure"], c: 1, e: "Syllogisme : les Blips sont des Blops, et aucun Blop n'est un Blup." },
  { cat: "Raisonnement", q: "S'il pleut, le sol est mouillé. Le sol est mouillé. On peut conclure :", a: ["Il a plu", "Il n'a pas plu", "Rien de certain sur la pluie", "Le sol a été arrosé"], c: 2, e: "Le sol peut être mouillé pour une autre raison : on ne conclut rien." },
  { cat: "Raisonnement", q: "Chien : chiot :: Chat : ?", a: ["Chien", "Chaton", "Félin", "Couleur"], c: 1, e: "Relation parent → petit." },
  { cat: "Raisonnement", q: "Oiseau : air :: Poisson : ?", a: ["Eau", "Nageoire", "Écaille", "Mer"], c: 0, e: "Relation animal → milieu de déplacement." },
  { cat: "Raisonnement", q: "Quel mot est l'intrus ?", a: ["Pomme", "Banane", "Carotte", "Cerise"], c: 2, e: "La carotte est un légume, les trois autres sont des fruits." },
  { cat: "Raisonnement", q: "Quel élément est l'intrus ?", a: ["Triangle", "Carré", "Cercle", "Cube"], c: 3, e: "Le cube est la seule forme en 3 dimensions." },
  { cat: "Raisonnement", q: "Une corde est coupée en 2 morceaux à chaque coupe. Combien de coupes pour obtenir 8 morceaux ?", a: ["3", "4", "7", "8"], c: 2, e: "n morceaux demandent n − 1 coupes." },
  { cat: "Langage", q: "Quel mot est le synonyme de « rapide » ?", a: ["Vif", "Lent", "Lourd", "Triste"], c: 0, e: "Vif et rapide ont le même sens." },
  { cat: "Langage", q: "Quel mot est le contraire de « provisoire » ?", a: ["Temporaire", "Définitif", "Fragile", "Court"], c: 1, e: "Provisoire ≠ définitif : ce sont des antonymes." },
  { cat: "Langage", q: "Quel mot ne désigne pas une émotion ?", a: ["Colère", "Joie", "Table", "Peur"], c: 2, e: "La table est un objet, les autres sont des émotions." },
  { cat: "Langage", q: "Livre : chapitre :: Film : ?", a: ["Acteur", "Scène", "Écran", "Réalisateur"], c: 1, e: "Relation tout → partie : un film se compose de scènes." },
  { cat: "Langage", q: "Pied : chaussure :: Main : ?", a: ["Bague", "Montre", "Gant", "Doigt"], c: 2, e: "On chausse son pied, on gante sa main." },
  { cat: "Langage", q: "Quelle phrase est correctement écrite ?", a: ["Il mange beaucoup.", "Il mange beaucoups.", "Il mangent beaucoup.", "Il mange beaucoupe."], c: 0, e: "« Beaucoup » est invariable et ne prend jamais de s." },
  { cat: "Langage", q: "Quel est le pluriel de « cheval » ?", a: ["Chevals", "Chevaux", "Chevales", "Chevaus"], c: 1, e: "Les noms en -al font leur pluriel en -aux." },
  { cat: "Compréhension", q: "Marie a 3 fois plus de billes que Paul. Ensemble ils en ont 48. Combien Paul en a-t-il ?", a: ["8", "12", "16", "24"], c: 1, e: "Paul a x, Marie 3x : 4x = 48, donc x = 12." },
  { cat: "Compréhension", q: "Léa part à 9 h, marche 2 h jusqu'au lac, y reste 1 h 30, puis rentre en 1 h. À quelle heure est-elle de retour ?", a: ["12 h 30", "13 h", "13 h 30", "14 h"], c: 2, e: "9 h + 2 h + 1 h 30 + 1 h = 13 h 30." },
  { cat: "Compréhension", q: "Dans une course, tu dépasses le deuxième. Quelle est ta position ?", a: ["Premier", "Deuxième", "Troisième", "Impossible à dire"], c: 1, e: "En dépassant le 2ᵉ, tu prends sa place : 2ᵉ." },
  { cat: "Compréhension", q: "Un médecin te donne 3 comprimés, à prendre un toutes les 30 minutes. Combien de temps dure le traitement ?", a: ["30 min", "1 h", "1 h 30", "2 h"], c: 1, e: "Comprimés à 0 min, 30 min et 60 min : 1 heure au total." },
  { cat: "Compréhension", q: "Un fermier a 17 moutons. Tous sauf 9 meurent. Combien lui en reste-t-il ?", a: ["8", "9", "17", "0"], c: 1, e: "« Tous sauf 9 » : les 9 survivent." },
  { cat: "Compréhension", q: "« Ce film est à ne pas manquer » signifie :", a: ["Le film est interdit", "Il faut le voir", "Le film est mauvais", "Il est introuvable"], c: 1, e: "C'est une recommandation : le film vaut le détour." },
  { cat: "Compréhension", q: "Tu prêtes 20 € à Karim. Il te rend 15 €. Combien te doit-il encore ?", a: ["3 €", "5 €", "15 €", "35 €"], c: 1, e: "20 − 15 = 5 € restants." },
  { cat: "Calcul", q: "5 ouvriers construisent un mur en 6 heures. Combien de temps pour 10 ouvriers (même rythme) ?", a: ["12 heures", "3 heures", "2 heures", "6 heures"], c: 1, e: "Deux fois plus d'ouvriers → deux fois moins de temps." },
  { cat: "Calcul", q: "Un article à 80 € bénéficie de 25 % de réduction. Quel est le nouveau prix ?", a: ["55 €", "60 €", "65 €", "75 €"], c: 1, e: "25 % de 80 = 20, donc 80 − 20 = 60 €." },
  { cat: "Calcul", q: "Combien font 7 × 8 + 4 ?", a: ["52", "56", "60", "64"], c: 2, e: "La multiplication est prioritaire : 56 + 4 = 60." },
  { cat: "Calcul", q: "Quelle est la moitié de 2¹⁰ ?", a: ["128", "256", "512", "1024"], c: 2, e: "2¹⁰ = 1024, donc la moitié est 2⁹ = 512." },
  { cat: "Calcul", q: "Un train parcourt 120 km en 1 h 30. Quelle est sa vitesse moyenne ?", a: ["60 km/h", "75 km/h", "80 km/h", "90 km/h"], c: 2, e: "120 ÷ 1,5 = 80 km/h." },
  { cat: "Calcul", q: "Quel est l'intrus dans cette liste ? 3, 5, 7, 9, 11", a: ["3", "7", "9", "11"], c: 2, e: "9 = 3 × 3 n'est pas premier, contrairement aux autres." },
  { cat: "Calcul", q: "Paire logique : (3, 15), (5, 35), (7, 63), (9, ?)", a: ["81", "90", "99", "108"], c: 2, e: "Le second nombre vaut n × (n + 2) : 9 × 11 = 99." },
  { cat: "Spatial", q: "Séquence : ◆ ▲ ● / ▲ ● ◆ / ● ◆ ?", a: ["◆", "▲", "●", "■"], c: 1, e: "Chaque ligne regroupe les 3 mêmes symboles, décalés d'un cran." },
  { cat: "Spatial", q: "Rotation : ↑ → ↓ ← … puis ?", a: ["↑", "→", "↓", "↗"], c: 0, e: "La flèche tourne de 90° à chaque étape : après ←, elle remonte." },
  { cat: "Spatial", q: "Motif : ⬛⬜⬛ / ⬜⬛⬜ / ⬛⬜ ?", a: ["⬜", "⬛", "◆", "⬤"], c: 1, e: "Les lignes alternent : noir-blanc-noir, puis blanc-noir-blanc." }
];

const CATEGORIES = ["Logique", "Raisonnement", "Langage", "Compréhension", "Calcul", "Spatial"];
const QUIZ_SIZE = 40;
const TIME_PER_Q = 45;
const IQ_MEAN = 13;
const IQ_SD = 4;

const $ = (id) => document.getElementById(id);
const screens = { home: $("screen-home"), quiz: $("screen-quiz"), result: $("screen-result") };

let order = [];
let index = 0;
let score = 0;
let points = 0;
let streak = 0;
let maxStreak = 0;
let fastest = null;
let perCat = {};
let timeouts = 0;
let fastCorrect = 0;
let lastGrade = "—";
let answered = false;
let timeLeft = TIME_PER_Q;
let timerId = null;
let questionStart = 0;
let totalTime = 0;

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickQuestions() {
  return shuffle(QUESTIONS.map((_, i) => i)).slice(0, QUIZ_SIZE);
}

function show(name) {
  Object.values(screens).forEach((s) => s.classList.remove("active"));
  screens[name].classList.add("active");
}

function startQuiz() {
  order = pickQuestions();
  index = 0;
  score = 0;
  points = 0;
  streak = 0;
  maxStreak = 0;
  fastest = null;
  totalTime = 0;
  timeouts = 0;
  fastCorrect = 0;
  perCat = {};
  CATEGORIES.forEach((c) => { perCat[c] = { ok: 0, total: 0 }; });
  $("q-total").textContent = order.length;
  $("hud-points").textContent = "0";
  updateStreak(0);
  show("quiz");
  renderQuestion();
}

function updateStreak(value) {
  const chip = $("hud-streak");
  chip.textContent = value >= 3 ? "🔥 " + value : "×" + value;
  chip.classList.toggle("hot", value >= 3);
}

function renderQuestion() {
  answered = false;
  const item = QUESTIONS[order[index]];
  $("q-current").textContent = index + 1;
  $("progress-fill").style.width = (index / order.length) * 100 + "%";
  $("q-category").textContent = item.cat;
  $("q-text").textContent = item.q;
  const fb = $("feedback");
  fb.className = "feedback";
  fb.innerHTML = "";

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
  questionStart = Date.now();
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

function qualification(ok, fast, timedOut) {
  if (timedOut) return "⏱ Trop tard";
  if (ok && fast) return "⚡ Réflexe éclair";
  if (ok && streak >= 5) return "🚀 En feu !";
  if (ok && streak >= 3) return "🔥 Série de " + streak;
  if (ok) return "✅ Bien joué";
  return "💡 À retenir";
}

function answer(choice) {
  if (answered) return;
  answered = true;
  clearInterval(timerId);

  const item = QUESTIONS[order[index]];
  const seconds = Math.min(TIME_PER_Q, Math.max(1, Math.round((Date.now() - questionStart) / 1000)));
  const ok = choice === item.c;
  const timedOut = choice < 0;
  const fast = seconds <= 8;

  perCat[item.cat].total++;
  totalTime += seconds;
  if (timedOut) timeouts++;
  if (ok) {
    score++;
    streak++;
    maxStreak = Math.max(maxStreak, streak);
    perCat[item.cat].ok++;
    if (fast) fastCorrect++;
    const gained = 100 + timeLeft * 2;
    points += gained;
    $("hud-points").textContent = String(points);
    if (fastest === null || seconds < fastest) fastest = seconds;
  } else {
    streak = 0;
  }
  updateStreak(streak);

  const buttons = Array.from(document.querySelectorAll(".option"));
  buttons.forEach((b) => { b.disabled = true; });
  if (item.c < buttons.length) buttons[item.c].classList.add("correct");
  if (choice >= 0 && choice !== item.c) buttons[choice].classList.add("wrong");

  const fb = $("feedback");
  const badge = qualification(ok, fast, timedOut);
  fb.innerHTML = '<span class="badge ' + (ok ? "ok" : "ko") + '">' + badge + "</span>" +
    (ok ? "" : '<span class="answer-ref">Réponse : ' + item.a[item.c] + "</span>") +
    '<span class="explain">' + item.e + "</span>" +
    (ok ? '<span class="gained">+' + (100 + timeLeft * 2) + " pts</span>" : "");
  fb.classList.add("show");

  setTimeout(() => {
    index++;
    if (index < order.length) renderQuestion();
    else finishQuiz();
  }, 1800);
}

function finishQuiz() {
  clearInterval(timerId);
  $("progress-fill").style.width = "100%";

  const total = order.length;
  const accuracy = Math.round((score / total) * 100);
  const avgSec = total ? Math.round(totalTime / total) : 0;
  const mm = Math.floor(totalTime / 60);
  const ss = String(totalTime % 60).padStart(2, "0");
  const grade = accuracy >= 90 ? "A+" : accuracy >= 75 ? "A" : accuracy >= 60 ? "B" : accuracy >= 45 ? "C" : "D";
  lastGrade = grade;
  const speedLabel = avgSec <= 6 ? "⚡ Éclair" : avgSec <= 12 ? "🚀 Rapide" : avgSec <= 20 ? "🚶 Réfléchi" : "🐢 Méthodique";
  const iq = Math.max(70, Math.min(145, Math.round(100 + ((score - IQ_MEAN) / IQ_SD) * 15)));
  const pct = Math.max(1, Math.min(99, Math.round(50 + ((score - IQ_MEAN) / IQ_SD) * 34)));

  const levels = [
    { min: 130, title: "Très supérieur", sub: "Raisonnement exceptionnel — le haut du classement." },
    { min: 115, title: "Supérieur", sub: "Excellente agilité mentale, au-dessus de la majorité." },
    { min: 100, title: "Au-dessus de la moyenne", sub: "Bel équilibre entre logique, langage et calcul." },
    { min: 85, title: "Moyenne", sub: "Un score solide et régulier sur l'ensemble du test." },
    { min: 0, title: "À développer", sub: "La logique, ça s'entraîne : retente ta chance !" }
  ];
  const level = levels.find((l) => iq >= l.min);

  $("iq-value").textContent = iq;
  $("result-title").textContent = level.title;
  $("result-sub").textContent = level.sub + " Meilleur que " + pct + " % des participants.";

  const stats = [
    { k: "🎯", label: "Précision", v: accuracy + " %" },
    { k: "🏅", label: "Points", v: String(points) },
    { k: "🎖", label: "Note", v: grade },
    { k: "✅", label: "Bonnes réponses", v: score + "/" + total },
    { k: "🔥", label: "Série max", v: String(maxStreak) },
    { k: "⚡", label: "Réponse éclair", v: fastest === null ? "—" : fastest + " s" },
    { k: "🧮", label: "Temps moyen", v: avgSec + " s / question" },
    { k: "⏱", label: "Temps total", v: mm + " min " + ss + " s" },
    { k: "⏳", label: "Temps écoulés", v: String(timeouts) }
  ];

  const grid = $("stats-grid");
  grid.innerHTML = "";
  stats.forEach((s) => {
    const cell = document.createElement("div");
    cell.className = "stat";
    cell.innerHTML = '<span class="stat-ico">' + s.k + '</span><strong>' + s.v + '</strong><span class="stat-label">' + s.label + "</span>";
    grid.appendChild(cell);
  });

  let bestCat = null;
  let worstCat = null;
  CATEGORIES.forEach((cat) => {
    const s = perCat[cat];
    if (!s.total) return;
    const p = s.ok / s.total;
    if (!bestCat || p > bestCat.p) bestCat = { cat: cat, p: p, ok: s.ok, total: s.total };
    if (!worstCat || p < worstCat.p) worstCat = { cat: cat, p: p, ok: s.ok, total: s.total };
  });

  const profile = $("profile");
  profile.innerHTML = "";
  const profItems = [
    { ico: "💪", label: "Point fort", val: bestCat ? bestCat.cat + " (" + Math.round(bestCat.p * 100) + " %)" : "—" },
    { ico: "🎓", label: "À travailler", val: worstCat ? worstCat.cat + " (" + Math.round(worstCat.p * 100) + " %)" : "—" },
    { ico: "⚙️", label: "Rythme", val: speedLabel },
    { ico: "🧠", label: "Sous pression", val: fastCorrect + " réponse" + (fastCorrect > 1 ? "s" : "") + " éclair(s)" }
  ];
  profItems.forEach((p) => {
    const cell = document.createElement("div");
    cell.className = "prof-cell";
    cell.innerHTML = '<span class="prof-ico">' + p.ico + '</span><span class="prof-label">' + p.label + '</span><strong class="prof-val">' + p.val + "</strong>";
    profile.appendChild(cell);
  });

  const bars = $("bars");
  bars.innerHTML = "";
  CATEGORIES.forEach((cat) => {
    const s = perCat[cat];
    if (!s.total) return;
    const p = Math.round((s.ok / s.total) * 100);
    const row = document.createElement("div");
    row.className = "bar-row";
    row.innerHTML =
      '<div class="bar-label"><span>' + cat + "</span><strong>" + p + " %</strong></div>" +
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
  const text = "🧠 NeuroTest : QI estimé " + iq + " · " + score + "/" + order.length + " (" + lastGrade + ") · " + maxStreak + " réponses d'affilée 🔥 Toi aussi, teste ton cerveau !";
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

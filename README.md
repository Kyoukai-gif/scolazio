# Scolazio

Application web de révision scolaire intelligente : l'élève importe ses cours (photos, PDF ou texte), et Scolazio les transforme en parcours de révision interactifs façon Duolingo — niveaux, XP, vies, exercices corrigés avec explications et suivi de maîtrise par notion.

## Stack

- **Next.js 15** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS 4** (design mobile-first, mobile → desktop)
- **Prisma** + SQLite en développement (le schéma migre vers PostgreSQL en production : changer `provider` dans `prisma/schema.prisma` et `DATABASE_URL`)
- **IA** : API Mistral (OCR multimodal + génération d'exercices), activée par variable d'environnement. Sans clé, un générateur local analyse le texte collé du cours — l'interface indique toujours quel moteur a été utilisé.

## Démarrage

```bash
npm install
cp .env.example .env        # renseigner DATABASE_URL et éventuellement MISTRAL_API_KEY
npx prisma db push
npm run dev
```

## Configuration IA

| Variable | Rôle |
|---|---|
| `MISTRAL_API_KEY` | Clé API Mistral. Sans elle, l'app bascule sur le générateur local (texte collé par l'élève). |
| `MISTRAL_OCR_MODEL` | Modèle d'OCR (`mistral-ocr-latest` par défaut). |
| `MISTRAL_TEXT_MODEL` | Modèle de structuration/génération (`mistral-large-latest` par défaut). |

Le pipeline IA : OCR des documents → structuration du cours (chapters, notions, définitions, dates, formules) → génération de questions avec explications → construction du parcours adapté à la note cible, au temps quotidien et aux notions difficiles déclarées. Le contenu exact du cours est préservé ; rien n'est inventé.

## Fonctionnalités

- **Matières** : CRUD complet (nom, couleur, icône), cours et documents rattachés (JPG/PNG/PDF, drag & drop ou caméra).
- **Contrôles** : assistant en 4 étapes (cours → objectifs → temps → génération), modification, suppression, recommencer un parcours.
- **Parcours** : 5 niveaux × 5 activités, chemin vertical cliquable, déblocage progressif, XP et durées adaptés aux objectifs.
- **Exercices** : QCM, vrai/faux, réponses courtes, texte à trous, associations, définitions, calcul, compréhension, questions ouvertes, tests chronométrés. Correction expliquée côté serveur (les réponses ne sont jamais envoyées au client).
- **Gamification** : XP, vies avec régénération, badges, séries de jours.
- **Progression** : maîtrise par notion (5 niveaux), précision, erreurs récurrentes avec entraînement ciblé, graphique XP.

## Sécurité

- Clés API uniquement côté serveur (variables d'environnement).
- Session httpOnly par cookie ; toutes les données sont scopées par utilisateur à chaque requête.
- Fichiers importés : types et tailles validés (JPG/PNG/PDF, 12 Mo max), stockage privé servi par route authentifiée.

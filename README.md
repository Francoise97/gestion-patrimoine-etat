# Patrimoine Togo - Gestion du patrimoine de l'État

Plateforme web de gestion des biens de l'État togolais : inventaire, affectations aux ministères, suivi de la maintenance et validation des biens proposés par les clients.

> Projet pédagogique réalisé dans le cadre de la formation en développement informatique. Les données sont des **données de démonstration** et le site est **non officiel**.

## Table des matières

1. [Contexte et objectifs](#1-contexte-et-objectifs)
2. [Fonctionnalités](#2-fonctionnalités)
3. [Architecture](#3-architecture)
4. [Technologies](#4-technologies)
5. [Structure du projet](#5-structure-du-projet)
6. [Installation et lancement](#6-installation-et-lancement)
7. [Variables d'environnement](#7-variables-denvironnement)
8. [Rôles et comptes de démonstration](#8-rôles-et-comptes-de-démonstration)
9. [Documentation de l'API](#9-documentation-de-lapi)
10. [Conception](#10-conception)
11. [Tests manuels](#11-tests-manuels)
12. [Conventions et normalisation](#12-conventions-et-normalisation)
13. [Déploiement](#13-déploiement)
14. [Auteure](#14-auteure)

## 1. Contexte et objectifs

Le suivi des biens de l'État (bâtiments, véhicules, matériel informatique, mobilier, équipements) est souvent dispersé : pertes d'information, doublons, absence de traçabilité.

**Objectifs :**
- centraliser l'inventaire de tous les biens ;
- suivre l'affectation des biens aux ministères et services ;
- tracer l'historique de chaque bien (mouvements, pannes, réforme, cession) ;
- fournir des statistiques pour la prise de décision ;
- contrôler l'enregistrement des biens par un circuit de validation.

L'analyse détaillée du besoin se trouve dans [`docs/01-analyse-du-besoin.md`](docs/01-analyse-du-besoin.md).

## 2. Fonctionnalités

Une **seule page de connexion** sert aux clients et à l'administrateur. Après la connexion, le menu et les pages accessibles dépendent du rôle.

| Domaine | Fonctionnalités |
|---|---|
| Authentification | connexion unique, création de compte client depuis la page de connexion, déconnexion |
| Espace client | proposer un bien, suivre ses demandes (« En attente », « Approuvée », « Refusée »), voir le motif en cas de refus |
| Espace administrateur | page **Administration** (vue d'ensemble), page **Validation**, page **Clients** (liste des clients inscrits), notification à chaque nouvelle demande |
| Inventaire | liste paginée, recherche, filtres (catégorie, état, statut), ajout, modification, suppression |
| Validation | un client propose un bien ; l'administrateur l'examine, corrige ses données si besoin, l'enregistre dans l'inventaire ou le refuse avec un **motif obligatoire** |
| Affectations | affecter un bien à un ministère, le transférer, consulter son historique |
| Sorties | réforme ou cession d'un bien (il ne peut plus être affecté) |
| Maintenance | signalement des pannes et suivi de leur traitement |
| Tableau de bord | nombre de biens, valeur totale, répartition par catégorie, pannes par mois, derniers mouvements |
| Sécurité | droits par rôle contrôlés par le site **et** par le serveur |

**Circuit de validation :**

```
Client : propose un bien  →  Administrateur : examine  →  Bien enregistré à l'inventaire
                                       └─────────────→  Demande refusée (motif visible par le client)
```

**Règles de gestion principales :**
- un bien appartient à une seule catégorie ;
- un bien est affecté à un seul service à la fois (l'ancienne affectation est clôturée lors d'un transfert) ;
- un bien réformé ou cédé ne peut plus être affecté ;
- un bien proposé par un client n'est enregistré qu'après approbation de l'administrateur ;
- un refus doit être justifié par un motif, visible par le client ;
- le code d'inventaire est unique.

## 3. Architecture

L'application suit une **architecture micro-services** conteneurisée avec Docker. Le navigateur ne parle qu'à un point d'entrée unique (le gateway nginx). Chaque service possède sa propre base de données.

```mermaid
flowchart TD
    UI["Interface React<br/>localhost:5173"] --> GW["Gateway Nginx<br/>localhost:8080 · préfixe /api"]
    GW --> AUTH["auth-service<br/>comptes, jetons"]
    GW --> PAT["patrimoine-service<br/>biens, catégories, demandes"]
    GW --> AFF["affectation-service<br/>affectations, pannes, historique"]
    PAT -- "vérifie le jeton" --> AUTH
    AFF -- "vérifie le jeton" --> AUTH
    AFF -- "interroge les biens" --> PAT
    AUTH --> DB[("PostgreSQL 16<br/>auth_db · patrimoine_db · affectation_db")]
    PAT --> DB
    AFF --> DB
```

| Service | Responsabilité | Base |
|---|---|---|
| `auth-service` | inscription, connexion, jetons Sanctum, liste des utilisateurs (administrateur) | `auth_db` |
| `patrimoine-service` | biens, catégories, statistiques, demandes de biens et leur validation | `patrimoine_db` |
| `affectation-service` | services, affectations, historique, pannes et maintenances | `affectation_db` |
| `gateway` | point d'entrée unique, redirige `/api/...` vers le bon service | - |
| `frontend` | interface utilisateur | - |
| `postgres` | un serveur PostgreSQL, une base par service, non publié à l'extérieur | volume `pgdata` |

Les services valident le jeton Bearer auprès d'`auth-service`. `affectation-service` transmet ce jeton à `patrimoine-service` pour lire les biens. Aucun service n'accède à la base d'un autre.

## 4. Technologies

- **Backend** : Laravel (PHP), Laravel Sanctum pour l'authentification par jeton
- **Frontend** : React, Vite, React Router
- **Base de données** : PostgreSQL 16
- **Conteneurisation** : Docker et Docker Compose
- **Gateway** : Nginx
- **Modélisation** : UML avec PlantUML

## 5. Structure du projet

```
.
├── docker-compose.yml        # orchestration de tous les conteneurs
├── database/init.sql         # création des trois bases au premier démarrage
├── gateway/nginx.conf        # routage /api vers les services
├── frontend/                 # application React (Vite)
│   └── src/
│       ├── pages/            # une page par écran
│       ├── components/       # composants partagés
│       ├── api.js            # appels HTTP avec jeton
│       └── auth.jsx          # session et rôles
├── services/
│   ├── auth-service/
│   ├── patrimoine-service/
│   └── affectation-service/
└── docs/                     # analyse du besoin, UML, guide, fiche technique
```

## 6. Installation et lancement

### Prérequis
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (moteur démarré)
- [Git](https://git-scm.com/)
- Pour le développement du frontend seulement : [Node.js](https://nodejs.org/) 22 ou plus

### Lancement complet avec Docker

```bash
git clone https://github.com/Francoise97/gestion-patrimoine-etat.git
cd gestion-patrimoine-etat
cp .env.example .env        # Windows (PowerShell ou cmd) : copy .env.example .env
docker compose up --build -d
```

Le fichier `.env` contient le mot de passe PostgreSQL local (`DB_PASSWORD`). Il n'est **pas versionné** : seul `.env.example` est dans le dépôt. Choisissez votre propre valeur avant le premier lancement.

La première construction prend plusieurs minutes. Au démarrage, chaque service Laravel crée ses tables (migrations) et ses données de départ (seeders) automatiquement.

| Accès | Adresse |
|---|---|
| Site | http://localhost:5173 |
| API (via le gateway) | http://localhost:8080/api |

> Si un service a été recréé, redémarrer le gateway pour qu'il retrouve les nouvelles adresses : `docker compose restart gateway`.

Arrêt : `docker compose down` (les données sont conservées dans le volume `pgdata`).

### Développement du frontend

```bash
docker compose up -d postgres auth-service patrimoine-service affectation-service gateway
docker compose stop frontend
cd frontend
npm install
npm run dev
```

Le serveur Vite redirige `/api` vers le gateway (`http://127.0.0.1:8080`).

### Vérification du code

```bash
cd frontend
npm run lint
```

## 7. Variables d'environnement

Définies dans `docker-compose.yml` :

| Variable | Service | Rôle |
|---|---|---|
| `DB_CONNECTION`, `DB_HOST`, `DB_PORT` | services Laravel | connexion à PostgreSQL |
| `DB_DATABASE` | services Laravel | `auth_db`, `patrimoine_db` ou `affectation_db` |
| `DB_USERNAME`, `DB_PASSWORD` | services Laravel | identifiants PostgreSQL (`DB_PASSWORD` est lu dans le fichier `.env` à la racine) |
| `DB_URL`, `DB_SSLMODE` | services Laravel (hébergement) | chaîne de connexion Neon et chiffrement SSL en production |
| `AUTH_SERVICE_URL` | patrimoine, affectation | adresse d'auth-service (validation du jeton) |
| `PATRIMOINE_SERVICE_URL` | affectation | adresse de patrimoine-service |
| `API_URL` | frontend | adresse du gateway pour le proxy de Vite |

> Aucun secret n'est écrit dans le dépôt : en local, le mot de passe vient du fichier `.env` (ignoré par Git) ; en production, il vient des variables d'environnement de l'hébergeur.

## 8. Rôles et comptes de démonstration

| Rôle | Droits |
|---|---|
| `admin` | tout gérer, valider ou refuser les demandes, voir les clients inscrits, créer des utilisateurs |
| `gestionnaire` | gérer les biens, les affectations et la maintenance |
| `agent` (le **client**) | proposer un bien, suivre ses demandes, signaler une panne |
| `auditeur` | consulter en lecture seule |

Le compte créé depuis la page de connexion reçoit toujours le rôle `agent` : c'est le **client** de la plateforme.

| Compte | Identifiant | Mot de passe | Connexion |
|---|---|---|---|
| Administrateur | `admin@patrimoine.gov` | `Admin@1234` | `/login` |
| Client | créer un compte (« Créer un compte ») | au choix (8 caractères minimum) | `/login` |

> Compte de démonstration : à changer avant toute mise en production.

## 9. Documentation de l'API

Toutes les routes passent par le gateway (`http://localhost:8080`) et, sauf l'inscription et la connexion, exigent l'en-tête `Authorization: Bearer <jeton>`.

### Authentification (`/api/auth`)

| Méthode | Route | Rôle requis | Description |
|---|---|---|---|
| POST | `/api/auth/register` | public | crée un compte (rôle agent, c'est-à-dire client) |
| POST | `/api/auth/login` | public | retourne l'utilisateur et le jeton |
| POST | `/api/auth/logout` | connecté | annule le jeton |
| GET | `/api/auth/me` | connecté | profil de l'utilisateur |
| GET / POST | `/api/auth/users` | admin | liste et création d'utilisateurs (la page **Clients** utilise cette liste) |

### Patrimoine

| Méthode | Route | Rôle requis | Description |
|---|---|---|---|
| GET | `/api/categories` | connecté | liste des catégories |
| POST / PUT / DELETE | `/api/categories` | admin, gestionnaire | gestion des catégories |
| GET | `/api/biens` | connecté | liste paginée (`search`, `categorie_id`, `etat`, `statut`, `page`) |
| GET | `/api/biens/{id}` | connecté | détail d'un bien |
| GET | `/api/biens/stats` | connecté | statistiques du tableau de bord |
| POST / PUT / DELETE | `/api/biens` | admin, gestionnaire | gestion des biens |
| GET | `/api/demandes` | connecté | demandes (toutes pour l'admin, les siennes sinon) |
| POST | `/api/demandes` | agent, gestionnaire | propose un bien |
| GET | `/api/demandes/compte` | admin | nombre de demandes en attente (alimente la notification) |
| POST | `/api/demandes/{id}/approuver` | admin | approuve et crée le bien |
| POST | `/api/demandes/{id}/rejeter` | admin | refuse la demande avec un motif (`motif_rejet`), visible par le client |

### Affectations

| Méthode | Route | Rôle requis | Description |
|---|---|---|---|
| GET | `/api/affectations` | connecté | liste (`bien_id`, `service_id`, `en_cours`) |
| POST | `/api/affectations` | admin, gestionnaire | affecte ou transfère un bien |
| GET | `/api/affectations/courantes` | connecté | affectations en cours |
| GET | `/api/affectations/stats` | connecté | pannes par mois, derniers mouvements |
| GET / POST | `/api/affectations/services` | connecté / admin, gestionnaire | ministères et services |
| GET | `/api/affectations/bien/{id}/historique` | connecté | historique d'un bien |
| POST | `/api/affectations/bien/{id}/sortie` | admin, gestionnaire | réforme ou cession (`statut` : `reforme` ou `cede`) |
| GET / POST | `/api/affectations/maintenances` | connecté | pannes (tout utilisateur peut en signaler) |
| PUT | `/api/affectations/maintenances/{id}` | admin, gestionnaire | change le statut d'une panne |

**Codes de réponse :** `200` succès, `201` créé, `401` non authentifié, `403` rôle insuffisant, `404` introuvable, `422` données invalides ou règle de gestion non respectée.

## 10. Conception

Les documents de conception sont dans [`docs/`](docs/) :

- [Analyse du besoin](docs/01-analyse-du-besoin.md)
- Diagramme de cas d'utilisation : `docs/uml/01-cas-utilisation`
- Diagramme de classes : `docs/uml/02-diagramme-classes`
- Diagramme de séquence (affectation d'un bien) : `docs/uml/03-sequence-affectation`
- Diagramme de déploiement : `docs/uml/04-deploiement`

Chaque diagramme existe en source PlantUML (`.puml`) et en image (`.png`).

## 11. Tests manuels

1. Ouvrir `/login`, cliquer sur « Créer un compte » et créer un compte client.
2. Dans **Mes biens et demandes**, envoyer un bien (par exemple `INF-2026-001`, Ordinateur portable HP ProBook) : la demande est « En attente ».
3. Se déconnecter, puis se connecter avec le compte administrateur sur `/login` : la notification signale la nouvelle demande.
4. Ouvrir **Validation**, sélectionner la demande et l'enregistrer : le bien apparaît dans l'**Inventaire**.
5. Envoyer un second bien avec le compte client, puis le refuser en administrateur en saisissant un motif : sans motif, le refus est bloqué.
6. Revenir côté client : la demande affiche « Refusée » et le motif en rouge.
7. Ouvrir la page **Clients** (administrateur) : le compte créé y figure.
8. Affecter le bien enregistré à un ministère, puis le transférer : l'historique montre deux lignes, dont une clôturée.
9. Réformer le bien, puis tenter de l'affecter : le serveur refuse (`422`).
10. Avec un compte client, ouvrir `/validation` : redirection vers son espace, et l'API répond `403`.

## 12. Conventions et normalisation

**Git**
- branche principale : `main` ;
- messages de commit au format [Conventional Commits](https://www.conventionalcommits.org/fr/) : `feat:`, `fix:`, `docs:`, `refactor:`, `chore:` ;
- un commit par étape terminée.

**Code**
- PHP : PSR-12, modèles au singulier (`Bien`), contrôleurs suffixés `Controller` ;
- JavaScript : composants React en `PascalCase`, fonctions et variables en `camelCase`, contrôle par `oxlint` ;
- API REST : ressources au pluriel, réponses en JSON, codes HTTP normalisés ;
- base de données : tables au pluriel en minuscules, clés étrangères suffixées `_id` ;
- codes d'inventaire : `TYPE-ANNÉE-NUMÉRO` (exemple : `INF-2026-001`).

**Sécurité**
- aucun secret dans le dépôt : seuls les fichiers `.env.example` sont versionnés ;
- validation des données côté serveur ;
- un service n'accède jamais à la base d'un autre service.

**Documentation** : README normalisé (ce document), conception en UML, commentaires en français pour les règles de gestion.

## 13. Déploiement

**Lien de la plateforme hébergée : <https://gestion-patrimoine-etat.vercel.app>**

Compte administrateur de démonstration : `admin@patrimoine.gov` / `Admin@1234`. Les clients créent leur compte depuis la page de connexion.

> La plateforme utilise des offres **gratuites**. Après environ 15 minutes sans visite, les services se mettent en veille : le premier chargement peut durer jusqu'à une minute, puis tout redevient rapide.

### Architecture d'hébergement

```mermaid
flowchart TD
    NAV["Navigateur"] --> V["Vercel<br/>frontend React + redirections (vercel.json)"]
    V -- "/api/auth" --> A["Render<br/>auth-service"]
    V -- "/api/categories · /api/biens · /api/demandes" --> P["Render<br/>patrimoine-service"]
    V -- "/api/affectations" --> F["Render<br/>affectation-service"]
    P -- "vérifie le jeton" --> A
    F -- "vérifie le jeton" --> A
    F -- "interroge les biens" --> P
    A --> NA[("Neon<br/>auth_db")]
    P --> NP[("Neon<br/>patrimoine_db")]
    F --> NF[("Neon<br/>affectation_db")]
```

| Composant | Hébergeur | Détail |
|---|---|---|
| Frontend | Vercel | dossier `frontend`, préréglage Vite |
| `auth-service` | Render (Docker, offre gratuite) | `services/auth-service/Dockerfile` |
| `patrimoine-service` | Render (Docker, offre gratuite) | `services/patrimoine-service/Dockerfile` |
| `affectation-service` | Render (Docker, offre gratuite) | `services/affectation-service/Dockerfile` |
| Bases de données | Neon (PostgreSQL, offre gratuite) | un projet par service, comme en local |

### Fonctionnement

- Le fichier `frontend/vercel.json` joue le rôle du gateway nginx de l'environnement local : il redirige chaque préfixe `/api/...` vers le bon service Render, et renvoie toutes les autres adresses vers l'application React.
- Chaque service Render est construit à partir de son propre `Dockerfile` (répertoire de construction : `services/<service>`) et exécute les migrations et les données de départ au démarrage.
- Les services communiquent entre eux par leurs adresses publiques, définies par `AUTH_SERVICE_URL` et `PATRIMOINE_SERVICE_URL`.

### Variables d'environnement des services hébergés

| Variable | Valeur |
|---|---|
| `APP_ENV` | `production` |
| `APP_DEBUG` | `false` |
| `LOG_CHANNEL` | `stderr` |
| `PORT` | `8000` |
| `DB_CONNECTION` | `pgsql` |
| `DB_URL` | chaîne de connexion Neon du service (**secret**, jamais dans le dépôt) |
| `DB_SSLMODE` | `require` |
| `AUTH_SERVICE_URL` | adresse publique d'`auth-service` (patrimoine et affectation) |
| `PATRIMOINE_SERVICE_URL` | adresse publique de `patrimoine-service` (affectation) |

## 14. Auteure

**Françoise FOLLY-ADJON** - [@Francoise97](https://github.com/Francoise97)

# Publier Difflight sur le Chrome Web Store

Console : https://chrome.google.com/webstore/devconsole

## Avant de commencer (toi seul peux le faire)

1. Crée le compte développeur, accepte les conditions et paie les frais d'inscription (une seule fois).
2. Vérifie l'adresse e-mail de contact du compte.
3. Mets `PRIVACY.md` en ligne à une adresse publique, avec ton contact complété.

Puis : **Nouvel élément**, envoie `difflight-3.1.zip`, et remplis les onglets ci-dessous.

## Onglet « Fiche du Store »

**Titre et résumé** : repris du fichier `manifest.json`.

**Description** :

```text
Difflight fait ressortir ce qui a vraiment changé dans tes merge requests et tes commits GitLab.

GitLab colore toute la ligne et marque à peine le mot modifié. Difflight pâlit la ligne et met en avant le changement.

• Les mots modifiés ressortent, en ajout comme en suppression.
• Les phrases et lignes nouvelles sont marquées, même quand GitLab ne le fait pas.
• Mode review : le diff seul, un fichier à la fois, avec la liste de ce qui reste à revoir.
• Vue côte à côte et vue inline.
• Six palettes, et chaque couleur se règle d'un clic dans l'aperçu.
• Des profils à enregistrer, à copier et à importer pour partager les mêmes réglages en équipe.
• Plusieurs GitLab : gitlab.com ou hébergé par ton entreprise.
• Gras, soulignement, taille du code, code d'une seule couleur.

Pour commencer : ouvre ton GitLab, clique sur l'icône Difflight puis sur Turn on, accepte la demande de Chrome.

Aucune donnée n'est collectée, ni envoyée ailleurs que sur ton GitLab. L'extension n'a accès qu'aux GitLab que tu ajoutes.

Testé avec la page de diff récente de GitLab (19.x). La page de la version 16.11 est aussi prise en charge.

Difflight est un projet indépendant, sans lien avec GitLab Inc. GitLab est une marque de GitLab Inc.
```

**Catégorie** : Outils de développement. **Langue** : français.

**Images** (dossier `images/`) :

| Champ | Fichier |
|---|---|
| Icône du Store | `icone-128.png` |
| Captures d'écran | `1-avant-apres.png`, `2-lignes-nouvelles.png`, `3-couleurs.png`, `4-profils.png` |
| Petite image promotionnelle | `promo-440x280.png` |
| Grande image promotionnelle | `marquee-1400x560.png` |

## Onglet « Confidentialité »

**Objectif unique** :

```text
Rendre les changements plus visibles dans les diffs GitLab, avec des couleurs choisies par l'utilisateur.
```

**Justification des autorisations** :

`activeTab`

```text
Quand l'utilisateur clique sur l'icône, l'extension lit l'adresse de l'onglet ouvert pour proposer de s'activer sur ce GitLab.
```

`scripting`

```text
Charge le script qui colore les diffs, uniquement sur les GitLab que l'utilisateur a ajoutés et autorisés.
```

`storage`

```text
Enregistre les adresses GitLab, les couleurs et les profils de l'utilisateur.
```

Accès aux sites (`optional_host_permissions`)

```text
GitLab peut être hébergé à n'importe quelle adresse : elle n'est pas connue d'avance. L'accès est facultatif. L'extension n'en a aucun à l'installation ; elle demande seulement l'adresse du GitLab choisi par l'utilisateur, au moment où il clique sur Turn on ou Add, et la rend quand il la retire.
```

**Code distant** : Non.

**Utilisation des données** : ne coche aucune catégorie de collecte, puis coche les certifications après les avoir lues.

**Politique de confidentialité** : l'adresse publique de `PRIVACY.md`.

## Onglet « Distribution »

- **Visibilité** : « Non répertorié » pour commencer. Seules les personnes qui ont le lien trouvent l'extension.
- **Prix** : gratuit. **Pays** : tous.

## Onglet « Instructions de test »

```text
Aucun compte n'est nécessaire.
1. Ouvrir https://gitlab.com/gitlab-org/cli/-/merge_requests/4698/diffs
2. Cliquer sur l'icône Difflight, puis sur Turn on, et accepter la demande de Chrome.
3. Les changements sont colorés.
```

## Mettre à jour plus tard

Augmente `version` dans `manifest.json`, refais le zip et envoie-le dans la console.

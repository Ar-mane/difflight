# Difflight for GitLab

Extension Chrome : fait ressortir le texte ajouté et supprimé dans les diffs GitLab, avec les couleurs de chacun. Elle n'envoie rien ; les réglages restent dans Chrome, et suivent le compte Google si la synchronisation est active.

## Installer

1. Dézipper dans un dossier à garder (Chrome lit les fichiers à cet endroit).
2. Ouvrir `chrome://extensions` et activer le **Mode développeur**.
3. **Charger l'extension non empaquetée**, choisir le dossier dézippé.
4. Dans la page qui s'ouvre, coller un lien de son GitLab, cliquer sur **Ajouter**, accepter la demande de Chrome.

Raccourci : sur une page GitLab, l'icône Difflight ouvre les réglages avec l'adresse déjà remplie.

## Profils

- Chaque changement est enregistré dans le profil choisi.
- **Enregistrer comme nouveau profil** garde une copie des réglages sous un autre nom.
- **Exporter** et **Importer** partagent un profil avec l'équipe.

## Limites

- GitLab : page de diff récente (vue en 19.x) et page de la version 16.11. Une mise à jour de GitLab peut demander une correction.
- Une ligne très réécrite ressort en une seule zone.

## Développer

Voir `CONTRIBUTING.md` à la racine du projet : organisation du code, règles et commandes. `pnpm check` lance toutes les vérifications.

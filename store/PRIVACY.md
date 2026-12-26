# Politique de confidentialité de Difflight for GitLab

Dernière mise à jour : 26 décembre 2026

Difflight ne collecte, ne transmet et ne vend aucune donnée. L'extension ne contacte que les sites que tu ajoutes (ton GitLab, ou GitHub et son API), et ne contient ni publicité ni outil de mesure.

## Ce que l'extension enregistre

- les adresses des GitLab que tu ajoutes ;
- tes profils : couleurs et options ;
- les fichiers marqués comme revus en mode review. Cette liste reste dans ce navigateur, dans le stockage du site, et n'est pas synchronisée ;
- ton jeton GitHub, si tu en donnes un. Il reste dans ce navigateur (`chrome.storage.local`), n'est pas synchronisé, n'est envoyé qu'à l'API de GitHub, et les pages web ne peuvent pas le lire ;
- la largeur choisie pour la liste des fichiers du mode review, gardée au même endroit.

Les adresses et les profils sont enregistrés dans le stockage de Chrome (`chrome.storage.sync`). Si la synchronisation de Chrome est active, Google les copie sur tes autres appareils, selon les règles de confidentialité de Google. L'auteur de l'extension n'y a pas accès.

## Ce que l'extension lit

- Sur les GitLab que tu as autorisés, elle lit le texte des diffs affichés pour trouver ce qui a changé. Ce texte reste dans la page : il n'est ni enregistré ni envoyé.
- Quand tu cliques sur son icône, elle lit l'adresse de l'onglet ouvert pour proposer de s'activer sur ce site.

## Ce que l'extension demande à GitLab et à GitHub

En mode review, elle demande au site ouvert les fichiers modifiés et les commentaires, et à GitLab si tu peux approuver. Sur GitLab, elle utilise ta session. Quand tu envoies un commentaire ou une réponse, fermes une discussion, ou confirmes **Approve** ou **Request changes**, elle l'envoie à ton GitLab. Sur GitHub, elle ne fait que lire. Rien ne part ailleurs.

## Supprimer tes données

Retire un site, un profil ou le jeton depuis les réglages, ou désinstalle l'extension. La liste des fichiers revus s'efface avec les données du site GitLab dans Chrome.

## Contact

[À COMPLÉTER : adresse e-mail de contact]

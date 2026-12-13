# Partitions personnelles des variations

Dans une séance de licks ou de méthode, choisir l’étape **Varier / Créer des variations**, puis **Écrire ou joindre ma variation** ou **Enregistrer la séance**. Le formulaire propose une photo et une portée manuscrite de quatre mesures, en 4/4 ou en 3/4. Les variations de méthode possèdent aussi ces outils dans **Mes variations**.

La portée se remplit à main levée au doigt, au stylet ou à la souris. Son chiffrage se change sans effacer les tracés. Le dernier trait peut être annulé. Ce carnet ne convertit pas l’écriture en notes MusicXML et ne joue pas la partition.

Les photos sont réduites à 2 200 pixels sur leur plus grand côté et conservées dans IndexedDB sur l’appareil. Les tracés restent éditables dans les fiches et les séances. Jusqu’à douze supports peuvent être associés au même enregistrement. L’ajout d’un support reste un brouillon tant que le formulaire n’est pas enregistré.

**Réglages → Exporter ma sauvegarde** produit un seul JSON contenant le suivi, les liens Drive, toutes les photos utilisées et les tracés. Les photos partagées entre plusieurs fiches ne sont incluses qu’une fois. L’import restaure les photos avant d’enregistrer le suivi et conserve la version la plus récente de chaque séance, fiche et variation. Les sauvegardes antérieures restent importables. Le CSV reste un journal textuel ; utiliser le JSON pour conserver les partitions.

Les images et les liens privés ne sont pas publiés dans le dépôt. La collection chiffrée `collections/blues-10.enc.json` se charge uniquement par le lien d’activation personnel. Une activation ajoute les dix fiches avec leurs deux supports Drive, sans modifier les fiches déjà présentes ni créer de séance. La clé de déchiffrement ne figure pas dans le dépôt. Les PDF et MP3 gardent leurs permissions Drive.

La synchronisation du tableau de bord transmet les durées et indicateurs existants ; les photos, les tracés et les liens se transfèrent avec la sauvegarde JSON.

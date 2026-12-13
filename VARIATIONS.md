# Partitions personnelles des variations

Dans une séance de licks ou de méthode, choisir l’étape **Varier / Créer des variations**, puis **Écrire ou joindre ma variation** ou **Enregistrer la séance**. Le formulaire propose une photo et une portée manuscrite de quatre mesures, en 4/4 ou en 3/4. Les variations de méthode possèdent aussi ces outils dans **Mes variations**.

La palette propose ronde, blanche, noire, croche, figure pointée, triolet de croches et silences. Choisir la figure puis toucher la portée au doigt, au stylet ou à la souris. La hauteur s’aligne sur les lignes et interlignes ; l’emplacement rythmique s’aligne sur une grille de croches, ou de triolets pour le triolet. Les croches consécutives d’un même temps sont reliées automatiquement. Chaque mesure indique le nombre de temps saisis.

L’outil **Sélectionner / déplacer** permet de choisir une note, changer sa figure ou son altération (dièse, bémol, bécarre), puis la faire glisser. La **Gomme** retire une note, un silence ou un trait manuscrit. **Annuler la dernière action** restaure aussi une suppression ou une modification. **Écriture libre** conserve le fonctionnement manuscrit initial.

Pour une **Liaison de prolongation**, toucher deux notes consécutives de même hauteur. Pour une **Liaison de phrase**, toucher la première et la dernière note du groupe. Retoucher les deux mêmes extrémités retire la liaison. Les triolets se saisissent en plaçant trois croches sur un temps. Les notes trop longues pour l’emplacement choisi et les chevauchements sont refusés ; des mesures partiellement remplies restent possibles pour noter un fragment. Un passage de 4/4 en 3/4 conserve les notes seulement si elles tiennent dans les nouvelles mesures.

Les quatre mesures décrivent une ligne mélodique, avec notes et silences successifs. Les tracés manuscrits existants ne sont pas transformés automatiquement en symboles. Ce carnet ne produit pas de MusicXML et ne joue pas la partition.

Les photos sont réduites à 2 200 pixels sur leur plus grand côté et conservées dans IndexedDB sur l’appareil. Les tracés restent éditables dans les fiches et les séances. Jusqu’à douze supports peuvent être associés au même enregistrement. L’ajout d’un support reste un brouillon tant que le formulaire n’est pas enregistré.

**Réglages → Exporter ma sauvegarde** produit un seul JSON contenant le suivi, les liens Drive, toutes les photos utilisées, les notes, les rythmes, les altérations, les liaisons et les tracés. Les photos partagées entre plusieurs fiches ne sont incluses qu’une fois. L’import restaure les photos avant d’enregistrer le suivi et conserve la version la plus récente de chaque séance, fiche et variation. Les sauvegardes antérieures restent importables. Le CSV reste un journal textuel ; utiliser le JSON pour conserver les partitions.

Les images et les liens privés ne sont pas publiés dans le dépôt. La collection chiffrée `collections/blues-10.enc.json` se charge uniquement par le lien d’activation personnel. Une activation ajoute les dix fiches avec leurs deux supports Drive, sans modifier les fiches déjà présentes ni créer de séance. La clé de déchiffrement ne figure pas dans le dépôt. Les PDF et MP3 gardent leurs permissions Drive.

La synchronisation du tableau de bord transmet les durées et indicateurs existants ; les photos, les tracés et les liens se transfèrent avec la sauvegarde JSON.

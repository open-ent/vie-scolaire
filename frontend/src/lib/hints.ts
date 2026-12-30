/**
 * Explications affichées en tête de chaque onglet et de chaque rubrique : à quoi ça sert, qui s'en sert, avec un
 * exemple quand il aide. Écrites pour quelqu'un qui n'a jamais ouvert l'écran (aucun sigle sans sa signification).
 */
export interface Hint {
  text: string;
  example?: string;
  /** Étapes à suivre, affichées en liste sous le texte (ex. comment créer une grille). */
  steps?: string[];
  /** Lien utile vers l'écran où se fait l'action. */
  link?: { href: string; label: string };
  /** Droit nécessaire pour agir (nom d'affichage de l'action) : sans lui, ni étapes ni lien, seulement `otherwise`. */
  needs?: string;
  otherwise?: string;
}

export const HINTS: Record<string, Hint> = {
  // ── onglets principaux ──
  "tab.ecole": {
    text: "Les réglages de base de l'établissement, partagés par toutes les applications de vie scolaire (absences, notes, cahier de textes, emploi du temps) : l'année, ses périodes, les horaires, qui enseigne quoi.",
    example: "On commence par l'année (du 1er septembre 2026 au 4 juillet 2027), puis les trimestres, les plages horaires (8 h à 17 h) et qui enseigne les mathématiques en 6e A.",
  },
  "tab.competences": {
    text: "Les réglages de l'application Compétences : comment les élèves sont évalués (niveaux de maîtrise, compétences du socle commun) et ce qui figure sur les bulletins et les bilans de fin de cycle.",
    example: "Un élève de 4e A obtient le niveau « Maîtrise satisfaisante » en « Écrire » ; ce niveau apparaît sur son bulletin et compte pour le bilan de fin de cycle 4.",
  },
  "tab.presences": {
    text: "Les réglages de l'application Présences : les motifs d'absence et de retard proposés lors de l'appel, les alertes envoyées à la vie scolaire, les courriers adressés aux familles.",
    example: "Motif d'absence « Rendez-vous médical » (justifié), alerte envoyée à la vie scolaire dès 3 absences sans motif, courrier aux familles pour un retard.",
  },
  "tab.diary": {
    text: "Les réglages du cahier de textes : les types de devoirs et de séances que les enseignants peuvent choisir, et les classes qui tiennent un cahier de textes.",
    example: "Types de devoir « Exercices » et « Leçon à apprendre » ; le cahier de textes est tenu pour la 6e A mais pas pour le groupe de soutien.",
  },
  "tab.memento": {
    text: "Le mémento de l'élève : un mémo personnel par élève, pour noter ce qu'il faut garder en tête (santé, famille, comportement). Par défaut, seul son auteur le lit ; la case « Partager ce mémo » l'ouvre en lecture seule aux autres enseignants et personnels ayant accès au mémento.",
    example: "L'infirmière note « Allergie aux arachides, protocole connu » et partage le mémo : le professeur principal de la 6e A le lit, sans pouvoir le modifier.",
  },
  "tab.edt": {
    text: "Les réglages de l'emploi du temps : préparer l'année, importer les emplois du temps fournis par l'Éducation nationale, nommer les types de cours.",
    example: "En septembre : « Initialiser » l'année du 1er septembre 2026 au 4 juillet 2027 en zone B, puis importer les fichiers de STS-Web, puis créer l'étiquette « Demi-classe » (abréviation « 1/2 »).",
  },

  // ── Établissement ──
  "school.annee": {
    text: "Les dates de début et de fin de l'année scolaire. Toutes les applications s'en servent pour savoir de quelle période elles parlent (emploi du temps, absences, notes).",
    example: "Du 1er septembre 2026 au 5 juillet 2027.",
  },
  "school.periodes": {
    text: "Le découpage de l'année de chaque classe : année entière, semestres ou trimestres. Il sert aux notes, aux bulletins et au suivi des absences. « Fin de saisie » est la date après laquelle les enseignants ne peuvent plus saisir de notes pour la période ; « Visibilité des bulletins » ouvre le bulletin aux familles et ferme la saisie.",
    example: "Trimestre 1 du 1er septembre au 30 novembre, saisie des notes jusqu'au 5 décembre, conseil de classe le 8 décembre.",
  },
  "school.periodes.specifiques": {
    text: "Des périodes de notation à part, qui ne remplacent ni les trimestres ni les semestres : un brevet blanc, un bac blanc, une épreuve commune. Chaque période a son nom et ses dates ; on la choisit dans le relevé de notes et dans la saisie d'un devoir. Les devoirs qui lui sont rattachés comptent dans la moyenne de cette période seulement, pas dans celle du trimestre ni de l'année. Elle ne peut être supprimée que si aucune note ni appréciation n'y est rattachée.",
    example: "« Brevet blanc » du 3 au 7 février 2027 pour les classes de 3e A et 3e B : les notes de l'épreuve apparaissent dans la période « Brevet blanc », et le trimestre 2 reste inchangé.",
  },
  "school.services.coefficients": {
    text: "Le poids d'une matière dans la moyenne générale d'une période spécifique (brevet blanc, bac blanc…). Laissé vide, le coefficient du service s'applique, comme dans les trimestres. Renseigné, il ne vaut que pour cette période : les autres périodes et les calculs existants ne changent pas. Le bulletin de la période affiche ce coefficient.",
    example: "Mathématiques en 3e A a un coefficient 2 ; pour le « Brevet blanc » on saisit 3 : les mathématiques comptent 3 dans la moyenne du brevet blanc, et toujours 2 dans les trimestres.",
  },
  "school.initialisation": {
    text: "Crée d'un coup les bases de l'établissement : l'année scolaire, la trame horaire par défaut (lundi au vendredi, mercredi après-midi libre), les vacances de la zone choisie. Pour une école maternelle ou élémentaire, il crée aussi une matière « École » et ses cours (exemple : CP, lundi de 8 h à 12 h et de 13 h à 17 h). Pour un collège ou un lycée, aucun cours n'est créé. À faire une fois, en début de vie de l'établissement ; si une année existe déjà, elle est mise à jour. « Réinitialiser » remet l'établissement à « non initialisé » et supprime les cours et services créés avec la matière par défaut.",
    example: "Du 1er septembre 2026 au 4 juillet 2027, zone B (Morlaix) : l'établissement passe à « Initialisé » en quelques secondes, avec ses vacances et ses plages horaires.",
  },
  "school.exclusions": {
    text: "Les périodes où l'établissement est fermé (vacances, examens, ponts). Les cours de l'emploi du temps sont masqués sur ces dates et aucun appel n'est demandé.",
    example: "Vacances de la Toussaint, du 17 au 31 octobre.",
  },
  "school.creneaux": {
    text: "La grille horaire de l'établissement (créneaux d'une heure, récréations, pause du midi). La fin de demi-journée sépare le matin de l'après-midi : elle sert à compter les absences en demi-journées. Une grille différente peut être associée à certaines classes qui n'ont pas les mêmes horaires.",
    example: "Matin jusqu'à 12 h 00 ; la 6e SEGPA suit une grille particulière.",
    steps: [
      "Pour créer une grille particulière, ouvrir la page « Profils de créneaux horaires » de l'administration de la vie scolaire, puis cliquer sur « Créer » : la fenêtre « Nouveau profil de créneau » demande le nom du profil, puis ses créneaux (libellé, heure de début, heure de fin).",
      "Autre possibilité : dans l'ancienne administration, rubrique « Gestion des établissements » puis « Calendrier », ajouter une grille puis ses créneaux (avec modification et suppression).",
      "Revenir ici : le choix de la grille de l'établissement propose la nouvelle grille ; pour qu'une classe la suive, cliquer sur « Ajouter une association », choisir la grille puis les classes.",
    ],
    link: { href: "/dashboard/viescolaire-admin/creneaux", label: "Ouvrir la page « Profils de créneaux horaires »" },
    needs: "time.slot.manage",
    otherwise: "Pour créer une grille particulière, il faut le droit de gérer les plages horaires : demandez-le à l'administrateur de la vie scolaire de l'établissement.",
  },
  "school.services": {
    text: "Qui enseigne quoi, à quelle classe. Un service associe une matière, une classe (ou un groupe) et un enseignant ; les appels, les notes et l'emploi du temps s'en servent. Un co-enseignant partage le service avec le titulaire. Un remplaçant prend la place du titulaire pour une durée donnée, avec les mêmes droits. Une sous-matière détaille une matière (latin et grec pour Lettres classiques).",
    example: "Mathématiques – 6A – Mme Martin ; remplacée par M. Durand du 3 au 14 novembre.",
  },
  "school.regroupements": {
    text: "Des ensembles de classes réunies sous un nom (un niveau, un cycle) pour retrouver des informations par niveau plutôt que classe par classe.",
    example: "Le regroupement « 6e » réunit 6A, 6B et 6C.",
  },
  "school.trombinoscope": {
    text: "Les photos des élèves, affichées dans l'ENT pour reconnaître les élèves. Vous pouvez reprendre les avatars des profils, ou importer une archive de photos prises par l'établissement ; les photos que l'ENT n'a pas su rattacher à un élève sont à rapprocher à la main.",
    example: "Une archive avec un dossier par classe et des fichiers « NOM Prénom.jpg ».",
  },

  // ── Compétences ──
  "comp.levels": {
    text: "L'échelle des niveaux de maîtrise utilisée pour évaluer les élèves : un libellé, une lettre et une couleur par niveau. Vous pouvez aussi choisir comment est calculé le niveau d'une compétence évaluée plusieurs fois (le meilleur niveau, ou la moyenne).",
    example: "Niveau 1 « Maîtrise insuffisante », niveau 4 « Très bonne maîtrise ».",
  },
  "comp.visibilityAverage": {
    text: "Décide si le niveau calculé automatiquement apparaît, pour chaque domaine, sur le bilan de fin de cycle (la synthèse de ce que l'élève maîtrise à la fin d'un cycle d'enseignement).",
    example: "Pour le domaine « Les langages pour penser et communiquer », choisir d'afficher le niveau calculé (ex. « Maîtrise satisfaisante ») : il apparaît sur le bilan de fin de cycle ; le masquer l'en retire.",
  },
  "comp.visibilityDnb": {
    text: "Décide si le barème du diplôme national du brevet (sur 400 points) apparaît sur le bilan de fin de cycle.",
    example: "Affiché, le bilan de fin de cycle de 3e montre par exemple « 312 / 400 » ; masqué, ce total n'apparaît pas.",
  },
  "comp.items": {
    text: "Les compétences du socle commun que les enseignants peuvent évaluer. Vous pouvez masquer celles que l'établissement n'utilise pas, en ajouter, ou les renommer ; « Réinitialiser » revient à la liste d'origine.",
    example: "Masquer l'item « Pratiquer des langages » si l'établissement ne l'évalue pas, ou renommer « Écrire » en « Rédiger un texte ».",
  },
  "comp.links": {
    text: "Le cycle d'enseignement de chaque classe (cycle 3 : CM1 à 6e, cycle 4 : 5e à 3e). Il détermine les compétences et le bilan de fin de cycle de la classe.",
    example: "La 6e A est rattachée au cycle 3 ; la 5e B, la 4e A et la 3e C au cycle 4.",
  },
  "comp.projects": {
    text: "Les projets pédagogiques inscrits sur les bulletins : les enseignements pratiques interdisciplinaires (travaux menés par plusieurs matières), l'accompagnement personnalisé et les parcours éducatifs (avenir, citoyen, santé, artistique et culturel).",
    example: "Parcours avenir, 3e A, coordonné par M. Durand.",
  },
  "comp.services": {
    text: "Pour chaque service d'enseignement : la modalité (le code officiel de la matière), son coefficient, et si elle est évaluée. Les petits yeux choisissent quels enseignants apparaissent sur les bulletins.",
    example: "Service « Mathématiques — 6e A — M. Martin » : modalité « Matière évaluée », coefficient 4 ; l'œil de M. Martin est ouvert, son nom figure donc sur le bulletin.",
  },
  "comp.subjects": {
    text: "Un titre de matière différent de celui de l'administration, pour qu'il apparaisse sous cette forme sur les bulletins.",
    example: "« ARTS PLASTIQUES » devient « Arts plastiques ».",
  },
  "comp.absences": {
    text: "Reprend dans les bulletins les absences et retards enregistrés dans l'application Présences, pour une période donnée.",
    example: "Choisir le trimestre 1 : les 4 demi-journées d'absence et les 2 retards de l'élève, saisis dans Présences, sont reportés sur son bulletin du trimestre 1.",
  },
  "comp.opinions": {
    text: "La liste des avis que le conseil de classe peut choisir pour chaque élève sur le bulletin.",
    example: "Félicitations, Encouragements, Mise en garde travail.",
  },
  "comp.program": {
    text: "Les domaines et sous-domaines du programme proposés pour le bilan périodique, afin de décrire ce qui a été travaillé pendant la période.",
    example: "Pour le trimestre 2, cocher « Nombres et calculs » et « Espace et géométrie » : le bilan périodique de mathématiques indique que ces domaines ont été travaillés.",
  },
  "comp.order": {
    text: "L'ordre dans lequel les matières apparaissent sur les bulletins et les relevés de notes (par glisser-déposer, ou avec les flèches).",
    example: "Faire passer « Français » avant « Mathématiques », puis « Histoire-géographie » : le bulletin suit cet ordre.",
  },

  // ── Cahier de textes ──
  "cdt.init": {
    text: "À faire une fois, en début de vie du cahier de textes : crée les types de devoirs et de séances par défaut pour que les enseignants puissent commencer à l'utiliser.",
    example: "Cliquer une seule fois sur « Lancer l'initialisation » : les types de devoirs et de séances par défaut sont créés et les enseignants peuvent aussitôt remplir le cahier de textes ; refaire l'opération ne remplace rien.",
  },
  "cdt.homework": {
    text: "Les types de travail à faire que l'enseignant choisit lorsqu'il donne un devoir à ses élèves.",
    example: "Exercice, Leçon à apprendre, Devoir sur table, Exposé.",
  },
  "cdt.session": {
    text: "Les types de séance que l'enseignant choisit lorsqu'il note le contenu d'un cours.",
    example: "Cours, Travaux dirigés, Évaluation, Sortie pédagogique.",
  },
  "cdt.inspection": {
    text: "Indique, pour un inspecteur, les enseignants de l'établissement dont il peut consulter et viser le cahier de textes. Sans habilitation, l'inspecteur ne voit aucun cahier. Seuls le super-administrateur, l'administrateur local et la direction de l'établissement peuvent donner ou retirer une habilitation. Les inspecteurs proposés sont les comptes « Inspection (services académiques) » qui couvrent l'établissement : pour en ajouter un, utiliser « Ajouter une fonction » sur sa fiche utilisateur dans l'administration.",
    example: "Habiliter Claire LEFEVRE (IA-IPR de lettres) pour Amélie MARTIN, professeure de français.",
  },
  "cdt.audience": {
    text: "Active ou désactive le cahier de textes pour chaque classe ou groupe. Une classe désactivée n'apparaît plus dans la recherche du cahier de textes (l'enseignant ne peut plus y saisir de séance).",
    example: "Désactiver le groupe « Soutien 6e » : les enseignants ne le trouvent plus quand ils cherchent une classe dans le cahier de textes, la 6e A reste active.",
  },

  // ── Emploi du temps ──
  "edt.init": {
    text: "Prépare l'année : reprend les dates de l'année scolaire et y ajoute les vacances de la zone choisie. Attention : l'action met à jour les dates dans toutes les applications de vie scolaire.",
    example: "Zone B, du 1er septembre 2026 au 4 juillet 2027.",
  },
  "edt.import": {
    text: "Importe les emplois du temps de l'établissement depuis deux fichiers fournis par le logiciel d'emploi du temps de l'Éducation nationale (STS-Web). Un rapport est conservé après chaque import.",
    example: "Déposer les deux fichiers de STS-Web de l'établissement (ex. 0291104T) : le rapport indique 120 cours importés et 2 lignes ignorées avec leur raison.",
  },
  "edt.labels": {
    text: "Les étiquettes qui qualifient un cours dans l'emploi du temps (par exemple pour distinguer un cours en demi-classe ou en visioconférence), avec une abréviation et une couleur.",
    example: "Créer l'étiquette « Demi-classe » avec l'abréviation « 1/2 » et la couleur orange : les cours concernés l'affichent dans l'emploi du temps.",
  },

  // ── Présences ──
  "presences.absence": {
    text: "Les raisons d'absence proposées lors de l'appel. Pour chacune, vous précisez si elle demande une régularisation (un justificatif), si elle compte dans le bulletin, et dans quels cas elle déclenche une alerte. Un motif déjà utilisé ne peut être que masqué.",
    example: "Maladie (justificatif demandé), Rendez-vous médical, Transport.",
  },
  "presences.lateness": {
    text: "Les raisons de retard proposées lors de l'appel, avec les mêmes réglages que pour les absences.",
    example: "Réveil, Transport, Rendez-vous.",
  },
  "presences.multiple-slots": {
    text: "Permet de faire un seul appel pour plusieurs créneaux consécutifs d'un même cours, par exemple deux heures de suite.",
    example: "Un cours de 2 heures de 8 h à 10 h : l'enseignant fait un seul appel pour 8 h-9 h et 9 h-10 h au lieu de deux.",
  },
  "presences.action": {
    text: "Les suites que la vie scolaire peut noter à propos d'une absence ou d'un retard, avec une abréviation de dix caractères au plus.",
    example: "Appel téléphonique aux parents, Courrier, Convocation.",
  },
  "presences.alert": {
    text: "Les seuils au-delà desquels la vie scolaire reçoit une alerte sur un élève : nombre d'absences non régularisées, de retards, d'incidents ou de punitions. Les cases d'exclusion retirent certains événements du décompte.",
    example: "Alerte à 5 absences non régularisées.",
  },
  "presences.statistics": {
    text: "La façon dont les absences sont comptées dans les statistiques : par jour, par demi-journée ou par créneau horaire.",
    example: "Un élève absent le lundi matin : 1 demi-journée en comptage par demi-journée, 1 jour (partiel) par jour, et 4 créneaux de 1 h en comptage par créneau.",
  },
  "presences.discipline": {
    text: "Les motifs de discipline (comportement) qu'un enseignant peut signaler dans l'application Présences.",
    example: "« Bavardage répété » ou « Oubli de matériel » : l'enseignant le choisit dans la liste pour signaler l'incident à la vie scolaire.",
  },
  "presences.incidents": {
    text: "Les listes utilisées pour déclarer un incident : types d'incident, lieux, types de personnes impliquées, niveaux de gravité (avec une couleur) et partenaires extérieurs.",
    example: "Type « Bagarre », lieu « Cour », gravité « Grave ».",
  },
  "presences.punishment": {
    text: "Les types de punition et de sanction, avec leur catégorie, que la vie scolaire peut attribuer à un élève.",
    example: "Retenue, Travail supplémentaire, Exclusion temporaire.",
  },
  "presences.massmailing": {
    text: "Les modèles de messages envoyés aux familles pour signaler une absence, un retard ou une punition, par courriel, SMS ou courrier PDF. Les codes à insérer sont remplacés automatiquement lors de l'envoi.",
    example: "« Bonjour, votre enfant [nom de l'enfant] était absent le [date]. »",
  },
};

/** Explication d'un écran ou d'une rubrique ; vide si elle n'existe pas. */
export const hintOf = (id: string): Hint | undefined => HINTS[id];

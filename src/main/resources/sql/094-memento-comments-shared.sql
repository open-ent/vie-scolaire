-- Partage d'un mémo : un mémo reste privé (faux) tant que son auteur n'a pas choisi de le partager (vrai) avec les autres personnels ayant accès au mémento.
ALTER TABLE memento.comments ADD COLUMN IF NOT EXISTS shared boolean NOT NULL DEFAULT false;

-- Les mémos du mémento : le schéma « memento » est créé par la migration 071, mais certaines bases
-- (ex. la production, dont les migrations 070 à 093 ont été marquées passées en bloc sans être jouées)
-- ne l'ont pas. On le crée ici s'il manque, à l'identique de la 071, pour que cette migration et les
-- suivantes (095, 096) ne soient plus bloquées. Sur une base saine, ces trois instructions ne changent rien.
CREATE SCHEMA IF NOT EXISTS memento;
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE TABLE IF NOT EXISTS memento.comments(
    id bigserial,
    student character varying (36) NOT NULL,
    owner character varying (36) NOT NULL,
    comment text,
    CONSTRAINT comments_pkey PRIMARY KEY (id),
    CONSTRAINT uniq_comment UNIQUE(owner, student)
);

-- Droits du rôle des applications sur le schéma, comme les migrations 090 et 091 (idempotents).
GRANT USAGE ON SCHEMA memento TO "apps";
GRANT SELECT, INSERT, UPDATE, DELETE, TRUNCATE ON ALL TABLES IN SCHEMA memento TO "apps";
GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA memento TO "apps";

-- Partage d'un mémo : un mémo reste privé (faux) tant que son auteur n'a pas choisi de le partager (vrai) avec les autres personnels ayant accès au mémento.
ALTER TABLE memento.comments ADD COLUMN IF NOT EXISTS shared boolean NOT NULL DEFAULT false;

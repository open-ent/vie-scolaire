-- Périodes de notation spécifiques (brevet blanc, bac blanc…) : une période spécifique est une
-- ligne de rel_type_periode de famille 4, propre à un établissement et nommée librement.
-- Les familles 1 (année), 2 (semestre) et 3 (trimestre) restent inchangées (libelle et
-- id_etablissement NULL). Ex. « Brevet blanc » : (type 4, ordre 1, libelle 'Brevet blanc').
ALTER TABLE viesco.rel_type_periode
    ADD COLUMN IF NOT EXISTS libelle character varying(100),
    ADD COLUMN IF NOT EXISTS id_etablissement character(36);

CREATE INDEX IF NOT EXISTS rel_type_periode_etablissement_idx ON viesco.rel_type_periode (id_etablissement);

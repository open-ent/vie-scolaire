-- Rattrapage : sur certaines bases, les scripts 054 à 071 du schéma « notes » sont notés comme
-- exécutés sans que leurs effets soient présents (ex. colonne notes.matiere.bcn absente, ce qui
-- fait échouer l'export LSU). Chaque instruction ne fait rien si l'élément existe déjà.

CREATE INDEX IF NOT EXISTS idx_amp_idEleve_idMatiere ON notes.appreciation_matiere_periode (id_eleve, id_matiere);
CREATE INDEX IF NOT EXISTS idx_amp_idEleve_idMatiere_idPeriode ON notes.appreciation_matiere_periode (id_eleve, id_matiere, id_periode);
CREATE INDEX IF NOT EXISTS idx_posi_idEleve_idMatiere_idPeriode ON notes.positionnement (id_eleve, id_matiere, id_periode);
CREATE INDEX IF NOT EXISTS idx_moy_idEleve_idMatiere_idPeriode ON notes.moyenne_finale (id_eleve, id_matiere, id_periode);
CREATE INDEX IF NOT EXISTS idx_posi_idEleve_idMatiere ON notes.positionnement (id_eleve, id_matiere);
CREATE INDEX IF NOT EXISTS idx_moy_idEleve_idMatiere ON notes.moyenne_finale (id_eleve, id_matiere);

ALTER TABLE notes.matiere DROP CONSTRAINT IF EXISTS code_unique;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'libelle_court_unique' AND conrelid = 'notes.matiere'::regclass) THEN
    ALTER TABLE notes.matiere ADD CONSTRAINT libelle_court_unique UNIQUE (libelle_court);
  END IF;
END $$;

-- Matières de la nomenclature (scripts 056 et 057), ajoutées seulement sur une base où la colonne
-- « bcn » manque : sur une base saine, une matière supprimée à la main ne revient pas.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'notes' AND table_name = 'matiere' AND column_name = 'bcn') THEN
    INSERT INTO notes.matiere (code, libelle_court, libelle_long) VALUES ('999999','DOCUME','INFORMATION DOCUMENTATION') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere (code, libelle_court, libelle_long) VALUES ('999998','CONSER','CONSERVATOIRE') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere (code, libelle_court, libelle_long) VALUES ('999996','CHAAP','ATELIER ARTISTIQUE') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere (code, libelle_court, libelle_long) VALUES ('999997','STAGE','STAGE') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('030102','AL2ND','ALLEMAND LV2') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('030101','all1''','ALLEMAND LV1') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('030101','ALL1''','ALLEMAND LV1') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('030101','Allemand','ALLEMAND LV1') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('030201','ANG1','ANGLAIS LV1') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('030201','Anglais','ANGLAIS LV1') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('007400','DP3','DECOUVERTE PROFESSIONNELLE') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('007400','DP3''','DECOUVERTE PROFESSIONNELLE') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('007400','DP3''''','DECOUVERTE PROFESSIONNELLE') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('043800','ECM','ENSEIGNEMENT MORALE ET CIVIQUE') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('081300','ED-CH','EDUCATION MUSICALE') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('100100','EPS''','EDUCATION PHYSIQUE ET SPORTIVE') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('100100','EPS1','EDUCATION PHYSIQUE ET SPORTIVE') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('100100','EPS2','EDUCATION PHYSIQUE ET SPORTIVE') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('030602','ESP2''','ESPAGNOL LV2') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('020700','FRAN','Français') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('020700','Français','Français') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('043700','H-G-EMC','HISTOIRE-GEOGRAPHIE') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('043700','HIGE''','HISTOIRE-GEOGRAPHIE') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('020300','LCA','LANGUE ET CULTURE DE L''ANTIQUITE LATIN') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('020300','LcaLATIN','LANGUE ET CULTURE DE L''ANTIQUITE LATIN') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('020400','LGR','LANGUE ET CULTURE DE L''ANTIQUITE GREC') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('081300','musi','EDUCATION MUSICALE') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('070800','Techno','TECHNOLOGIE') ON CONFLICT DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('030202','AG2ND','ANGLAIS LV2 ND') ON CONFLICT ON CONSTRAINT libelle_court_unique DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('040600','HIGEO','HISTOIRE ET GEOGRAPHIE') ON CONFLICT ON CONSTRAINT libelle_court_unique DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('030601','ESP1','ESPAGNOL LV1') ON CONFLICT ON CONSTRAINT libelle_court_unique DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('020100','LATIN','LATIN') ON CONFLICT ON CONSTRAINT libelle_court_unique DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('081300','EDmusic','EDUCATION MUSICALE') ON CONFLICT ON CONSTRAINT libelle_court_unique DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('030602','Espagnol','ESPAGNOL') ON CONFLICT ON CONSTRAINT libelle_court_unique DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('061300','Maths','MATHEMATIQUES') ON CONFLICT ON CONSTRAINT libelle_court_unique DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('068300','AP MATH','AIDE INDIVIDUALISEE EN MATHEMATIQUES') ON CONFLICT ON CONSTRAINT libelle_court_unique DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('008400','VDC','VIE DE CLASSE') ON CONFLICT ON CONSTRAINT libelle_court_unique DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('023100','AP FRANC','AIDE INDIVIDUALISEE EN FRANCAIS') ON CONFLICT ON CONSTRAINT libelle_court_unique DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('061300','MATH','MATHEMATIQUES') ON CONFLICT ON CONSTRAINT libelle_court_unique DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('020700','APFR','FRANCAIS') ON CONFLICT ON CONSTRAINT libelle_court_unique DO NOTHING;
    INSERT INTO notes.matiere(code, libelle_court, libelle_long) VALUES ('061300','APMATH2','MATHEMATIQUES') ON CONFLICT ON CONSTRAINT libelle_court_unique DO NOTHING;
    DELETE FROM notes.matiere WHERE libelle_court = 'ESP2''';
    ALTER TABLE notes.matiere ADD COLUMN bcn BOOLEAN NOT NULL DEFAULT FALSE;
    UPDATE notes.matiere SET bcn = true;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS notes.eleves_ignores_lsu (
  id_classe character varying NOT NULL,
  id_eleve character varying NOT NULL,
  id_periode bigint,
  created timestamp without time zone DEFAULT now(),
  CONSTRAINT eleves_ignores_lsu_pk PRIMARY KEY (id_eleve, id_periode, id_classe)
);

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_id_elt_bilan_periodique' AND conrelid = 'notes.rel_groupe_appreciation_elt_eleve'::regclass) THEN
    ALTER TABLE notes.rel_groupe_appreciation_elt_eleve ADD CONSTRAINT fk_id_elt_bilan_periodique
      FOREIGN KEY (id_elt_bilan_periodique) REFERENCES notes.elt_bilan_periodique(id) ON DELETE CASCADE;
  END IF;
END $$;

ALTER TABLE notes.services ADD COLUMN IF NOT EXISTS coefficient integer DEFAULT (1);

CREATE TABLE IF NOT EXISTS notes.sts_file (
  id bigserial NOT NULL,
  id_etablissement character varying(50) NOT NULL,
  name_file character varying(100) NOT NULL,
  content text NOT NULL,
  creation_date timestamp without time zone DEFAULT now(),
  CONSTRAINT sts_file_history_pkey PRIMARY KEY (id)
);
CREATE INDEX IF NOT EXISTS id_id_etab_idx ON notes.sts_file (id DESC, id_etablissement);

-- Rattrapage (suite de 097) : trois clés étrangères des bilans périodiques doivent supprimer en
-- cascade (scripts 063 et 067). Sans cela, supprimer par exemple un élément de bilan qui porte une
-- appréciation est refusé. Chaque clé n'est recréée que si la cascade lui manque.
DO $$
DECLARE k record;
BEGIN
  FOR k IN
    SELECT c.conname, c.conrelid::regclass AS tbl, pg_get_constraintdef(c.oid) AS def
    FROM pg_constraint c
    WHERE c.contype = 'f' AND c.confdeltype <> 'c'
      AND ((c.conrelid::regclass::text IN ('notes.appreciation_elt_bilan_periodique_classe', 'notes.appreciation_elt_bilan_periodique_eleve')
            AND c.confrelid = 'notes.elt_bilan_periodique'::regclass)
        OR (c.conrelid = 'notes.elt_bilan_periodique'::regclass AND c.confrelid = 'notes.thematique_bilan_periodique'::regclass))
  LOOP
    EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I, ADD CONSTRAINT %I %s ON DELETE CASCADE',
                   k.tbl, k.conname, k.conname, regexp_replace(k.def, ' ON DELETE (NO ACTION|RESTRICT)', ''));
  END LOOP;
END $$;

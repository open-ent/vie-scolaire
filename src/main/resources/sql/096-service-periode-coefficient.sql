-- Coefficient d'un service propre à une période (ex. « Brevet blanc ») : surcharge du coefficient du service.
-- Sans ligne ici, le coefficient de viesco.services s'applique, comme avant. Pas de clé étrangère vers
-- viesco.services (les services sont recréés par certaines mises à jour) ; la suppression de la période
-- (rel_type_periode) supprime ses surcharges.
CREATE TABLE IF NOT EXISTS viesco.service_periode_coefficient
(
    id_enseignant   character varying(36) NOT NULL,
    id_matiere      character varying(36) NOT NULL,
    id_groupe       character varying(36) NOT NULL,
    id_type_periode bigint NOT NULL,
    coefficient     integer NOT NULL,
    CONSTRAINT pk_service_periode_coefficient PRIMARY KEY (id_enseignant, id_matiere, id_groupe, id_type_periode),
    CONSTRAINT fk_service_periode_coefficient_type FOREIGN KEY (id_type_periode)
        REFERENCES viesco.rel_type_periode (id) MATCH SIMPLE ON UPDATE CASCADE ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS service_periode_coefficient_periode_idx ON viesco.service_periode_coefficient (id_type_periode);

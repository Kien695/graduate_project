BEGIN;

-- The "no write down" rule (subject_rank <= object_rank) on INSERT/UPDATE/DELETE
-- exists to stop a high-clearance subject from leaking sensitive content into a
-- lower-classified row. It is the right rule for changing a contract's own
-- security_level_id, which is already separately gated by the
-- contract_security_admin-only trigger (audit_contract_security_level_change).
-- Applied to ordinary business writes (submit/approve/return/reject/sign, i.e.
-- status-only transitions), it instead blocks any subject whose clearance is
-- higher than the contract's label from ever writing to it -- for example a
-- director (clearance should be >= INTERNAL) can never sign a contract that
-- defaults to INTERNAL, because a strictly-higher clearance fails "<=".
--
-- Writes should follow the same "no read up" rule as reads: you may write to
-- anything you are cleared to read. Only the security_level_id column itself
-- stays protected by the separate contract_security_admin trigger.

DROP POLICY IF EXISTS contract_mac_insert ON public.contracts;
DROP POLICY IF EXISTS contract_mac_update ON public.contracts;
DROP POLICY IF EXISTS contract_mac_delete ON public.contracts;

CREATE POLICY contract_mac_insert ON public.contracts FOR INSERT
WITH CHECK (
  pg_has_role(session_user, 'contract_security_admin', 'MEMBER')
  OR (
    public.mac_contract_owned_by_subject(order_id, customer_id)
    AND public.mac_subject_rank() >= (
      SELECT sl.rank FROM public.security_levels sl WHERE sl.id = security_level_id
    )
  )
);

CREATE POLICY contract_mac_update ON public.contracts FOR UPDATE
USING (
  pg_has_role(session_user, 'contract_security_admin', 'MEMBER')
  OR (
    public.mac_contract_owned_by_subject(order_id, customer_id)
    AND public.mac_subject_rank() >= (
      SELECT sl.rank FROM public.security_levels sl WHERE sl.id = security_level_id
    )
  )
)
WITH CHECK (
  pg_has_role(session_user, 'contract_security_admin', 'MEMBER')
  OR (
    public.mac_contract_owned_by_subject(order_id, customer_id)
    AND public.mac_subject_rank() >= (
      SELECT sl.rank FROM public.security_levels sl WHERE sl.id = security_level_id
    )
  )
);

CREATE POLICY contract_mac_delete ON public.contracts FOR DELETE
USING (
  pg_has_role(session_user, 'contract_security_admin', 'MEMBER')
  OR (
    public.mac_contract_owned_by_subject(order_id, customer_id)
    AND public.mac_subject_rank() >= (
      SELECT sl.rank FROM public.security_levels sl WHERE sl.id = security_level_id
    )
  )
);

COMMIT;

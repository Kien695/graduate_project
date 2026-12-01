-- Bien audit_logs thanh bang chi-ghi (append-only / WORM):
--   1) Moi dong INSERT tu tinh 1 hash noi tiep (prev_hash) voi dong truoc do,
--      giong nguyen ly blockchain don gian -> sua/xoa/chen giua deu lam dut
--      chuoi hash, phat hien duoc qua script scripts/verifyAuditChain.js.
--   2) Trigger chan cung UPDATE/DELETE - khac voi GRANT/REVOKE (bi superuser
--      bo qua), trigger luon chay voi MOI role, ke ca role dang dung de chay
--      Backend, nen day moi la lop chan thuc su hieu qua hon.
BEGIN;

-- audit_logs gio khong con bi xoa khi user bi xoa (vi khong ai xoa duoc dong
-- audit_logs nua) - doi FK user_id tu NO ACTION (mac dinh) sang SET NULL de
-- van xoa duoc user that su ma khong vi pham khoa ngoai, dong thoi van giu
-- nguyen lich su hanh dong (chi mat lien ket toi user da bi xoa, khong mat dong).
ALTER TABLE audit_logs DROP CONSTRAINT IF EXISTS audit_logs_user_id_fkey;
ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS row_hash TEXT;
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS prev_hash TEXT;

-- SECURITY DEFINER: ham nay tu doc lai dong cuoi cung cua audit_logs de noi
-- hash (SELECT...ORDER BY id DESC). Neu chay voi quyen cua role dang INSERT
-- (nhan vien chi duoc cap INSERT tren audit_logs, khong co SELECT) thi chinh
-- cau SELECT noi bo nay se bi Postgres chan (42501), lam that bai luon ca
-- INSERT - tuc la nhan vien khong the tao/sua/xoa xe/phu kien duoc nua. Dung
-- SECURITY DEFINER (chay voi quyen cua chu ham, la superuser tao migration)
-- de tranh phai cap SELECT audit_logs cho moi role chi can ghi log.
CREATE OR REPLACE FUNCTION audit_logs_compute_hash()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
DECLARE
  last_hash TEXT;
BEGIN
  SELECT row_hash INTO last_hash FROM audit_logs ORDER BY id DESC LIMIT 1;
  NEW.prev_hash := COALESCE(last_hash, '');
  -- Co y KHONG dua user_id vao hash: user_id co the bi SET NULL sau nay khi
  -- user bi xoa (xem FK o tren), neu dua vao hash thi viec xoa user hop le se
  -- lam chuoi hash "co ve" bi dut du khong co ai giả mạo gì ca.
  NEW.row_hash := encode(
    sha256((
      COALESCE(last_hash, '') || '|' ||
      COALESCE(NEW.action, '') || '|' ||
      COALESCE(NEW.entity_type, '') || '|' ||
      COALESCE(NEW.entity_id, '') || '|' ||
      NEW.created_at::text
    )::bytea),
    'hex'
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS audit_logs_set_hash ON audit_logs;
CREATE TRIGGER audit_logs_set_hash
  BEFORE INSERT ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION audit_logs_compute_hash();

CREATE OR REPLACE FUNCTION audit_logs_block_mutation()
RETURNS TRIGGER AS $$
BEGIN
  -- Ngoai le DUY NHAT duoc phep: chinh FK audit_logs.user_id ON DELETE SET
  -- NULL o tren tu dong phat ra 1 UPDATE khi user bi xoa - moi cot khac giu
  -- nguyen (do co che FK chi dong 1 cot). Moi UPDATE/DELETE khac deu bi chan.
  IF TG_OP = 'UPDATE'
     AND OLD.user_id IS NOT NULL AND NEW.user_id IS NULL
     AND NEW.action = OLD.action
     AND NEW.entity_type IS NOT DISTINCT FROM OLD.entity_type
     AND NEW.entity_id IS NOT DISTINCT FROM OLD.entity_id
     AND NEW.row_hash IS NOT DISTINCT FROM OLD.row_hash
  THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'audit_logs la bang chi-ghi (append-only), khong cho phep %', TG_OP;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS audit_logs_no_update ON audit_logs;
CREATE TRIGGER audit_logs_no_update
  BEFORE UPDATE ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION audit_logs_block_mutation();

DROP TRIGGER IF EXISTS audit_logs_no_delete ON audit_logs;
CREATE TRIGGER audit_logs_no_delete
  BEFORE DELETE ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION audit_logs_block_mutation();

COMMIT;

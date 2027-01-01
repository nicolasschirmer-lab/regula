-- Local audit candidate; not tamper-proof against database owners.
BEGIN IMMEDIATE;
CREATE TABLE membership_audit (
 id INTEGER PRIMARY KEY,
 actor TEXT NOT NULL CHECK(length(trim(actor)) BETWEEN 1 AND 256),
 subject TEXT NOT NULL CHECK(length(trim(subject)) BETWEEN 1 AND 256),
 tenant TEXT NOT NULL CHECK(length(trim(tenant)) BETWEEN 1 AND 128),
 action TEXT NOT NULL CHECK(action IN ('ACTIVATE','DEACTIVATE','GRANT','REVOKE')),
 permission TEXT CHECK(permission IS NULL OR length(trim(permission)) BETWEEN 1 AND 128),
 occurred_at INTEGER NOT NULL CHECK(occurred_at>=0),
 CHECK((action IN ('GRANT','REVOKE') AND permission IS NOT NULL) OR
       (action IN ('ACTIVATE','DEACTIVATE') AND permission IS NULL))
) STRICT;
CREATE INDEX membership_audit_tenant_id ON membership_audit(tenant,id);
CREATE TRIGGER membership_audit_no_update BEFORE UPDATE ON membership_audit
BEGIN SELECT RAISE(ABORT,'AUDIT_IMMUTABLE'); END;
CREATE TRIGGER membership_audit_no_delete BEFORE DELETE ON membership_audit
BEGIN SELECT RAISE(ABORT,'AUDIT_IMMUTABLE'); END;
COMMIT;

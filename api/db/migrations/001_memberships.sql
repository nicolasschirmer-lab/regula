-- SQLite local candidate. Apply on a dedicated REGULA authorization database.
PRAGMA foreign_keys = ON;
BEGIN IMMEDIATE;
CREATE TABLE tenant_membership (
 subject TEXT NOT NULL CHECK(length(trim(subject)) BETWEEN 1 AND 256),
 tenant TEXT NOT NULL CHECK(length(trim(tenant)) BETWEEN 1 AND 128),
 active INTEGER NOT NULL CHECK(active IN (0,1)),
 PRIMARY KEY(subject,tenant)
) STRICT;
CREATE TABLE membership_permission (
 subject TEXT NOT NULL,
 tenant TEXT NOT NULL,
 permission TEXT NOT NULL CHECK(length(trim(permission)) BETWEEN 1 AND 128),
 PRIMARY KEY(subject,tenant,permission),
 FOREIGN KEY(subject,tenant) REFERENCES tenant_membership(subject,tenant) ON DELETE CASCADE
) STRICT;
COMMIT;

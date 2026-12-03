# Backup, recovery and operational procedures

## Health and observability

- `GET /health` returns 200 only while Mongoose is connected; it returns 503 otherwise.
- API startup fails on missing production security configuration or database connection errors.
- Internal errors are logged server-side without echoing credentials to clients. GPS tick failures are logged and retried by the next scheduled tick.
- Inspect Render runtime logs and Atlas health/connection metrics during rollout. Do not copy connection strings or tokens into support reports.
- Watch database size, latency and rejected/demo creation rates. Expired workspaces are ineligible for authorization even before cleanup runs.

## Backup policy

Use a separate Atlas project/cluster for demonstration data. Enable Atlas managed backups/PITR where the chosen cluster tier supports them. Choose retention according to your portfolio policy; the application intentionally expires visitor data in 24 hours.

Before migrations or upgrades, take an on-demand snapshot if supported. For a portable logical backup, install official MongoDB Database Tools and place connection credentials in a protected tools configuration **outside the repository**. For example, use a configuration file containing your `uri` (and any required password), readable only by the operator, then:

```bash
mongodump --config=/secure/path/swiftroute-backup.yml --db=swiftroute --archive=/secure/backups/swiftroute.archive.gz --gzip
```

Back up an isolated demo database during a maintenance window for consistent logical backups. If continuous writes must remain enabled, use Atlas snapshots/PITR or a full replica-set oplog-aware backup strategy. Encrypt backup storage, restrict access and test retention deletion policies. Never commit backup archives or tools configuration.

## Recovery drill

1. Choose a known-good snapshot/archive and record its timestamp and migration version.
2. Restore into a **new isolated cluster/database**, preserving the existing environment for comparison. For a logical archive:

```bash
mongorestore --config=/secure/path/swiftroute-restore.yml --archive=/secure/backups/swiftroute.archive.gz --gzip --nsFrom='swiftroute.*' --nsTo='swiftroute_recovery.*'
```

3. Point a staging API at the recovery database, configure its own session secret/origins and run `npm run db:migrate`.
4. Verify collection counts, unique indexes, Driver/Delivery references, proof uniqueness, status history sequences and workspace scoping. Reuse the automated test suite against a temporary test database; never point destructive reset tests at a real production database.
5. Create a fresh demo workspace and complete the customer → admin → driver lifecycle. Confirm snapshots that restore already-expired workspaces still deny access, as intended.
6. Only after verification, update the intended API's `MONGODB_URI` and redeploy. Rotate session secrets to invalidate old sessions after an incident.
7. Retain the previous database according to your recovery policy; remove it only after an operator-approved cleanup.

Do not run restore with `--drop` against the live database during exploratory recovery. Logical archive restoration and Atlas snapshot restoration are separate strategies; select the one appropriate to the available backups.

## Migration and restart

Migration 001 creates indexes and records its version; migration 002 backfills the workspace request quota counter. Startup is idempotent. Future changes must preserve versioned forward migration logic, back up data, verify indexes and test a staging restore first.

Delivery transitions use transactions and MongoDB manages their atomicity. Driver GPS running/step coordinates persist in the Delivery document. After API restart the ticker resumes eligible In Transit simulations. Reconnecting clients invalidate their caches and read authoritative REST state. Stopping the quick-demo launcher removes its ephemeral database; use persistent MongoDB/Atlas for continuity across launches.

## Retention and reset

Expired workspace cleanup runs every 15 minutes and removes at most 20 expired workspaces per batch. Expired workspaces are immediately inaccessible. Cleanup can catch up over subsequent batches. Explicit reset first expires the old workspace, then seeds a new one and removes the old documents. It is intentionally a replacement workflow rather than a giant cross-collection reseed transaction; interruptions cannot authorize access to the expired workspace, and periodic cleanup can finish removal.

No email, SMS, push, payments, real GPS or paid maps require operational credentials in this demo.

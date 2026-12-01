"""seed default stops from data/stops.csv

Runs exactly once per database (Alembic records it in alembic_version), so every
fresh deployment gets all default stops, while later API edits/deletes are not
overwritten on container restarts. To restore the defaults manually, run
`flask import_stops`.

Revision ID: c3a1f0e2b9d4
Revises: a7d2c4e81f30
Create Date: 2026-12-01 09:05:00.000000
"""

from alembic import op
import sqlalchemy as sa

from app.import_stops import read_stops_csv


revision = "c3a1f0e2b9d4"
down_revision = "a7d2c4e81f30"
branch_labels = None
depends_on = None


stops_table = sa.table(
    "stops",
    sa.column("id", sa.Integer),
    sa.column("name", sa.String),
    sa.column("image_url", sa.String),
    sa.column("is_transfer", sa.Boolean),
    sa.column("x", sa.Float),
    sa.column("y", sa.Float),
    sa.column("wheelchair_accessible", sa.Boolean),
    sa.column("has_shelter", sa.Boolean),
    sa.column("has_bench", sa.Boolean),
    sa.column("has_ticket_machine", sa.Boolean),
    sa.column("has_display", sa.Boolean),
)
COLUMNS = [c.name for c in stops_table.columns]


def upgrade():
    rows = [{k: row[k] for k in COLUMNS} for row in read_stops_csv()]
    conn = op.get_bind()

    # Databases that already ran the old start-up import keep those rows; bring
    # them in line with the CSV (they now have the new columns) and add the rest.
    existing = {r[0] for r in conn.execute(sa.select(stops_table.c.id))}
    for row in rows:
        if row["id"] in existing:
            values = {k: v for k, v in row.items() if k != "id"}
            conn.execute(
                stops_table.update().where(stops_table.c.id == row["id"]).values(**values)
            )
    new_rows = [row for row in rows if row["id"] not in existing]
    if new_rows:
        op.bulk_insert(stops_table, new_rows)


def downgrade():
    ids = [row["id"] for row in read_stops_csv()]
    op.execute(stops_table.delete().where(stops_table.c.id.in_(ids)))

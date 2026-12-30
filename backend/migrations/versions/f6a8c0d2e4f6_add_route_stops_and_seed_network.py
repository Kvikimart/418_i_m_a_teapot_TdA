"""add ordered stops to journeys and seed the transport network

Revision ID: f6a8c0d2e4f6
Revises: e5f7a9b2c4d6
Create Date: 2026-12-30 22:40:00.000000
"""

import json
from pathlib import Path

from alembic import op
import sqlalchemy as sa


revision = "f6a8c0d2e4f6"
down_revision = "e5f7a9b2c4d6"
branch_labels = None
depends_on = None


def read_network_data():
    data_path = Path(__file__).resolve().parents[2] / "data" / "lines.json"
    with data_path.open(encoding="utf-8") as data_file:
        return json.load(data_file)


def upgrade():
    with op.batch_alter_table("lines") as batch_op:
        batch_op.alter_column(
            "number",
            existing_type=sa.String(length=32),
            type_=sa.String(length=20),
            existing_nullable=False,
        )
        batch_op.alter_column(
            "type",
            existing_type=sa.String(length=64),
            type_=sa.String(length=50),
            existing_nullable=False,
        )

    op.create_table(
        "journey_stops",
        sa.Column("journey_id", sa.Integer(), nullable=False),
        sa.Column("position", sa.Integer(), nullable=False),
        sa.Column("stop_id", sa.Integer(), nullable=False),
        sa.CheckConstraint(
            "position >= 1", name="ck_journey_stops_position_positive"
        ),
        sa.ForeignKeyConstraint(
            ["journey_id"], ["journeys.id"], name="fk_journey_stops_journey_id"
        ),
        sa.ForeignKeyConstraint(
            ["stop_id"], ["stops.id"], name="fk_journey_stops_stop_id"
        ),
        sa.PrimaryKeyConstraint("journey_id", "position"),
    )

    data = read_network_data()
    line_table = sa.table(
        "lines",
        sa.column("id", sa.Integer),
        sa.column("number", sa.String),
        sa.column("name", sa.String),
        sa.column("type", sa.String),
        sa.column("color", sa.String),
    )
    journey_table = sa.table(
        "journeys",
        sa.column("id", sa.Integer),
        sa.column("line_id", sa.Integer),
        sa.column("direction", sa.String),
    )
    journey_stop_table = sa.table(
        "journey_stops",
        sa.column("journey_id", sa.Integer),
        sa.column("position", sa.Integer),
        sa.column("stop_id", sa.Integer),
    )

    op.bulk_insert(line_table, data["lines"])
    op.bulk_insert(
        journey_table,
        [
            {
                "id": journey["id"],
                "line_id": journey["line_id"],
                "direction": journey["direction"],
            }
            for journey in data["journeys"]
        ],
    )
    op.bulk_insert(
        journey_stop_table,
        [
            {
                "journey_id": journey["id"],
                "position": position,
                "stop_id": stop_id,
            }
            for journey in data["journeys"]
            for position, stop_id in enumerate(journey["stop_ids"], start=1)
        ],
    )


def downgrade():
    data = read_network_data()
    journey_ids = [journey["id"] for journey in data["journeys"]]
    line_ids = [line["id"] for line in data["lines"]]

    journey_stop_table = sa.table(
        "journey_stops",
        sa.column("journey_id", sa.Integer),
    )
    journey_table = sa.table("journeys", sa.column("id", sa.Integer))
    line_table = sa.table("lines", sa.column("id", sa.Integer))

    op.execute(
        journey_stop_table.delete().where(
            journey_stop_table.c.journey_id.in_(journey_ids)
        )
    )
    op.execute(journey_table.delete().where(journey_table.c.id.in_(journey_ids)))
    op.execute(line_table.delete().where(line_table.c.id.in_(line_ids)))
    op.drop_table("journey_stops")

    with op.batch_alter_table("lines") as batch_op:
        batch_op.alter_column(
            "number",
            existing_type=sa.String(length=20),
            type_=sa.String(length=32),
            existing_nullable=False,
        )
        batch_op.alter_column(
            "type",
            existing_type=sa.String(length=50),
            type_=sa.String(length=64),
            existing_nullable=False,
        )

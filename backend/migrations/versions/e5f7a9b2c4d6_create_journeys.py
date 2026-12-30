"""create journeys table

Revision ID: e5f7a9b2c4d6
Revises: d4e6f8a1b2c3
Create Date: 2026-12-30 21:50:00.000000
"""

from alembic import op
import sqlalchemy as sa


revision = "e5f7a9b2c4d6"
down_revision = "d4e6f8a1b2c3"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "journeys",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column(
            "line_id",
            sa.Integer(),
            sa.ForeignKey("lines.id", name="fk_journeys_line_id_lines"),
            nullable=False,
        ),
        sa.Column(
            "direction",
            sa.Enum(
                "outbound",
                "inbound",
                name="journey_direction",
                native_enum=False,
                create_constraint=True,
                validate_strings=True,
            ),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
    )


def downgrade():
    op.drop_table("journeys")

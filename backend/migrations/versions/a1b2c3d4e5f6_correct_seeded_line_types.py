"""correct seeded campus line types

Revision ID: a1b2c3d4e5f6
Revises: f6a8c0d2e4f6
Create Date: 2026-12-31 14:10:00.000000
"""

from alembic import op
import sqlalchemy as sa


revision = "a1b2c3d4e5f6"
down_revision = "f6a8c0d2e4f6"
branch_labels = None
depends_on = None


def set_seeded_line_type(old_type, new_type):
    lines = sa.table(
        "lines",
        sa.column("id", sa.Integer),
        sa.column("number", sa.String),
        sa.column("name", sa.String),
        sa.column("type", sa.String),
    )
    seeded_lines = (
        (1, "A", "Green Line"),
        (2, "B", "Yellow Line"),
        (3, "C", "Red Line"),
    )
    for line_id, number, name in seeded_lines:
        op.execute(
            lines.update()
            .where(
                sa.and_(
                    lines.c.id == line_id,
                    lines.c.number == number,
                    lines.c.name == name,
                    lines.c.type == old_type,
                )
            )
            .values(type=new_type)
        )


def upgrade():
    set_seeded_line_type("metro", "bus")


def downgrade():
    set_seeded_line_type("bus", "metro")

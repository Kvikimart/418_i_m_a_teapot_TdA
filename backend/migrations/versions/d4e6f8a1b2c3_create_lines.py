"""create lines table

Revision ID: d4e6f8a1b2c3
Revises: c3a1f0e2b9d4
Create Date: 2026-12-30 21:20:00.000000
"""

from alembic import op
import sqlalchemy as sa


revision = "d4e6f8a1b2c3"
down_revision = "c3a1f0e2b9d4"
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        "lines",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("number", sa.String(length=32), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("type", sa.String(length=64), nullable=False),
        sa.Column("color", sa.String(length=32), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )


def downgrade():
    op.drop_table("lines")

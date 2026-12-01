"""extend stops with the full stop specification

Adds is_transfer, x, y, has_bench, has_display and widens name to 255 chars.

Revision ID: a7d2c4e81f30
Revises: 5b5f5e1c7d2a
Create Date: 2026-12-01 09:00:00.000000
"""

from alembic import op
import sqlalchemy as sa


revision = "a7d2c4e81f30"
down_revision = "5b5f5e1c7d2a"
branch_labels = None
depends_on = None


def upgrade():
    with op.batch_alter_table("stops") as batch_op:
        batch_op.alter_column(
            "name",
            existing_type=sa.String(length=128),
            type_=sa.String(length=255),
            existing_nullable=False,
        )
        batch_op.add_column(
            sa.Column("is_transfer", sa.Boolean(), nullable=False, server_default=sa.false())
        )
        batch_op.add_column(sa.Column("x", sa.Float(), nullable=True))
        batch_op.add_column(sa.Column("y", sa.Float(), nullable=True))
        batch_op.add_column(
            sa.Column("has_bench", sa.Boolean(), nullable=False, server_default=sa.false())
        )
        batch_op.add_column(
            sa.Column("has_display", sa.Boolean(), nullable=False, server_default=sa.false())
        )


def downgrade():
    with op.batch_alter_table("stops") as batch_op:
        batch_op.drop_column("has_display")
        batch_op.drop_column("has_bench")
        batch_op.drop_column("y")
        batch_op.drop_column("x")
        batch_op.drop_column("is_transfer")
        batch_op.alter_column(
            "name",
            existing_type=sa.String(length=255),
            type_=sa.String(length=128),
            existing_nullable=False,
        )

"""Add Discord role mappings and Discord integration health state tables.

Revision ID: d4a8e2f7c901
Revises: b7e31a9c4d12
Create Date: 2026-12-09 06:35:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "d4a8e2f7c901"
down_revision: Union[str, None] = "b7e31a9c4d12"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "discord_role_mappings",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("role_key", sa.String(length=64), nullable=False),
        sa.Column("display_name", sa.String(length=120), nullable=False),
        sa.Column("discord_role_id", sa.String(length=64), nullable=False, server_default=""),
        sa.Column("assignment_mode", sa.String(length=32), nullable=False, server_default="approval_required"),
        sa.Column("auto_assign_on_verify", sa.Boolean(), nullable=False, server_default=sa.false()),
        sa.Column("description", sa.String(length=320), nullable=False, server_default=""),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.true()),
        sa.Column("sort_order", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("role_key"),
    )
    op.create_index("ix_discord_role_mappings_role_key", "discord_role_mappings", ["role_key"], unique=True)

    op.create_table(
        "discord_integration_state",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("singleton_key", sa.String(length=32), nullable=False, server_default="primary"),
        sa.Column("guild_id", sa.String(length=64), nullable=False, server_default=""),
        sa.Column("guild_name", sa.String(length=160), nullable=False, server_default=""),
        sa.Column("bot_user_id", sa.String(length=64), nullable=False, server_default=""),
        sa.Column("bot_username", sa.String(length=120), nullable=False, server_default=""),
        sa.Column("bot_top_role_position", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("status", sa.String(length=32), nullable=False, server_default="unconfigured"),
        sa.Column("last_verified_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("last_sync_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("last_error", sa.Text(), nullable=False, server_default=""),
        sa.Column("consecutive_failures", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("singleton_key"),
    )


def downgrade() -> None:
    op.drop_table("discord_integration_state")
    op.drop_index("ix_discord_role_mappings_role_key", table_name="discord_role_mappings")
    op.drop_table("discord_role_mappings")

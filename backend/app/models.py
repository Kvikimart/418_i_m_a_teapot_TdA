from typing import Any
from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Enum as SqlEnum,
    Float,
    ForeignKey,
    Integer,
    String,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .extensions import db


class Stops(db.Model):
    __tablename__: str = "stops"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    image_url: Mapped[str | None] = mapped_column(String(255), nullable=True)
    is_transfer: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    x: Mapped[float | None] = mapped_column(Float, nullable=True)
    y: Mapped[float | None] = mapped_column(Float, nullable=True)
    wheelchair_accessible: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    has_shelter: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    has_bench: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    has_ticket_machine: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    has_display: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    journey_stops: Mapped[list["JourneyStop"]] = relationship(back_populates="stop")

    def to_dict(self) -> dict[str, Any]:
        """Public API shape — exactly the `Stop` schema from docs/stops-api.yaml."""
        return {
            "id": self.id,
            "name": self.name,
            "image_url": self.image_url or None,
            "wheelchair_accessible": self.wheelchair_accessible,
            "has_shelter": self.has_shelter,
            "has_ticket_machine": self.has_ticket_machine,
        }


class Line(db.Model):
    __tablename__ = "lines"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    number: Mapped[str] = mapped_column(String(20), nullable=False)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    type: Mapped[str] = mapped_column(String(50), nullable=False)
    color: Mapped[str] = mapped_column(String(32), nullable=False)
    journeys: Mapped[list["Journey"]] = relationship(
        back_populates="line", cascade="all, delete-orphan"
    )


class Journey(db.Model):
    __tablename__ = "journeys"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    line_id: Mapped[int] = mapped_column(ForeignKey("lines.id"), nullable=False)
    direction: Mapped[str] = mapped_column(
        SqlEnum(
            "outbound",
            "inbound",
            name="journey_direction",
            native_enum=False,
            create_constraint=True,
            validate_strings=True,
        ),
        nullable=False,
    )
    stops: Mapped[list["JourneyStop"]] = relationship(
        back_populates="journey",
        cascade="all, delete-orphan",
        order_by="JourneyStop.position",
    )
    line: Mapped["Line"] = relationship(back_populates="journeys")


class JourneyStop(db.Model):
    __tablename__ = "journey_stops"
    __table_args__ = (
        CheckConstraint("position >= 1", name="ck_journey_stops_position_positive"),
    )

    journey_id: Mapped[int] = mapped_column(
        ForeignKey("journeys.id"), primary_key=True
    )
    position: Mapped[int] = mapped_column(Integer, primary_key=True)
    stop_id: Mapped[int] = mapped_column(ForeignKey("stops.id"), nullable=False)
    journey: Mapped["Journey"] = relationship(back_populates="stops")
    stop: Mapped["Stops"] = relationship(back_populates="journey_stops")


class Team(db.Model):
    __tablename__: str = "team"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    members: Mapped[str] = mapped_column(String(255), nullable=False)

    def to_dict(self) -> dict[str, Any]:
        return {"id": self.id, "name": self.name, "members": self.members}

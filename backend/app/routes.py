import hashlib
import hmac
import re
from functools import wraps
from urllib.parse import urlsplit

from flask import Blueprint, current_app, jsonify, request
from sqlalchemy import func, and_, select
from sqlalchemy.orm import selectinload

from .extensions import db
from .models import Team, Stops, Line, Journey, JourneyStop

health_bp = Blueprint("health", __name__)
team_bp = Blueprint("team", __name__)
stops_bp = Blueprint("stops", __name__)
lines_bp = Blueprint("lines", __name__)

REQUIRED_BOOL_FIELDS = ("wheelchair_accessible", "has_shelter", "has_ticket_machine")
SEARCHABLE_PROPERTIES = {
    "wheelchair_accessible": Stops.wheelchair_accessible,
    "has_shelter": Stops.has_shelter,
    "has_ticket_machine": Stops.has_ticket_machine,
}
NAME_MAX_LENGTH = 255
IMAGE_URL_MAX_LENGTH = 255
STOP_INPUT_FIELDS = {
    "name",
    "image_url",
    *REQUIRED_BOOL_FIELDS,
}
DEFAULT_SEARCH_LIMIT = 24
MAX_SEARCH_LIMIT = 100


def require_admin_key(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        authorization = request.headers.get("Authorization", "")
        scheme, separator, token = authorization.partition(" ")
        token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
        expected_hash = current_app.config["ADMIN_API_KEY_SHA256"]

        if (
            not separator
            or scheme.lower() != "bearer"
            or not token
            or not hmac.compare_digest(token_hash, expected_hash)
        ):
            return jsonify({"error": "Missing or invalid administrator API key"}), 401

        return view(*args, **kwargs)

    return wrapped


def is_valid_image_url(value):
    if re.search(r"\s|%(?![0-9A-Fa-f]{2})", value):
        return False

    try:
        parsed_url = urlsplit(value)
        hostname = parsed_url.hostname
        parsed_url.port
    except ValueError:
        return False

    return bool(parsed_url.scheme and parsed_url.netloc and hostname)


def parse_stop_input(data):
    """Validate a StopInput body. Returns (fields, error)."""
    if not isinstance(data, dict):
        return None, "Body must be a JSON object"

    unknown_fields = data.keys() - STOP_INPUT_FIELDS
    if unknown_fields:
        return None, f"Unsupported fields: {', '.join(sorted(unknown_fields))}"

    name = data.get("name")
    if not isinstance(name, str) or not name.strip():
        return None, "'name' is required and must be a non-empty string"
    if len(name) > NAME_MAX_LENGTH:
        return None, f"'name' must be at most {NAME_MAX_LENGTH} characters"

    fields = {"name": name}
    for key in REQUIRED_BOOL_FIELDS:
        if not isinstance(data.get(key), bool):
            return None, f"'{key}' is required and must be a boolean"
        fields[key] = data[key]

    image_url = data.get("image_url")
    if image_url is not None and not isinstance(image_url, str):
        return None, "'image_url' must be a string or null"
    if image_url is not None and len(image_url) > IMAGE_URL_MAX_LENGTH:
        return None, f"'image_url' must be at most {IMAGE_URL_MAX_LENGTH} characters"
    if image_url is not None and not is_valid_image_url(image_url):
        return None, "'image_url' must be a valid URL"
    fields["image_url"] = image_url

    return fields, None


def stop_or_404(stop_id):
    if not re.fullmatch(r"[0-9]+", stop_id):
        return None, (jsonify({"error": "Stop ID must be a positive integer"}), 400)

    try:
        stop_id = int(stop_id)
    except ValueError:
        return None, (jsonify({"error": "Stop ID must be a positive integer"}), 400)
    if stop_id < 1:
        return None, (jsonify({"error": "Stop ID must be a positive integer"}), 400)

    stop = db.session.get(Stops, stop_id)
    if stop is None:
        return None, (jsonify({"error": "Stop not found"}), 404)
    return stop, None


def line_to_dict(line):
    return {
        "id": line.id,
        "number": line.number,
        "name": line.name,
        "type": line.type,
        "color": line.color,
    }


def journey_to_dict(journey):
    return {
        "id": journey.id,
        "direction": journey.direction,
        "stops": [
            {"id": journey_stop.stop.id, "name": journey_stop.stop.name}
            for journey_stop in journey.stops
        ],
    }


def parse_line_input(data):
    if not isinstance(data, dict):
        return None, "Body must be a JSON object"

    fields = {}
    limits = {"number": 20, "name": 255, "type": 50}
    for key, max_length in limits.items():
        value = data.get(key)
        if not isinstance(value, str):
            return None, f"'{key}' is required and must be a string"
        if len(value) > max_length:
            return None, f"'{key}' must be at most {max_length} characters"
        fields[key] = value

    color = data.get("color")
    if not isinstance(color, str) or not re.fullmatch(r"#[0-9A-Fa-f]{6}", color):
        return None, "'color' must be a six-digit hexadecimal color"
    fields["color"] = color
    return fields, None


@stops_bp.get("/stops")
def get_stops():
    stops = db.session.execute(select(Stops).order_by(Stops.id)).scalars().all()
    return jsonify([stop.to_dict() for stop in stops]), 200


@stops_bp.get("/stops/<int:stop_id>/lines")
def get_stop_lines(stop_id):
    if stop_id < 1 or db.session.get(Stops, stop_id) is None:
        return jsonify({"error": "Stop not found"}), 404

    lines = db.session.execute(
        select(Line)
        .join(Journey)
        .join(JourneyStop)
        .where(JourneyStop.stop_id == stop_id)
        .distinct()
        .order_by(Line.id)
    ).scalars().all()
    return jsonify([line_to_dict(line) for line in lines]), 200


@stops_bp.get("/stops/search")
def search_stops():
    name = request.args.get("name", "").strip()
    properties = list(dict.fromkeys(request.args.getlist("property")))
    unknown_properties = sorted(set(properties) - SEARCHABLE_PROPERTIES.keys())
    if unknown_properties:
        return jsonify({"error": f"Unsupported properties: {', '.join(unknown_properties)}"}), 400

    try:
        limit = int(request.args.get("limit", DEFAULT_SEARCH_LIMIT))
        offset = int(request.args.get("offset", 0))
    except ValueError:
        return jsonify({"error": "'limit' and 'offset' must be integers"}), 400
    if not 1 <= limit <= MAX_SEARCH_LIMIT:
        return jsonify({"error": f"'limit' must be between 1 and {MAX_SEARCH_LIMIT}"}), 400
    if offset < 0:
        return jsonify({"error": "'offset' must be non-negative"}), 400

    criteria = []
    if name:
        escaped_name = name.replace("/", "//").replace("%", "/%").replace("_", "/_")
        criteria.append(Stops.name.ilike(f"%{escaped_name}%", escape="/"))
    if properties:
        property_filter = and_(
            *(SEARCHABLE_PROPERTIES[property_name].is_(True) for property_name in properties)
        )
        criteria.append(property_filter)

    total = db.session.scalar(
        select(func.count()).select_from(Stops).where(*criteria)
    ) or 0
    stops = db.session.execute(
        select(Stops)
        .where(*criteria)
        .order_by(Stops.id)
        .limit(limit)
        .offset(offset)
    ).scalars().all()
    return jsonify(
        {
            "items": [stop.to_dict() for stop in stops],
            "total": total,
            "limit": limit,
            "offset": offset,
        }
    ), 200


@lines_bp.get("/lines")
def get_lines():
    lines = db.session.execute(select(Line).order_by(Line.id)).scalars().all()
    return jsonify([line_to_dict(line) for line in lines]), 200


@lines_bp.post("/lines")
@require_admin_key
def create_line():
    fields, error = parse_line_input(request.get_json(silent=True))
    if error:
        return jsonify({"error": error}), 400

    line = Line(**fields)
    db.session.add(line)
    db.session.commit()
    return jsonify(line_to_dict(line)), 201


@lines_bp.get("/lines/<int:line_id>")
def get_line(line_id):
    line = db.session.execute(
        select(Line)
        .where(Line.id == line_id)
        .options(
            selectinload(Line.journeys)
            .selectinload(Journey.stops)
            .selectinload(JourneyStop.stop)
        )
    ).scalar_one_or_none()
    if line is None:
        return jsonify({"error": "Line not found"}), 404

    result = line_to_dict(line)
    result["routes"] = [
        journey_to_dict(journey)
        for journey in sorted(
            line.journeys,
            key=lambda journey: (journey.direction != "outbound", journey.id),
        )
    ]
    return jsonify(result), 200


@lines_bp.put("/lines/<int:line_id>")
@require_admin_key
def update_line(line_id):
    fields, error = parse_line_input(request.get_json(silent=True))
    if error:
        return jsonify({"error": error}), 400

    line = db.session.get(Line, line_id)
    if line is None:
        return jsonify({"error": "Line not found"}), 404

    for key, value in fields.items():
        setattr(line, key, value)
    db.session.commit()
    return jsonify(line_to_dict(line)), 200


@lines_bp.delete("/lines/<int:line_id>")
@require_admin_key
def delete_line(line_id):
    line = db.session.get(Line, line_id)
    if line is None:
        return jsonify({"error": "Line not found"}), 404

    db.session.delete(line)
    db.session.commit()
    return "", 204


@stops_bp.post("/stops")
@require_admin_key
def create_stop():
    fields, error = parse_stop_input(request.get_json(silent=True))
    if error:
        return jsonify({"error": error}), 400

    stop = Stops(**fields)
    db.session.add(stop)
    db.session.commit()
    return jsonify(stop.to_dict()), 201


@stops_bp.get("/stops/<stop_id>")
def get_stop(stop_id):
    stop, error = stop_or_404(stop_id)
    if error:
        return error
    return jsonify(stop.to_dict()), 200


@stops_bp.put("/stops/<stop_id>")
@require_admin_key
def update_stop(stop_id):
    fields, error = parse_stop_input(request.get_json(silent=True))
    if error:
        return jsonify({"error": error}), 400

    stop, error = stop_or_404(stop_id)
    if error:
        return error

    for key, value in fields.items():
        setattr(stop, key, value)
    db.session.commit()
    return jsonify(stop.to_dict()), 200


@stops_bp.delete("/stops/<stop_id>")
@require_admin_key
def delete_stop(stop_id):
    stop, error = stop_or_404(stop_id)
    if error:
        return error

    db.session.delete(stop)
    db.session.commit()
    return "", 204


@health_bp.get("/health")
def health_check():
    return jsonify({"status": "ok"}), 200


@team_bp.get("/team")
def team_info():
    team = db.session.execute(select(Team)).scalars().first()
    if team is None:
        return jsonify({"error": "no team"}), 404
    return jsonify({"name": team.name, "members": team.members}), 200


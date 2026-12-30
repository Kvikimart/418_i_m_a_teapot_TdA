from flask import Flask, jsonify, request
from werkzeug.exceptions import HTTPException
from flask.cli import with_appcontext
from flask_cors import CORS

from .config import Config
from .extensions import db, migrate
from .routes import health_bp, team_bp, stops_bp, lines_bp
from .models import Team, Stops, Line, Journey, JourneyStop


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    db.init_app(app)
    migrate.init_app(app, db)
    CORS(app, resources={r"/api/*": {"origins": Config.CORS_ORIGINS}})

    app.register_blueprint(health_bp, url_prefix="/api/v1")
    app.register_blueprint(team_bp, url_prefix="/api/v1")
    app.register_blueprint(stops_bp, url_prefix="/api/v1")
    app.register_blueprint(lines_bp, url_prefix="/api/v1")

    @app.errorhandler(HTTPException)
    def api_error(error: HTTPException):
        # Keep API errors (unknown route, wrong method, ...) as JSON, not HTML.
        if request.path.startswith("/api/"):
            return jsonify({"error": error.description}), error.code
        return error

    @app.cli.command("seed")
    def seed():
        if not Team.query.first():
            my_team = Team(
                name="418 I'm a teapot",
                members="Viktor Vedral, Klára Tipplová, Matyáš Baloun",
            )
            db.session.add(my_team)
            db.session.commit()
            print("Seed proběhl.")
        else:
            print("Data už existují, seed přeskočen.")

    @app.cli.command("import_stops")
    @with_appcontext
    def import_stops_command():
        from .import_stops import import_stops_data

        imported = import_stops_data()
        print(f"Imported {imported} stops.")

    return app

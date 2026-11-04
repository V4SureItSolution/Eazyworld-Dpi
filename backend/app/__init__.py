from flask import Flask
from flask_cors import CORS
from app.config import Config
from app.extensions import db, bcrypt

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    # Initialize extensions
    db.init_app(app)
    bcrypt.init_app(app)
    CORS(app, resources={r"/api/*": {"origins": "*", "allow_headers": "*", "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"]}})

    # Register blueprints
    from app.routes import main
    app.register_blueprint(main)

    # Seed database tables and initial records
    with app.app_context():
        from app.seed import seed_database
        seed_database()

    return app
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import uuid

db = SQLAlchemy()

class User(db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    email = db.Column(db.String(255), unique=True, nullable=False)
    email_verified = db.Column(db.Boolean, default=False)
    password_hash = db.Column(db.String(255), nullable=False)
    slug = db.Column(db.String(50), unique=True, nullable=False)
    display_name = db.Column(db.String(100), nullable=False)
    date_of_birth = db.Column(db.Date, nullable=False)
    profile_image_url = db.Column(db.String(500))
    plan_type = db.Column(db.Enum('free', 'monthly24_99', 'premium', name='plan_types'), default='free')
    plan_expires_at = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    is_banned = db.Column(db.Boolean, default=False)
    ban_reason = db.Column(db.Text)
    system_messages_enabled = db.Column(db.Boolean, default=False)
    
    # Relacionamentos
    messages = db.relationship('Message', backref='owner', lazy=True, cascade='all, delete-orphan')
    payments = db.relationship('Payment', backref='user', lazy=True)
    reveals = db.relationship('RevealLog', backref='user', lazy=True)

class Message(db.Model):
    __tablename__ = 'messages'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    slug_owner = db.Column(db.String(50), db.ForeignKey('users.slug'), nullable=False)
    text = db.Column(db.Text, nullable=False)
    audio_url = db.Column(db.String(500))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    ip_hash = db.Column(db.String(64), nullable=False)
    geo_country = db.Column(db.String(2))
    geo_region = db.Column(db.String(100))
    geo_city = db.Column(db.String(100))
    geo_lat = db.Column(db.Float)
    geo_lon = db.Column(db.Float)
    provider_confidence = db.Column(db.Integer, default=0)
    vpn_flag = db.Column(db.Boolean, default=False)
    user_agent = db.Column(db.Text)
    accept_language = db.Column(db.String(100))
    moderation_status = db.Column(db.String(20), default='pending')
    reports_count = db.Column(db.Integer, default=0)
    is_system_message = db.Column(db.Boolean, default=False)
    system_template_id = db.Column(db.String(50))
    is_locked = db.Column(db.Boolean, default=False)
    locked_price_cents = db.Column(db.Integer, default=0)
    reveal_count = db.Column(db.Integer, default=0)
    last_reveal_at = db.Column(db.DateTime)
    
    # Relacionamentos
    reveals = db.relationship('RevealLog', backref='message', lazy=True)

class RevealLog(db.Model):
    __tablename__ = 'reveal_logs'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    message_id = db.Column(db.String(36), db.ForeignKey('messages.id'), nullable=False)
    user_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    payment_provider = db.Column(db.String(50))
    payment_id = db.Column(db.String(100))
    amount_cents = db.Column(db.Integer, nullable=False)
    city = db.Column(db.String(100))
    region = db.Column(db.String(100))
    confidence_score = db.Column(db.Integer)
    map_geojson = db.Column(db.JSON)
    notes = db.Column(db.Text)

class Payment(db.Model):
    __tablename__ = 'payments'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    provider = db.Column(db.String(50), nullable=False)  # 'pix', 'stripe', 'gerencianet'
    provider_payment_id = db.Column(db.String(100))
    amount_cents = db.Column(db.Integer, nullable=False)
    currency = db.Column(db.String(3), default='BRL')
    status = db.Column(db.String(20), default='pending')  # 'pending', 'completed', 'failed', 'cancelled'
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    completed_at = db.Column(db.DateTime)
    payment_metadata = db.Column(db.JSON)

class AdminAuditLog(db.Model):
    __tablename__ = 'admin_audit_logs'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    admin_id = db.Column(db.String(36), db.ForeignKey('users.id'), nullable=False)
    action = db.Column(db.String(100), nullable=False)
    target = db.Column(db.String(100))
    details = db.Column(db.JSON)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class IPVault(db.Model):
    __tablename__ = 'ip_vault'
    
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    message_id = db.Column(db.String(36), db.ForeignKey('messages.id'), nullable=False)
    ip_encrypted = db.Column(db.Text, nullable=False)
    salt = db.Column(db.String(32), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

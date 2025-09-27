from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from src.models.database import db, User, Message, RevealLog
from datetime import datetime, timedelta
from sqlalchemy import func

user_bp = Blueprint('user', __name__)

@user_bp.route('/dashboard', methods=['GET'])
@jwt_required()
def get_dashboard():
    """Obter dados do dashboard do usuário"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'message': 'Usuário não encontrado'}), 404
        
        # Estatísticas
        total_messages = Message.query.filter_by(slug_owner=user.slug).count()
        
        # Mensagens de hoje
        today = datetime.utcnow().date()
        today_messages = Message.query.filter(
            Message.slug_owner == user.slug,
            func.date(Message.created_at) == today
        ).count()
        
        # Reveals disponíveis (para usuários free)
        reveals_available = 0
        if user.plan_type == 'free':
            # Simular saldo de reveals (em produção seria baseado em pagamentos)
            reveals_available = 0
        else:
            reveals_available = 999  # Ilimitado para premium
        
        return jsonify({
            'stats': {
                'messagesCount': total_messages,
                'todayMessages': today_messages,
                'revealsAvailable': reveals_available
            },
            'systemMessagesEnabled': user.system_messages_enabled
        }), 200
        
    except Exception as e:
        return jsonify({'message': 'Erro interno do servidor'}), 500

@user_bp.route('/inbox', methods=['GET'])
@jwt_required()
def get_inbox():
    """Obter mensagens do usuário"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'message': 'Usuário não encontrado'}), 404
        
        # Buscar mensagens
        messages = Message.query.filter_by(slug_owner=user.slug).order_by(Message.created_at.desc()).all()
        
        # Formatar mensagens
        formatted_messages = []
        for message in messages:
            formatted_messages.append({
                'id': message.id,
                'text': message.text,
                'createdAt': message.created_at.isoformat(),
                'isSystemMessage': message.is_system_message,
                'vpnFlag': message.vpn_flag,
                'reportsCount': message.reports_count,
                'isLocked': message.is_locked,
                'lockedPriceCents': message.locked_price_cents,
                'revealCount': message.reveal_count,
                'moderationStatus': message.moderation_status
            })
        
        return jsonify({
            'messages': formatted_messages
        }), 200
        
    except Exception as e:
        return jsonify({'message': 'Erro interno do servidor'}), 500

@user_bp.route('/settings', methods=['PUT'])
@jwt_required()
def update_settings():
    """Atualizar configurações do usuário"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'message': 'Usuário não encontrado'}), 404
        
        data = request.get_json()
        
        # Atualizar configurações permitidas
        if 'systemMessagesEnabled' in data:
            user.system_messages_enabled = bool(data['systemMessagesEnabled'])
        
        if 'displayName' in data and data['displayName'].strip():
            user.display_name = data['displayName'].strip()
        
        db.session.commit()
        
        return jsonify({'message': 'Configurações atualizadas com sucesso'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': 'Erro interno do servidor'}), 500

@user_bp.route('/profile', methods=['GET'])
@jwt_required()
def get_profile():
    """Obter perfil completo do usuário"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'message': 'Usuário não encontrado'}), 404
        
        return jsonify({
            'id': user.id,
            'email': user.email,
            'displayName': user.display_name,
            'slug': user.slug,
            'planType': user.plan_type,
            'planExpiresAt': user.plan_expires_at.isoformat() if user.plan_expires_at else None,
            'profileImage': user.profile_image_url,
            'createdAt': user.created_at.isoformat(),
            'systemMessagesEnabled': user.system_messages_enabled
        }), 200
        
    except Exception as e:
        return jsonify({'message': 'Erro interno do servidor'}), 500

@user_bp.route('/stats', methods=['GET'])
@jwt_required()
def get_user_stats():
    """Obter estatísticas detalhadas do usuário"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'message': 'Usuário não encontrado'}), 404
        
        # Estatísticas por período
        now = datetime.utcnow()
        
        # Últimos 7 dias
        week_ago = now - timedelta(days=7)
        messages_week = Message.query.filter(
            Message.slug_owner == user.slug,
            Message.created_at >= week_ago
        ).count()
        
        # Últimos 30 dias
        month_ago = now - timedelta(days=30)
        messages_month = Message.query.filter(
            Message.slug_owner == user.slug,
            Message.created_at >= month_ago
        ).count()
        
        # Total de reveals
        total_reveals = RevealLog.query.filter_by(user_id=user.id).count()
        
        # Mensagens por status de moderação
        approved = Message.query.filter_by(slug_owner=user.slug, moderation_status='approved').count()
        blocked = Message.query.filter_by(slug_owner=user.slug, moderation_status='blocked').count()
        pending = Message.query.filter_by(slug_owner=user.slug, moderation_status='pending').count()
        
        return jsonify({
            'messagesWeek': messages_week,
            'messagesMonth': messages_month,
            'totalReveals': total_reveals,
            'moderation': {
                'approved': approved,
                'blocked': blocked,
                'pending': pending
            }
        }), 200
        
    except Exception as e:
        return jsonify({'message': 'Erro interno do servidor'}), 500

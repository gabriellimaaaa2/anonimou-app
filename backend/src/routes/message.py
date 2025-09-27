from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from src.models.database import db, User, Message, RevealLog
from datetime import datetime

message_bp = Blueprint('message', __name__)

@message_bp.route('/<message_id>', methods=['GET'])
@jwt_required()
def get_message(message_id):
    """Obter detalhes de uma mensagem específica"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'message': 'Usuário não encontrado'}), 404
        
        message = Message.query.filter_by(id=message_id, slug_owner=user.slug).first()
        
        if not message:
            return jsonify({'message': 'Mensagem não encontrada'}), 404
        
        return jsonify({
            'id': message.id,
            'text': message.text,
            'createdAt': message.created_at.isoformat(),
            'isSystemMessage': message.is_system_message,
            'vpnFlag': message.vpn_flag,
            'reportsCount': message.reports_count,
            'isLocked': message.is_locked,
            'lockedPriceCents': message.locked_price_cents,
            'revealCount': message.reveal_count,
            'moderationStatus': message.moderation_status,
            'geoCity': message.geo_city,
            'geoRegion': message.geo_region,
            'geoCountry': message.geo_country,
            'providerConfidence': message.provider_confidence
        }), 200
        
    except Exception as e:
        return jsonify({'message': 'Erro interno do servidor'}), 500

@message_bp.route('/<message_id>', methods=['DELETE'])
@jwt_required()
def delete_message(message_id):
    """Deletar uma mensagem"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'message': 'Usuário não encontrado'}), 404
        
        message = Message.query.filter_by(id=message_id, slug_owner=user.slug).first()
        
        if not message:
            return jsonify({'message': 'Mensagem não encontrada'}), 404
        
        db.session.delete(message)
        db.session.commit()
        
        return jsonify({'message': 'Mensagem deletada com sucesso'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': 'Erro interno do servidor'}), 500

@message_bp.route('/<message_id>/report', methods=['POST'])
@jwt_required()
def report_message(message_id):
    """Reportar uma mensagem"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'message': 'Usuário não encontrado'}), 404
        
        message = Message.query.filter_by(id=message_id, slug_owner=user.slug).first()
        
        if not message:
            return jsonify({'message': 'Mensagem não encontrada'}), 404
        
        data = request.get_json()
        reason = data.get('reason', 'inappropriate')
        
        # Incrementar contador de reports
        message.reports_count += 1
        
        # Se muitos reports, marcar para revisão
        if message.reports_count >= 3:
            message.moderation_status = 'flagged'
        
        db.session.commit()
        
        return jsonify({'message': 'Mensagem reportada com sucesso'}), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': 'Erro interno do servidor'}), 500

@message_bp.route('/<message_id>/reveal/initiate', methods=['POST'])
@jwt_required()
def initiate_reveal(message_id):
    """Iniciar processo de reveal de localização"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'message': 'Usuário não encontrado'}), 404
        
        message = Message.query.filter_by(id=message_id, slug_owner=user.slug).first()
        
        if not message:
            return jsonify({'message': 'Mensagem não encontrada'}), 404
        
        if message.is_system_message:
            return jsonify({'message': 'Não é possível revelar localização de mensagens do sistema'}), 400
        
        # Verificar se usuário é premium
        if user.plan_type in ['monthly24_99', 'premium']:
            # Usuário premium - reveal gratuito
            return jsonify({
                'requiresPayment': False,
                'city': message.geo_city,
                'region': message.geo_region,
                'confidence': message.provider_confidence,
                'vpnDetected': message.vpn_flag
            }), 200
        else:
            # Usuário free - requer pagamento
            return jsonify({
                'requiresPayment': True,
                'price': 5.00,
                'priceCents': 500,
                'paymentMethods': ['pix', 'card']
            }), 200
        
    except Exception as e:
        return jsonify({'message': 'Erro interno do servidor'}), 500

@message_bp.route('/<message_id>/reveal', methods=['GET'])
@jwt_required()
def get_reveal(message_id):
    """Obter dados de reveal (após pagamento ou para premium)"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'message': 'Usuário não encontrado'}), 404
        
        message = Message.query.filter_by(id=message_id, slug_owner=user.slug).first()
        
        if not message:
            return jsonify({'message': 'Mensagem não encontrada'}), 404
        
        # Verificar se já foi revelado ou se usuário é premium
        existing_reveal = RevealLog.query.filter_by(message_id=message_id, user_id=user_id).first()
        
        if not existing_reveal and user.plan_type not in ['monthly24_99', 'premium']:
            return jsonify({'message': 'Pagamento necessário para reveal'}), 402
        
        # Calcular confiança baseada em heurísticas
        confidence = message.provider_confidence
        
        # Ajustar confiança baseado em VPN
        if message.vpn_flag:
            confidence = max(0, confidence - 30)
        
        # Simular dados de mapa (em produção seria GeoJSON real)
        map_data = {
            'type': 'Feature',
            'geometry': {
                'type': 'Point',
                'coordinates': [message.geo_lon, message.geo_lat]
            },
            'properties': {
                'city': message.geo_city,
                'region': message.geo_region
            }
        }
        
        # Registrar reveal se não existir
        if not existing_reveal:
            reveal_log = RevealLog(
                message_id=message_id,
                user_id=user_id,
                amount_cents=0 if user.plan_type in ['monthly24_99', 'premium'] else 500,
                city=message.geo_city,
                region=message.geo_region,
                confidence_score=confidence,
                map_geojson=map_data
            )
            db.session.add(reveal_log)
            
            # Atualizar contadores da mensagem
            message.reveal_count += 1
            message.last_reveal_at = datetime.utcnow()
            
            db.session.commit()
        
        return jsonify({
            'city': message.geo_city,
            'region': message.geo_region,
            'country': message.geo_country,
            'confidence': confidence,
            'vpnDetected': message.vpn_flag,
            'mapData': map_data,
            'revealedAt': existing_reveal.created_at.isoformat() if existing_reveal else datetime.utcnow().isoformat()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': 'Erro interno do servidor'}), 500

@message_bp.route('/<message_id>/unlock', methods=['POST'])
@jwt_required()
def unlock_message(message_id):
    """Desbloquear mensagem bloqueada (mediante pagamento)"""
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'message': 'Usuário não encontrado'}), 404
        
        message = Message.query.filter_by(id=message_id, slug_owner=user.slug).first()
        
        if not message:
            return jsonify({'message': 'Mensagem não encontrada'}), 404
        
        if not message.is_locked:
            return jsonify({'message': 'Mensagem já está desbloqueada'}), 400
        
        # Verificar se usuário é premium (desbloqueio gratuito)
        if user.plan_type in ['monthly24_99', 'premium']:
            message.is_locked = False
            db.session.commit()
            
            return jsonify({
                'message': 'Mensagem desbloqueada com sucesso',
                'text': message.text
            }), 200
        else:
            # Usuário free - requer pagamento
            data = request.get_json()
            payment_method = data.get('payment_method')
            
            if payment_method not in ['pix', 'card']:
                return jsonify({'message': 'Método de pagamento inválido'}), 400
            
            # Simular processo de pagamento
            return jsonify({
                'requiresPayment': True,
                'price': message.locked_price_cents / 100,
                'paymentMethod': payment_method,
                'message': 'Pagamento necessário para desbloquear mensagem'
            }), 402
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': 'Erro interno do servidor'}), 500

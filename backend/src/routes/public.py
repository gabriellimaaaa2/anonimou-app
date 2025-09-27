from flask import Blueprint, request, jsonify
from src.models.database import db, User, Message, IPVault
import hashlib
import hmac
import os
import requests
from datetime import datetime, timedelta
import json

public_bp = Blueprint('public', __name__)

# Rate limiting simples (em produção usar Redis)
rate_limit_storage = {}

def get_client_ip():
    """Obter IP real do cliente"""
    if request.headers.get('X-Forwarded-For'):
        return request.headers.get('X-Forwarded-For').split(',')[0].strip()
    elif request.headers.get('X-Real-IP'):
        return request.headers.get('X-Real-IP')
    else:
        return request.remote_addr

def hash_ip(ip):
    """Criar hash do IP para armazenamento seguro"""
    secret = os.environ.get('HMAC_SECRET', 'default-secret-key')
    return hmac.new(secret.encode(), ip.encode(), hashlib.sha256).hexdigest()

def encrypt_ip(ip):
    """Criptografar IP para armazenamento no vault (simulado)"""
    # Em produção, usar criptografia real
    import base64
    return base64.b64encode(ip.encode()).decode()

def check_rate_limit(ip, slug):
    """Verificar rate limit"""
    now = datetime.utcnow()
    key = f"{ip}:{slug}"
    
    if key not in rate_limit_storage:
        rate_limit_storage[key] = []
    
    # Limpar entradas antigas (mais de 1 hora)
    rate_limit_storage[key] = [
        timestamp for timestamp in rate_limit_storage[key]
        if now - timestamp < timedelta(hours=1)
    ]
    
    # Verificar limites
    if len(rate_limit_storage[key]) >= 5:  # 5 mensagens por hora
        return False
    
    # Adicionar timestamp atual
    rate_limit_storage[key].append(now)
    return True

def get_geo_info(ip):
    """Obter informações geográficas do IP"""
    try:
        # Simular dados de GeoIP (em produção usar MaxMind)
        if ip.startswith('192.168.') or ip.startswith('127.'):
            return {
                'country': 'BR',
                'region': 'São Paulo',
                'city': 'São Paulo',
                'lat': -23.5505,
                'lon': -46.6333,
                'confidence': 85,
                'vpn': False
            }
        
        # Usar serviço público para teste (limitado)
        response = requests.get(f'http://ip-api.com/json/{ip}', timeout=3)
        if response.status_code == 200:
            data = response.json()
            if data['status'] == 'success':
                return {
                    'country': data.get('countryCode', 'BR'),
                    'region': data.get('regionName', 'Unknown'),
                    'city': data.get('city', 'Unknown'),
                    'lat': data.get('lat', 0),
                    'lon': data.get('lon', 0),
                    'confidence': 70,
                    'vpn': data.get('proxy', False)
                }
    except:
        pass
    
    return {
        'country': 'BR',
        'region': 'Unknown',
        'city': 'Unknown',
        'lat': 0,
        'lon': 0,
        'confidence': 0,
        'vpn': False
    }

def moderate_message(text):
    """Moderação básica de mensagem"""
    # Lista de palavras proibidas (simplificada)
    blocked_words = [
        'spam', 'scam', 'hack', 'kill', 'die', 'suicide',
        'bomb', 'terror', 'drug', 'cocaine', 'heroin'
    ]
    
    text_lower = text.lower()
    for word in blocked_words:
        if word in text_lower:
            return 'blocked', f'Mensagem contém conteúdo proibido: {word}'
    
    # Verificar se é muito longa
    if len(text) > 500:
        return 'blocked', 'Mensagem muito longa'
    
    # Verificar spam (muita repetição)
    words = text.split()
    if len(set(words)) < len(words) * 0.3 and len(words) > 10:
        return 'blocked', 'Possível spam detectado'
    
    return 'approved', 'Mensagem aprovada'

@public_bp.route('/<slug>', methods=['GET'])
def get_user_profile(slug):
    """Obter perfil público do usuário"""
    try:
        user = User.query.filter_by(slug=slug).first()
        
        if not user or user.is_banned:
            return jsonify({'message': 'Usuário não encontrado'}), 404
        
        # Contar mensagens
        message_count = Message.query.filter_by(slug_owner=slug).count()
        
        return jsonify({
            'displayName': user.display_name,
            'slug': user.slug,
            'profileImage': user.profile_image_url,
            'stats': {
                'messagesCount': message_count
            }
        }), 200
        
    except Exception as e:
        return jsonify({'message': 'Erro interno do servidor'}), 500

@public_bp.route('/<slug>/send', methods=['POST'])
def send_message(slug):
    """Enviar mensagem anônima"""
    try:
        # Verificar se usuário existe
        user = User.query.filter_by(slug=slug).first()
        if not user or user.is_banned:
            return jsonify({'message': 'Usuário não encontrado'}), 404
        
        data = request.get_json()
        if not data.get('text') or not data['text'].strip():
            return jsonify({'message': 'Mensagem não pode estar vazia'}), 400
        
        # Obter informações do cliente
        client_ip = get_client_ip()
        user_agent = request.headers.get('User-Agent', '')
        accept_language = request.headers.get('Accept-Language', '')
        
        # Verificar rate limit
        if not check_rate_limit(client_ip, slug):
            return jsonify({'message': 'Muitas mensagens enviadas. Tente novamente em 1 hora.'}), 429
        
        # Moderar mensagem
        moderation_status, moderation_reason = moderate_message(data['text'])
        
        # Obter informações geográficas
        geo_info = get_geo_info(client_ip)
        
        # Criar hash do IP
        ip_hash = hash_ip(client_ip)
        
        # Criar mensagem
        message = Message(
            slug_owner=slug,
            text=data['text'].strip(),
            ip_hash=ip_hash,
            geo_country=geo_info['country'],
            geo_region=geo_info['region'],
            geo_city=geo_info['city'],
            geo_lat=geo_info['lat'],
            geo_lon=geo_info['lon'],
            provider_confidence=geo_info['confidence'],
            vpn_flag=geo_info['vpn'],
            user_agent=user_agent,
            accept_language=accept_language,
            moderation_status=moderation_status
        )
        
        # Se mensagem foi bloqueada, marcar como locked
        if moderation_status == 'blocked':
            message.is_locked = True
            message.locked_price_cents = 500  # R$ 5,00
        
        db.session.add(message)
        db.session.flush()  # Para obter o ID
        
        # Armazenar IP criptografado no vault
        ip_vault = IPVault(
            message_id=message.id,
            ip_encrypted=encrypt_ip(client_ip),
            salt=os.urandom(16).hex()
        )
        db.session.add(ip_vault)
        
        db.session.commit()
        
        return jsonify({
            'status': 'queued' if moderation_status == 'approved' else 'blocked',
            'messageId': message.id,
            'message': 'Mensagem enviada com sucesso!' if moderation_status == 'approved' else 'Mensagem foi bloqueada pela moderação'
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': 'Erro interno do servidor'}), 500

@public_bp.route('/<slug>/stats', methods=['GET'])
def get_user_stats(slug):
    """Obter estatísticas públicas do usuário"""
    try:
        user = User.query.filter_by(slug=slug).first()
        
        if not user or user.is_banned:
            return jsonify({'message': 'Usuário não encontrado'}), 404
        
        # Contar mensagens por status
        total_messages = Message.query.filter_by(slug_owner=slug).count()
        approved_messages = Message.query.filter_by(slug_owner=slug, moderation_status='approved').count()
        
        return jsonify({
            'totalMessages': total_messages,
            'approvedMessages': approved_messages,
            'userSince': user.created_at.isoformat()
        }), 200
        
    except Exception as e:
        return jsonify({'message': 'Erro interno do servidor'}), 500

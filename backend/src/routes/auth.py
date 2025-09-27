from flask import Blueprint, request, jsonify
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity
from src.models.database import db, User
import bcrypt
import re
from datetime import datetime, date, timedelta

auth_bp = Blueprint('auth', __name__)

# Configurar JWT
jwt = JWTManager()

def init_jwt(app):
    app.config['JWT_SECRET_KEY'] = 'your-secret-string'  # TODO: Mover para env
    app.config['JWT_ACCESS_TOKEN_EXPIRES'] = timedelta(days=7)
    jwt.init_app(app)

def validate_password(password):
    """Validar força da senha"""
    if len(password) < 10:
        return False, "Senha deve ter pelo menos 10 caracteres"
    
    if not re.search(r'[A-Z]', password):
        return False, "Senha deve conter pelo menos uma letra maiúscula"
    
    if not re.search(r'[a-z]', password):
        return False, "Senha deve conter pelo menos uma letra minúscula"
    
    if not re.search(r'\d', password):
        return False, "Senha deve conter pelo menos um número"
    
    if not re.search(r'[!@#$%^&*(),.?\":{}|<>]', password):
        return False, "Senha deve conter pelo menos um símbolo"
    
    return True, "Senha válida"

def validate_age(dob_str):
    """Validar se usuário tem pelo menos 16 anos"""
    try:
        birth_date = datetime.strptime(dob_str, '%Y-%m-%d').date()
        today = date.today()
        age = today.year - birth_date.year - ((today.month, today.day) < (birth_date.month, birth_date.day))
        return age >= 16
    except:
        return False

@auth_bp.route('/register', methods=['POST'])
def register():
    try:
        data = request.get_json()
        
        # Validações
        required_fields = ['email', 'password', 'confirmPassword', 'displayName', 'slug', 'dob', 'acceptTerms']
        for field in required_fields:
            if field not in data or not data[field]:
                return jsonify({'message': f'Campo {field} é obrigatório'}), 400
        
        if data['password'] != data['confirmPassword']:
            return jsonify({'message': 'Senhas não coincidem'}), 400
        
        # Validar força da senha
        is_valid, message = validate_password(data['password'])
        if not is_valid:
            return jsonify({'message': message}), 400
        
        # Validar idade
        if not validate_age(data['dob']):
            return jsonify({'message': 'Você deve ter pelo menos 16 anos'}), 400
        
        if not data['acceptTerms']:
            return jsonify({'message': 'Você deve aceitar os termos de uso'}), 400
        
        # Verificar se email já existe
        if User.query.filter_by(email=data['email']).first():
            return jsonify({'message': 'Email já cadastrado'}), 400
        
        # Verificar se slug já existe
        if User.query.filter_by(slug=data['slug']).first():
            return jsonify({'message': 'Este link já está em uso'}), 400
        
        # Criar hash da senha
        password_hash = bcrypt.hashpw(data['password'].encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        
        # Criar usuário
        user = User(
            email=data['email'],
            password_hash=password_hash,
            display_name=data['displayName'],
            slug=data['slug'],
            date_of_birth=datetime.strptime(data['dob'], '%Y-%m-%d').date()
        )
        
        db.session.add(user)
        db.session.commit()
        
        return jsonify({
            'message': 'Conta criada com sucesso! Verifique seu email.',
            'userId': user.id
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': 'Erro interno do servidor'}), 500

@auth_bp.route('/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        
        if not data.get('email') or not data.get('password'):
            return jsonify({'message': 'Email e senha são obrigatórios'}), 400
        
        user = User.query.filter_by(email=data['email']).first()
        
        if not user or not bcrypt.checkpw(data['password'].encode('utf-8'), user.password_hash.encode('utf-8')):
            return jsonify({'message': 'Email ou senha incorretos'}), 401
        
        if user.is_banned:
            return jsonify({'message': 'Sua conta foi suspensa'}), 403
        
        # Criar token JWT
        access_token = create_access_token(identity=user.id)
        
        return jsonify({
            'token': access_token,
            'user': {
                'id': user.id,
                'email': user.email,
                'displayName': user.display_name,
                'slug': user.slug,
                'planType': user.plan_type,
                'profileImage': user.profile_image_url
            }
        }), 200
        
    except Exception as e:
        return jsonify({'message': 'Erro interno do servidor'}), 500

@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def get_current_user():
    try:
        user_id = get_jwt_identity()
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'message': 'Usuário não encontrado'}), 404
        
        return jsonify({
            'user': {
                'id': user.id,
                'email': user.email,
                'displayName': user.display_name,
                'slug': user.slug,
                'planType': user.plan_type,
                'profileImage': user.profile_image_url
            }
        }), 200
        
    except Exception as e:
        return jsonify({'message': 'Erro interno do servidor'}), 500

@auth_bp.route('/forgot-password', methods=['POST'])
def forgot_password():
    try:
        data = request.get_json()
        
        if not data.get('email'):
            return jsonify({'message': 'Email é obrigatório'}), 400
        
        user = User.query.filter_by(email=data['email']).first()
        
        # Por segurança, sempre retornar sucesso mesmo se email não existir
        return jsonify({
            'message': 'Se o email existir, você receberá instruções para redefinir sua senha'
        }), 200
        
    except Exception as e:
        return jsonify({'message': 'Erro interno do servidor'}), 500

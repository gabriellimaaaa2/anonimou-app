from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from src.models.database import db, User, Message, Payment, AdminAuditLog

admin_bp = Blueprint('admin', __name__)

@admin_bp.route('/stats', methods=['GET'])
@jwt_required()
def get_admin_stats():
    """Obter estatísticas administrativas"""
    try:
        # TODO: Verificar se usuário é admin
        
        total_users = User.query.count()
        total_messages = Message.query.count()
        total_payments = Payment.query.count()
        
        return jsonify({
            'totalUsers': total_users,
            'totalMessages': total_messages,
            'totalPayments': total_payments
        }), 200
        
    except Exception as e:
        return jsonify({'message': 'Erro interno do servidor'}), 500

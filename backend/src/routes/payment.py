from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from src.models.database import db, User, Payment

payment_bp = Blueprint('payment', __name__)

@payment_bp.route('/create', methods=['POST'])
@jwt_required()
def create_payment():
    """Criar novo pagamento"""
    try:
        user_id = get_jwt_identity()
        data = request.get_json()
        
        payment = Payment(
            user_id=user_id,
            provider=data.get('provider', 'pix'),
            amount_cents=data.get('amount_cents', 500),
            status='pending'
        )
        
        db.session.add(payment)
        db.session.commit()
        
        return jsonify({
            'paymentId': payment.id,
            'status': 'pending'
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'message': 'Erro interno do servidor'}), 500

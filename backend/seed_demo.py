#!/usr/bin/env python3
"""
Script para popular o banco de dados com dados de demonstração
"""

import os
import sys
sys.path.insert(0, os.path.dirname(__file__))

from src.main import app
from src.models.database import db, User, Message
import bcrypt
from datetime import datetime, timedelta
import random

def create_demo_data():
    """Criar dados de demonstração"""
    
    with app.app_context():
        # Limpar dados existentes (cuidado em produção!)
        print("Limpando dados existentes...")
        db.drop_all()
        db.create_all()
        
        # Criar usuário demo
        print("Criando usuário demo...")
        password_hash = bcrypt.hashpw('Demo!12345'.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        
        demo_user = User(
            email='demo@anonimou.test',
            password_hash=password_hash,
            display_name='Usuário Demo',
            slug='demo',
            date_of_birth=datetime(1995, 5, 15).date(),
            plan_type='free',
            system_messages_enabled=True
        )
        
        db.session.add(demo_user)
        db.session.flush()  # Para obter o ID
        
        # Mensagens de exemplo
        sample_messages = [
            "Você é uma pessoa incrível! Continue sendo assim! ✨",
            "Adorei seu último post no Instagram, muito inspirador!",
            "Tenho uma crush em você há muito tempo... 😍",
            "Você tem um sorriso lindo que ilumina qualquer ambiente!",
            "Gostaria de te conhecer melhor, vamos tomar um café?",
            "Você é muito talentoso(a), admiro muito seu trabalho!",
            "Sua personalidade é cativante, você é especial!",
            "Quero dizer que você faz a diferença na vida das pessoas",
            "Você tem uma energia muito positiva, obrigado por existir!",
            "Sempre quis te falar isso: você é demais! 🔥"
        ]
        
        # Mensagens do sistema (3 das 10)
        system_templates = [
            "Você tem um sorriso lindo!",
            "Adorei sua vibe, continue assim!",
            "Gostaria de me aproximar mais de você, vamos tomar um sorvete?"
        ]
        
        print("Criando mensagens de exemplo...")
        
        # Criar mensagens normais
        for i, text in enumerate(sample_messages[:7]):
            message = Message(
                slug_owner='demo',
                text=text,
                ip_hash=f'hash_{i}',
                geo_country='BR',
                geo_region='São Paulo',
                geo_city='São Paulo',
                geo_lat=-23.5505,
                geo_lon=-46.6333,
                provider_confidence=random.randint(60, 95),
                vpn_flag=random.choice([True, False]),
                user_agent='Mozilla/5.0 (Demo Browser)',
                moderation_status='approved',
                created_at=datetime.utcnow() - timedelta(days=random.randint(0, 7))
            )
            db.session.add(message)
        
        # Criar mensagens do sistema
        for i, text in enumerate(system_templates):
            message = Message(
                slug_owner='demo',
                text=text,
                ip_hash=f'system_hash_{i}',
                geo_country='BR',
                geo_region='Sistema',
                geo_city='Sistema',
                geo_lat=0,
                geo_lon=0,
                provider_confidence=0,
                vpn_flag=False,
                user_agent='System',
                moderation_status='approved',
                is_system_message=True,
                system_template_id=f'template_{i}',
                created_at=datetime.utcnow() - timedelta(hours=random.randint(1, 48))
            )
            db.session.add(message)
        
        # Commit todas as mudanças
        db.session.commit()
        
        print("✅ Dados de demonstração criados com sucesso!")
        print("\n📋 Informações de acesso:")
        print("Email: demo@anonimou.test")
        print("Senha: Demo!12345")
        print("Link público: http://localhost:5173/demo")
        print("\n🎯 O usuário demo possui:")
        print("- 7 mensagens normais")
        print("- 3 mensagens do sistema")
        print("- Mensagens do sistema habilitadas")
        print("- Plano gratuito")

if __name__ == '__main__':
    create_demo_data()

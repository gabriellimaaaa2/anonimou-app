import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Send, Shield, Eye, MessageCircle } from 'lucide-react'
import axios from 'axios'

const PublicPage = () => {
  const { slug } = useParams()
  const [userData, setUserData] = useState(null)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    loadUserData()
  }, [slug])

  const loadUserData = async () => {
    try {
      const response = await axios.get(`/api/public/${slug}`)
      setUserData(response.data)
    } catch (error) {
      console.error('Erro ao carregar dados do usuário:', error)
      setError('Usuário não encontrado')
    } finally {
      setLoading(false)
    }
  }

  const sendMessage = async () => {
    if (!message.trim()) {
      setError('Digite uma mensagem')
      return
    }

    if (message.length > 500) {
      setError('Mensagem muito longa (máximo 500 caracteres)')
      return
    }

    setSending(true)
    setError('')
    setSuccess('')

    try {
      await axios.post(`/api/public/${slug}/send`, {
        text: message.trim()
      })
      
      setSuccess('Mensagem enviada com sucesso! 🎉')
      setMessage('')
    } catch (error) {
      if (error.response?.status === 429) {
        setError('Muitas mensagens enviadas. Tente novamente em alguns minutos.')
      } else {
        setError(error.response?.data?.message || 'Erro ao enviar mensagem')
      }
    } finally {
      setSending(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 flex items-center justify-center">
        <div className="text-white">Carregando...</div>
      </div>
    )
  }

  if (error && !userData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 flex items-center justify-center">
        <Card className="bg-gray-900/50 border-gray-700 max-w-md">
          <CardContent className="pt-6 text-center">
            <div className="text-red-400 text-lg mb-4">Usuário não encontrado</div>
            <p className="text-gray-400">
              Verifique se o link está correto ou se o usuário ainda existe.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800">
      {/* Header */}
      <header className="border-b border-gray-800 bg-black/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-center">
            <div className="flex items-center space-x-2">
              <div className="w-10 h-10 bg-gradient-to-r from-yellow-400 to-yellow-600 rounded-full flex items-center justify-center">
                <span className="text-black font-bold text-xl">A</span>
              </div>
              <span className="text-2xl font-bold text-white">Anônimou</span>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto space-y-8">
          {/* Perfil do usuário */}
          <Card className="bg-gray-900/50 border-gray-700">
            <CardHeader className="text-center">
              <Avatar className="w-24 h-24 mx-auto mb-4">
                <AvatarImage src={userData?.profileImage} />
                <AvatarFallback className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-black text-3xl">
                  {userData?.displayName?.charAt(0) || 'A'}
                </AvatarFallback>
              </Avatar>
              <CardTitle className="text-2xl text-white">{userData?.displayName}</CardTitle>
              <CardDescription className="text-gray-400">
                @{userData?.slug}
              </CardDescription>
              
              {userData?.stats && (
                <div className="flex justify-center space-x-6 mt-4">
                  <div className="text-center">
                    <div className="text-2xl font-bold text-white">{userData.stats.messagesCount}</div>
                    <div className="text-sm text-gray-400">mensagens</div>
                  </div>
                </div>
              )}
            </CardHeader>
          </Card>

          {/* Formulário de mensagem */}
          <Card className="bg-gray-900/50 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center">
                <MessageCircle className="w-5 h-5 mr-2" />
                Enviar mensagem anônima
              </CardTitle>
              <CardDescription className="text-gray-400">
                Sua mensagem será completamente anônima. Seja respeitoso!
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {success && (
                <Alert className="border-green-500 bg-green-500/10">
                  <AlertDescription className="text-green-400">
                    {success}
                  </AlertDescription>
                </Alert>
              )}

              {error && (
                <Alert className="border-red-500 bg-red-500/10">
                  <AlertDescription className="text-red-400">
                    {error}
                  </AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Digite sua mensagem anônima aqui..."
                  className="bg-gray-800 border-gray-600 text-white focus:border-yellow-400 min-h-[120px] resize-none"
                  maxLength={500}
                />
                <div className="flex justify-between items-center text-sm">
                  <span className="text-gray-400">
                    {message.length}/500 caracteres
                  </span>
                  {message.length > 450 && (
                    <span className="text-yellow-400">
                      Limite quase atingido
                    </span>
                  )}
                </div>
              </div>

              <Button
                onClick={sendMessage}
                disabled={sending || !message.trim()}
                className="w-full bg-gradient-to-r from-yellow-400 to-yellow-600 text-black hover:from-yellow-500 hover:to-yellow-700"
                size="lg"
              >
                <Send className="w-4 h-4 mr-2" />
                {sending ? 'Enviando...' : 'Enviar Mensagem Anônima'}
              </Button>
            </CardContent>
          </Card>

          {/* Informações de segurança */}
          <Card className="bg-gray-900/50 border-gray-700">
            <CardContent className="pt-6">
              <div className="flex items-start space-x-3">
                <Shield className="w-6 h-6 text-green-400 mt-1" />
                <div>
                  <h3 className="text-white font-semibold mb-2">100% Anônimo e Seguro</h3>
                  <ul className="text-gray-400 text-sm space-y-1">
                    <li>• Sua identidade nunca será revelada</li>
                    <li>• Mensagens são moderadas automaticamente</li>
                    <li>• Conteúdo inadequado é bloqueado</li>
                    <li>• Respeite os outros usuários</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* CTA para criar conta */}
          <Card className="bg-gradient-to-r from-yellow-400/10 to-yellow-600/10 border-yellow-400/20">
            <CardContent className="pt-6 text-center">
              <h3 className="text-white font-semibold mb-2">Quer receber mensagens anônimas também?</h3>
              <p className="text-gray-400 mb-4">
                Crie sua conta gratuita no Anônimou e comece a receber mensagens dos seus seguidores
              </p>
              <Button 
                className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-black hover:from-yellow-500 hover:to-yellow-700"
                onClick={() => window.open('/', '_blank')}
              >
                Criar Minha Conta Grátis
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default PublicPage

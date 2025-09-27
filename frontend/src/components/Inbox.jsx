import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { storyGenerator } from '../services/storyGenerator'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { 
  MessageCircle, 
  Eye, 
  Share, 
  Trash2, 
  Flag, 
  Lock, 
  MapPin,
  Instagram,
  Download,
  ArrowLeft,
  Shield,
  AlertTriangle
} from 'lucide-react'
import axios from 'axios'

const Inbox = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedMessage, setSelectedMessage] = useState(null)
  const [response, setResponse] = useState('')
  const [showRevealModal, setShowRevealModal] = useState(false)
  const [revealData, setRevealData] = useState(null)
  const [generatingStory, setGeneratingStory] = useState(false)

  useEffect(() => {
    if (!user) {
      navigate('/login')
      return
    }
    loadMessages()
  }, [user, navigate])

  const loadMessages = async () => {
    try {
      const response = await axios.get('/api/user/inbox')
      setMessages(response.data.messages)
    } catch (error) {
      console.error('Erro ao carregar mensagens:', error)
    } finally {
      setLoading(false)
    }
  }

  const deleteMessage = async (messageId) => {
    try {
      await axios.delete(`/api/message/${messageId}`)
      setMessages(messages.filter(m => m.id !== messageId))
    } catch (error) {
      console.error('Erro ao deletar mensagem:', error)
    }
  }

  const reportMessage = async (messageId, reason) => {
    try {
      await axios.post(`/api/message/${messageId}/report`, { reason })
      alert('Mensagem reportada com sucesso!')
    } catch (error) {
      console.error('Erro ao reportar mensagem:', error)
      alert('Erro ao reportar mensagem')
    }
  }

  const revealLocation = async (messageId) => {
    try {
      const response = await axios.post(`/api/message/${messageId}/reveal/initiate`, {
        method: 'single'
      })
      
      if (response.data.requiresPayment) {
        // Mostrar modal de pagamento
        setRevealData({
          messageId,
          price: response.data.price,
          paymentMethods: response.data.paymentMethods,
          requiresPayment: true
        })
        setShowRevealModal(true)
      } else {
        // Usuário premium - mostrar reveal diretamente
        const revealResponse = await axios.get(`/api/message/${messageId}/reveal`)
        setRevealData({
          ...revealResponse.data,
          requiresPayment: false
        })
        setShowRevealModal(true)
      }
    } catch (error) {
      console.error('Erro ao revelar localização:', error)
      alert('Erro ao revelar localização')
    }
  }

  const shareToInstagram = async (messageId, responseText) => {
    if (!responseText.trim()) {
      alert('Digite uma resposta primeiro!')
      return
    }

    setGeneratingStory(true)
    try {
      const message = messages.find(m => m.id === messageId)
      
      // Gerar imagem usando o serviço local
      const blob = await storyGenerator.generateResponseStory(
        message.text,
        responseText,
        user.displayName
      )
      
      // Baixar a imagem
      storyGenerator.downloadImage(blob, `anonimou-response-${messageId}.png`)
      
      // Aguardar um pouco para o download completar e tentar abrir Instagram
      setTimeout(() => {
        storyGenerator.shareToInstagram()
      }, 1500)
      
      // Fechar modal
      setSelectedMessage(null)
      setResponse('')
      
    } catch (error) {
      console.error('Erro ao compartilhar no Instagram:', error)
      alert('Erro ao gerar imagem. Tente novamente.')
    } finally {
      setGeneratingStory(false)
    }
  }

  const formatTimeAgo = (timestamp) => {
    const now = new Date()
    const messageTime = new Date(timestamp)
    const diffInHours = Math.floor((now - messageTime) / (1000 * 60 * 60))
    
    if (diffInHours < 1) return 'Agora há pouco'
    if (diffInHours < 24) return `${diffInHours}h atrás`
    
    const diffInDays = Math.floor(diffInHours / 24)
    if (diffInDays < 7) return `${diffInDays}d atrás`
    
    return messageTime.toLocaleDateString('pt-BR')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 flex items-center justify-center">
        <div className="text-white">Carregando mensagens...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800">
      {/* Header */}
      <header className="border-b border-gray-800 bg-black/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link to="/dashboard" className="text-yellow-400 hover:text-yellow-300">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <div className="flex items-center space-x-2">
                <MessageCircle className="w-6 h-6 text-yellow-400" />
                <span className="text-xl font-bold text-white">Mensagens</span>
              </div>
            </div>
            <Badge variant="outline" className="border-yellow-400 text-yellow-400">
              {messages.length} mensagens
            </Badge>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {messages.length === 0 ? (
            <Card className="bg-gray-900/50 border-gray-700">
              <CardContent className="pt-12 pb-12 text-center">
                <MessageCircle className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-white mb-2">
                  Nenhuma mensagem ainda
                </h3>
                <p className="text-gray-400 mb-6">
                  Compartilhe seu link para começar a receber mensagens anônimas!
                </p>
                <Link to="/dashboard">
                  <Button className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-black hover:from-yellow-500 hover:to-yellow-700">
                    Compartilhar Meu Link
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {messages.map((message) => (
                <Card key={message.id} className="bg-gray-900/50 border-gray-700 hover:border-gray-600 transition-colors">
                  <CardContent className="p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center space-x-2">
                        <span className="text-gray-400 text-sm">
                          {formatTimeAgo(message.createdAt)}
                        </span>
                        {message.isSystemMessage && (
                          <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
                            <Shield className="w-3 h-3 mr-1" />
                            Sistema
                          </Badge>
                        )}
                        {message.vpnFlag && (
                          <Badge className="bg-orange-500/20 text-orange-400 border-orange-500/30">
                            VPN
                          </Badge>
                        )}
                        {message.reportsCount > 0 && (
                          <Badge className="bg-red-500/20 text-red-400 border-red-500/30">
                            <AlertTriangle className="w-3 h-3 mr-1" />
                            {message.reportsCount} reports
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center space-x-2">
                        {message.isLocked && (
                          <Lock className="w-4 h-4 text-yellow-400" />
                        )}
                      </div>
                    </div>

                    {message.isLocked ? (
                      <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 mb-4">
                        <div className="flex items-center space-x-2 mb-2">
                          <Lock className="w-5 h-5 text-yellow-400" />
                          <span className="text-white font-semibold">Mensagem Bloqueada</span>
                        </div>
                        <p className="text-gray-400 text-sm mb-3">
                          Esta mensagem foi bloqueada pelo sistema. Desbloqueie por R$ {(message.lockedPriceCents / 100).toFixed(2)} ou com assinatura premium.
                        </p>
                        <Button 
                          size="sm" 
                          className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-black hover:from-yellow-500 hover:to-yellow-700"
                        >
                          Desbloquear Mensagem
                        </Button>
                      </div>
                    ) : (
                      <div className="mb-4">
                        <p className="text-white text-lg leading-relaxed">
                          {message.text}
                        </p>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button 
                            size="sm" 
                            className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-black hover:from-yellow-500 hover:to-yellow-700"
                            onClick={() => setSelectedMessage(message)}
                          >
                            <Share className="w-4 h-4 mr-2" />
                            Responder Publicamente
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="bg-gray-900 border-gray-700">
                          <DialogHeader>
                            <DialogTitle className="text-white">Responder Publicamente</DialogTitle>
                            <DialogDescription className="text-gray-400">
                              Sua resposta será preparada para compartilhamento no Instagram Stories
                            </DialogDescription>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div className="bg-gray-800 p-3 rounded-lg">
                              <p className="text-gray-300 text-sm italic">"{selectedMessage?.text}"</p>
                            </div>
                            <Textarea
                              value={response}
                              onChange={(e) => setResponse(e.target.value)}
                              placeholder="Digite sua resposta..."
                              className="bg-gray-800 border-gray-600 text-white focus:border-yellow-400"
                              maxLength={280}
                            />
                            <div className="flex justify-between items-center">
                              <span className="text-gray-400 text-sm">
                                {response.length}/280 caracteres
                              </span>
                              <div className="space-x-2">
                                <Button
                                  onClick={() => shareToInstagram(selectedMessage?.id, response)}
                                  disabled={generatingStory || !response.trim()}
                                  className="bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700"
                                >
                                  <Instagram className="w-4 h-4 mr-2" />
                                  {generatingStory ? 'Gerando...' : 'Compartilhar'}
                                </Button>
                              </div>
                            </div>
                            <Alert className="border-blue-500 bg-blue-500/10">
                              <AlertDescription className="text-blue-400 text-sm">
                                💡 A imagem será baixada automaticamente. Cole ela no seu Instagram Stories!
                              </AlertDescription>
                            </Alert>
                          </div>
                        </DialogContent>
                      </Dialog>

                      {!message.isSystemMessage && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-blue-500 text-blue-400 hover:bg-blue-500 hover:text-white"
                          onClick={() => revealLocation(message.id)}
                        >
                          <MapPin className="w-4 h-4 mr-2" />
                          Revelar Localização (R$ 5,00)
                        </Button>
                      )}

                      <Button
                        size="sm"
                        variant="outline"
                        className="border-red-500 text-red-400 hover:bg-red-500 hover:text-white"
                        onClick={() => reportMessage(message.id, 'inappropriate')}
                      >
                        <Flag className="w-4 h-4 mr-2" />
                        Reportar
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        className="border-gray-500 text-gray-400 hover:bg-gray-500 hover:text-white"
                        onClick={() => deleteMessage(message.id)}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Deletar
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal de Reveal */}
      <Dialog open={showRevealModal} onOpenChange={setShowRevealModal}>
        <DialogContent className="bg-gray-900 border-gray-700 max-w-md">
          <DialogHeader>
            <DialogTitle className="text-white">Revelar Localização</DialogTitle>
            <DialogDescription className="text-gray-400">
              Descubra a localização aproximada de quem enviou esta mensagem
            </DialogDescription>
          </DialogHeader>
          
          {revealData && (
            <div className="space-y-4">
              {revealData.requiresPayment ? (
                <div>
                  <div className="bg-gray-800 p-4 rounded-lg mb-4">
                    <div className="text-center">
                      <MapPin className="w-12 h-12 text-blue-400 mx-auto mb-2" />
                      <h3 className="text-white font-semibold mb-1">Localização Aproximada</h3>
                      <p className="text-gray-400 text-sm">
                        Baseado em GeoIP e análise de dados
                      </p>
                    </div>
                  </div>
                  
                  <div className="text-center mb-4">
                    <div className="text-2xl font-bold text-white mb-1">R$ 5,00</div>
                    <p className="text-gray-400 text-sm">Pagamento único por reveal</p>
                  </div>

                  <div className="space-y-2">
                    <Button className="w-full bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700">
                      Pagar com PIX
                    </Button>
                    <Button className="w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700">
                      Pagar com Cartão
                    </Button>
                  </div>
                </div>
              ) : (
                <div>
                  <div className="bg-gray-800 p-4 rounded-lg mb-4">
                    <h3 className="text-white font-semibold mb-2">Localização Revelada</h3>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Cidade:</span>
                        <span className="text-white">{revealData.city}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Região:</span>
                        <span className="text-white">{revealData.region}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Confiança:</span>
                        <Badge className={`${
                          revealData.confidence >= 80 ? 'bg-green-500/20 text-green-400' :
                          revealData.confidence >= 50 ? 'bg-yellow-500/20 text-yellow-400' :
                          'bg-red-500/20 text-red-400'
                        }`}>
                          {revealData.confidence >= 80 ? 'ALTA' : 
                           revealData.confidence >= 50 ? 'MÉDIA' : 'BAIXA'} 
                          ({revealData.confidence}%)
                        </Badge>
                      </div>
                    </div>
                  </div>
                  
                  <Alert className="border-blue-500 bg-blue-500/10">
                    <AlertDescription className="text-blue-400 text-sm">
                      Baseado em GeoIP (MaxMind), timezone e histórico. VPN {revealData.vpnDetected ? 'detectado' : 'não detectado'}.
                      Não revela identidade pessoal.
                    </AlertDescription>
                  </Alert>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default Inbox

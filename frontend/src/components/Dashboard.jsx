import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { storyGenerator } from '../services/storyGenerator'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { 
  Copy, 
  Download, 
  MessageCircle, 
  Eye, 
  Crown, 
  Settings, 
  LogOut,
  Share,
  Instagram
} from 'lucide-react'
import axios from 'axios'

const Dashboard = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [stats, setStats] = useState({
    messagesCount: 0,
    revealsAvailable: 0,
    todayMessages: 0
  })
  const [systemMessages, setSystemMessages] = useState(false)
  const [loading, setLoading] = useState(true)
  const [generatingStory, setGeneratingStory] = useState(false)

  useEffect(() => {
    if (!user) {
      navigate('/login')
      return
    }
    loadDashboardData()
  }, [user, navigate])

  const loadDashboardData = async () => {
    try {
      const response = await axios.get('/api/user/dashboard')
      setStats(response.data.stats)
      setSystemMessages(response.data.systemMessagesEnabled)
    } catch (error) {
      console.error('Erro ao carregar dashboard:', error)
    } finally {
      setLoading(false)
    }
  }

  const copyLink = () => {
    const link = `${window.location.origin}/${user.slug}`
    navigator.clipboard.writeText(link)
    // TODO: Adicionar toast de sucesso
    alert('Link copiado para a área de transferência!')
  }

  const downloadStoryImage = async () => {
    setGeneratingStory(true)
    try {
      const blob = await storyGenerator.generateLinkStory(user.slug, user.displayName)
      storyGenerator.downloadImage(blob, `anonimou-${user.slug}.png`)
    } catch (error) {
      console.error('Erro ao gerar imagem:', error)
      alert('Erro ao gerar imagem. Tente novamente.')
    } finally {
      setGeneratingStory(false)
    }
  }

  const shareToInstagram = async () => {
    setGeneratingStory(true)
    try {
      // Gerar e baixar a imagem primeiro
      const blob = await storyGenerator.generateLinkStory(user.slug, user.displayName)
      storyGenerator.downloadImage(blob, `anonimou-${user.slug}.png`)
      
      // Aguardar um pouco para o download completar
      setTimeout(() => {
        storyGenerator.shareToInstagram()
      }, 1500)
      
    } catch (error) {
      console.error('Erro ao compartilhar:', error)
      alert('Erro ao preparar compartilhamento. Tente novamente.')
    } finally {
      setGeneratingStory(false)
    }
  }

  const toggleSystemMessages = async (enabled) => {
    try {
      await axios.put('/api/user/settings', {
        systemMessagesEnabled: enabled
      })
      setSystemMessages(enabled)
    } catch (error) {
      console.error('Erro ao atualizar configurações:', error)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 flex items-center justify-center">
        <div className="text-white">Carregando...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800">
      {/* Header */}
      <header className="border-b border-gray-800 bg-black/50 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <div className="w-10 h-10 bg-gradient-to-r from-yellow-400 to-yellow-600 rounded-full flex items-center justify-center">
                <span className="text-black font-bold text-xl">A</span>
              </div>
              <span className="text-2xl font-bold text-white">Anônimou</span>
            </div>
            <div className="flex items-center space-x-4">
              <Link to="/inbox">
                <Button variant="ghost" className="text-white hover:text-yellow-400">
                  <MessageCircle className="w-4 h-4 mr-2" />
                  Mensagens
                </Button>
              </Link>
              <Button 
                variant="ghost" 
                className="text-white hover:text-yellow-400"
                onClick={logout}
              >
                <LogOut className="w-4 h-4 mr-2" />
                Sair
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Perfil */}
          <Card className="bg-gray-900/50 border-gray-700">
            <CardHeader>
              <div className="flex items-center space-x-4">
                <Avatar className="w-20 h-20">
                  <AvatarImage src={user?.profileImage} />
                  <AvatarFallback className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-black text-2xl">
                    {user?.displayName?.charAt(0) || 'A'}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <div className="flex items-center space-x-2">
                    <h1 className="text-2xl font-bold text-white">{user?.displayName}</h1>
                    {user?.planType === 'monthly24_99' && (
                      <Badge className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-black">
                        <Crown className="w-3 h-3 mr-1" />
                        Premium
                      </Badge>
                    )}
                  </div>
                  <p className="text-gray-400">anonimou.me/{user?.slug}</p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col sm:flex-row gap-4">
                <Button 
                  onClick={copyLink}
                  className="flex-1 bg-gradient-to-r from-yellow-400 to-yellow-600 text-black hover:from-yellow-500 hover:to-yellow-700"
                >
                  <Copy className="w-4 h-4 mr-2" />
                  Copiar Link
                </Button>
                <Button 
                  onClick={downloadStoryImage}
                  disabled={generatingStory}
                  variant="outline" 
                  className="flex-1 border-yellow-400 text-yellow-400 hover:bg-yellow-400 hover:text-black"
                >
                  <Download className="w-4 h-4 mr-2" />
                  {generatingStory ? 'Gerando...' : 'Baixar para Story'}
                </Button>
                <Button 
                  onClick={shareToInstagram}
                  disabled={generatingStory}
                  variant="outline" 
                  className="flex-1 border-pink-500 text-pink-500 hover:bg-pink-500 hover:text-white"
                >
                  <Instagram className="w-4 h-4 mr-2" />
                  {generatingStory ? 'Preparando...' : 'Compartilhar'}
                </Button>
              </div>
              <p className="text-gray-400 text-sm mt-3 text-center">
                💡 Dica: Baixe a imagem e cole no seu Instagram Stories para promover seu link!
              </p>
            </CardContent>
          </Card>

          {/* Estatísticas */}
          <div className="grid md:grid-cols-3 gap-6">
            <Card className="bg-gray-900/50 border-gray-700">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-gray-400">Mensagens Hoje</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-white">{stats.todayMessages}</div>
              </CardContent>
            </Card>

            <Card className="bg-gray-900/50 border-gray-700">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-gray-400">Total de Mensagens</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold text-white">{stats.messagesCount}</div>
              </CardContent>
            </Card>

            <Card className="bg-gray-900/50 border-gray-700">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm text-gray-400">Reveals Disponíveis</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="text-3xl font-bold text-white">{stats.revealsAvailable}</div>
                  {user?.planType === 'free' && (
                    <Badge variant="outline" className="border-yellow-400 text-yellow-400">
                      R$ 5,00 cada
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Configurações */}
          <Card className="bg-gray-900/50 border-gray-700">
            <CardHeader>
              <CardTitle className="text-white">Configurações</CardTitle>
              <CardDescription className="text-gray-400">
                Personalize sua experiência no Anônimou
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="text-white">Mensagens do Sistema</Label>
                  <p className="text-sm text-gray-400">
                    Receber mensagens sugeridas pelo sistema (claramente marcadas)
                  </p>
                </div>
                <Switch
                  checked={systemMessages}
                  onCheckedChange={toggleSystemMessages}
                />
              </div>

              {user?.planType === 'free' && (
                <div className="p-4 border border-yellow-400/20 rounded-lg bg-yellow-400/5">
                  <div className="flex items-center space-x-3">
                    <Crown className="w-8 h-8 text-yellow-400" />
                    <div className="flex-1">
                      <h3 className="text-white font-semibold">Upgrade para Premium</h3>
                      <p className="text-gray-400 text-sm">
                        Reveals ilimitados, sem anúncios e templates exclusivos por apenas R$ 24,99/mês
                      </p>
                    </div>
                    <Button className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-black hover:from-yellow-500 hover:to-yellow-700">
                      Upgrade
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Ações Rápidas */}
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="bg-gray-900/50 border-gray-700 hover:border-yellow-400 transition-colors cursor-pointer">
              <Link to="/inbox">
                <CardHeader>
                  <CardTitle className="text-white flex items-center">
                    <MessageCircle className="w-5 h-5 mr-2" />
                    Ver Mensagens
                  </CardTitle>
                  <CardDescription className="text-gray-400">
                    Veja e responda suas mensagens anônimas
                  </CardDescription>
                </CardHeader>
              </Link>
            </Card>

            <Card className="bg-gray-900/50 border-gray-700 hover:border-yellow-400 transition-colors cursor-pointer">
              <CardHeader>
                <CardTitle className="text-white flex items-center">
                  <Settings className="w-5 h-5 mr-2" />
                  Configurações
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Gerencie sua conta e preferências
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Dashboard

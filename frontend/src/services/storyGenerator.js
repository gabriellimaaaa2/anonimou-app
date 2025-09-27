// Serviço para gerar imagens para Instagram Stories
import RESPONDER_IMG from '../assets/RESPONDER.jpg'
import LINK_IMG from '../assets/LINK.jpg'

export class StoryGenerator {
  constructor() {
    this.canvas = null
    this.ctx = null
  }

  // Inicializar canvas
  initCanvas() {
    if (!this.canvas) {
      this.canvas = document.createElement('canvas')
      this.canvas.width = 1080
      this.canvas.height = 1920
      this.ctx = this.canvas.getContext('2d')
    }
    return this.canvas
  }

  // Carregar imagem
  async loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = reject
      img.src = src
    })
  }

  // Quebrar texto em linhas
  wrapText(text, maxWidth, fontSize = 40) {
    this.ctx.font = `${fontSize}px Arial, sans-serif`
    const words = text.split(' ')
    const lines = []
    let currentLine = words[0]

    for (let i = 1; i < words.length; i++) {
      const word = words[i]
      const width = this.ctx.measureText(currentLine + ' ' + word).width
      if (width < maxWidth) {
        currentLine += ' ' + word
      } else {
        lines.push(currentLine)
        currentLine = word
      }
    }
    lines.push(currentLine)
    return lines
  }

  // Gerar imagem para compartilhar link
  async generateLinkStory(userSlug, displayName) {
    this.initCanvas()
    
    try {
      // Carregar imagem de fundo
      const bgImage = await this.loadImage(LINK_IMG)
      
      // Desenhar fundo
      this.ctx.drawImage(bgImage, 0, 0, 1080, 1920)
      
      // Configurar texto
      this.ctx.textAlign = 'center'
      this.ctx.fillStyle = '#FFFFFF'
      
      // Adicionar nome do usuário (se necessário personalizar)
      if (displayName) {
        this.ctx.font = 'bold 48px Arial, sans-serif'
        this.ctx.fillText(displayName, 540, 400)
      }
      
      // Adicionar link
      this.ctx.font = '36px Arial, sans-serif'
      this.ctx.fillStyle = '#FFD700'
      this.ctx.fillText(`anonimou.me/${userSlug}`, 540, 1100)
      
      // Converter para blob
      return new Promise(resolve => {
        this.canvas.toBlob(resolve, 'image/png', 0.9)
      })
      
    } catch (error) {
      console.error('Erro ao gerar imagem de link:', error)
      throw error
    }
  }

  // Gerar imagem para resposta
  async generateResponseStory(messageText, responseText, userDisplayName) {
    this.initCanvas()
    
    try {
      // Carregar imagem de fundo
      const bgImage = await this.loadImage(RESPONDER_IMG)
      
      // Desenhar fundo
      this.ctx.drawImage(bgImage, 0, 0, 1080, 1920)
      
      // Configurar texto
      this.ctx.textAlign = 'center'
      
      // Área para mensagem original (mais acima)
      const messageArea = {
        x: 540,
        y: 600,
        width: 900,
        maxLines: 4
      }
      
      // Área para resposta (mais abaixo)
      const responseArea = {
        x: 540,
        y: 1100,
        width: 900,
        maxLines: 4
      }
      
      // Desenhar mensagem original
      this.ctx.fillStyle = '#CCCCCC'
      this.ctx.font = '32px Arial, sans-serif'
      
      const messageLines = this.wrapText(messageText, messageArea.width, 32)
      const displayMessageLines = messageLines.slice(0, messageArea.maxLines)
      
      displayMessageLines.forEach((line, index) => {
        const y = messageArea.y + (index * 45)
        this.ctx.fillText(line, messageArea.x, y)
      })
      
      // Adicionar "..." se texto foi cortado
      if (messageLines.length > messageArea.maxLines) {
        this.ctx.fillText('...', messageArea.x, messageArea.y + (messageArea.maxLines * 45))
      }
      
      // Desenhar resposta
      this.ctx.fillStyle = '#FFD700'
      this.ctx.font = 'bold 36px Arial, sans-serif'
      
      const responseLines = this.wrapText(responseText, responseArea.width, 36)
      const displayResponseLines = responseLines.slice(0, responseArea.maxLines)
      
      displayResponseLines.forEach((line, index) => {
        const y = responseArea.y + (index * 50)
        this.ctx.fillText(line, responseArea.x, y)
      })
      
      // Adicionar nome do usuário
      if (userDisplayName) {
        this.ctx.fillStyle = '#FFFFFF'
        this.ctx.font = 'bold 28px Arial, sans-serif'
        this.ctx.fillText(`- ${userDisplayName}`, 540, responseArea.y + (displayResponseLines.length * 50) + 60)
      }
      
      // Converter para blob
      return new Promise(resolve => {
        this.canvas.toBlob(resolve, 'image/png', 0.9)
      })
      
    } catch (error) {
      console.error('Erro ao gerar imagem de resposta:', error)
      throw error
    }
  }

  // Baixar imagem
  downloadImage(blob, filename) {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // Compartilhar no Instagram (tentar abrir app)
  shareToInstagram() {
    const userAgent = navigator.userAgent || navigator.vendor || window.opera

    // Detectar dispositivo móvel
    if (/android/i.test(userAgent)) {
      // Android
      window.open('intent://story-camera#Intent;package=com.instagram.android;scheme=instagram;end', '_blank')
    } else if (/iPad|iPhone|iPod/.test(userAgent) && !window.MSStream) {
      // iOS
      window.open('instagram://story-camera', '_blank')
    } else {
      // Desktop - abrir Instagram web
      window.open('https://www.instagram.com/', '_blank')
    }
  }
}

// Instância singleton
export const storyGenerator = new StoryGenerator()

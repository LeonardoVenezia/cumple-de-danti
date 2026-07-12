import { useState, useEffect, useRef } from 'react'
import { playScannerSound, playSuccessDing } from './sounds'
import './App.css'

type Guest = {
  id: number
  nombre: string
  genero: 'm' | 'f'
}
function buildText(guest: Guest): string {
  const bienvenido = guest.genero === 'm' ? 'Bienvenido profesor' : 'Bienvenida profesora'
  const lo = guest.genero === 'm' ? 'lo' : 'la'
  // const doctor = guest.genero === 'm' ? 'Doctor' : 'Doctora'
  return `${bienvenido} ${guest.nombre}, El doctor Dante y los pequeños científicos ${lo} están esperando.`
}

function App() {
  const [guests, setGuests] = useState<Guest[]>([])
  const [selectedId, setSelectedId] = useState<number | ''>('')
  const [isScanning, setIsScanning] = useState(false)
  const [audioUrl, setAudioUrl] = useState<string | null>(null)
  const cameraRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const stopSoundRef = useRef<() => void>(() => {})

  useEffect(() => {
    fetch('/guests.json').then(r => r.json()).then(setGuests)
  }, [])

  const selectedGuest = guests.find(g => g.id === selectedId) ?? null

  const startCamera = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false })
    streamRef.current = stream
    if (cameraRef.current) {
      cameraRef.current.srcObject = stream
    }
  }

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach(t => t.stop())
    streamRef.current = null
  }

  const handleScan = async () => {
    if (!selectedGuest) return
    setIsScanning(true)
    await startCamera()
    const stopSound = playScannerSound()
    stopSoundRef.current = stopSound

    try {
      const [response] = await Promise.all([
        fetch('https://api.minimax.io/v1/t2a_v2', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer sk-api-B1CKSjmJygZAoFKMxnGe7Qr9_-Fw_DPbzKpdFXjS6wnMXlF4-eR0ybYMsfSUaKCDqlcNz6RPLRjkn_oHXiIGSeclRDyhSKdWjY-pKjF_ieYc9YQNtAbPkSM'
          },
          body: JSON.stringify({
            model: 'speech-02-turbo',
            text: buildText(selectedGuest),
            voice_setting: { voice_id: 'moss_audio_43d0ce11-7d53-11f1-83ef-8afcbb8b5b5c', speed: 1.0, vol: 1.0, pitch: 1.0 },
            emotion: 'happy'
          })
        })
      ])

      const data = await response.json()
      if (!data.data?.audio) return

      const hex = data.data.audio
      const bytes = new Uint8Array(hex.match(/.{1,2}/g).map((b: string) => parseInt(b, 16)))
      const blob = new Blob([bytes], { type: 'audio/mp3' })
      const url = URL.createObjectURL(blob)

      // Stop scanner sound, play success ding
      stopSoundRef.current()
      await playSuccessDing()

      // Transition: hide scanner, show welcome, play audio
      setIsScanning(false)
      setAudioUrl(url)

      const audio = new Audio(url)
      audio.play().catch(console.error)
      audio.onended = () => {
        URL.revokeObjectURL(url)
        setAudioUrl(null)
        setSelectedId('')
        stopCamera()
        setIsScanning(false)
      }
    } catch (error) {
      console.error('Error generating audio:', error)
      stopCamera()
      stopSoundRef.current()
      setIsScanning(false)
    }
  }

  return (
    <div className="birthday-app">
      {!isScanning && !audioUrl && (
        <div className="scanner-container">
          <h1>Bienvenido al Cumpleaños</h1>
          <p>Seleccioná el invitado</p>
          <div className="input-section">
            <select
              value={selectedId}
              onChange={e => setSelectedId(e.target.value === '' ? '' : Number(e.target.value))}
              className="guest-input"
            >
              <option value="">-- Invitado --</option>
              {guests.map(g => (
                <option key={g.id} value={g.id}>{g.nombre}</option>
              ))}
            </select>

            <button
              onClick={handleScan}
              disabled={!selectedGuest}
              className="scan-button"
            >
              Escanear
            </button>
          </div>
        </div>
      )}

      {isScanning && (
        <div className="video-fullscreen">
          <video ref={cameraRef} className="camera-feed" autoPlay muted playsInline />
          <video className="scanner-overlay" autoPlay muted loop playsInline>
            <source src="/scanner-video.mp4" type="video/mp4" />
          </video>
        </div>
      )}

      {audioUrl && !isScanning && (
        <div className="welcome-screen">
          <svg className="checkmark-svg" viewBox="0 0 100 100">
            <circle className="checkmark-circle" cx="50" cy="50" r="44" />
            <path className="checkmark-path" d="M28 53l14 14 30-30" />
          </svg>
          <p className="welcome-text">Acceso Autorizado</p>
        </div>
      )}
    </div>
  )
}

export default App

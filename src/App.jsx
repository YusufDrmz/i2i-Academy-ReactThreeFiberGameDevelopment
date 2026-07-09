import { Canvas, useFrame } from '@react-three/fiber'
import { useRef, useState, useEffect } from 'react'

const LANES = [-2, 0, 2]

function Player({ laneIndex, playerRef }) {
  const targetX = LANES[laneIndex]

  useFrame(() => {
    if (!playerRef.current) return
    playerRef.current.position.x += (targetX - playerRef.current.position.x) * 0.15
  })

  return (
    <mesh ref={playerRef} position={[0, 0, 3]} castShadow>
      <boxGeometry args={[0.8, 0.8, 0.8]} />
      <meshStandardMaterial color="#00d4ff" />
    </mesh>
  )
}

function Obstacle({ laneIndex, startZ, obstacleRef }) {
  const meshRef = useRef()

  // İki ref'i de set et
  const setRefs = (el) => {
    meshRef.current = el
    if (obstacleRef) obstacleRef(el)
  }

  useFrame(() => {
    if (!meshRef.current) return
    meshRef.current.position.z += 0.1
  })

  return (
    <mesh ref={setRefs} position={[LANES[laneIndex], 0, startZ]} castShadow>
      <boxGeometry args={[0.8, 0.8, 0.8]} />
      <meshStandardMaterial color="#ff4444" />
    </mesh>
  )
}

// Collision detection - iki mesh arasındaki mesafeyi kontrol eder
function CollisionChecker({ playerRef, obstacleRefs, onCollision }) {
  useFrame(() => {
    if (!playerRef.current) return

    const playerPos = playerRef.current.position

    obstacleRefs.current.forEach((ref) => {
      if (!ref) return
      const obsPos = ref.position

      const dx = Math.abs(playerPos.x - obsPos.x)
      const dz = Math.abs(playerPos.z - obsPos.z)

      // Her iki eksen de 0.8'den yakınsa çarpışma var
      if (dx < 0.8 && dz < 0.8) {
        onCollision()
      }
    })
  })

  return null
}

function Scene({ laneIndex, obstacles, playerRef, obstacleRefs, onCollision }) {
  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 10, 5]} intensity={1} castShadow />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]} receiveShadow>
        <planeGeometry args={[10, 50]} />
        <meshStandardMaterial color="#1a1a2e" />
      </mesh>

      <Player laneIndex={laneIndex} playerRef={playerRef} />

      {obstacles.map((obs, index) => (
        <Obstacle
          key={obs.id}
          laneIndex={obs.lane}
          startZ={obs.z}
          obstacleRef={(el) => (obstacleRefs.current[index] = el)}
        />
      ))}

      <CollisionChecker
        playerRef={playerRef}
        obstacleRefs={obstacleRefs}
        onCollision={onCollision}
      />
    </>
  )
}

function App() {
  const [laneIndex, setLaneIndex] = useState(1)
  const [obstacles, setObstacles] = useState([])
  const [score, setScore] = useState(0)
  const [gameOver, setGameOver] = useState(false)

  const playerRef = useRef()
  const obstacleRefs = useRef([])

  // Klavye kontrolü
  useEffect(() => {
    if (gameOver) return
    const handleKey = (e) => {
      if (e.key === 'ArrowLeft') setLaneIndex(prev => Math.max(0, prev - 1))
      if (e.key === 'ArrowRight') setLaneIndex(prev => Math.min(2, prev + 1))
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [gameOver])

  // Engel spawn
  useEffect(() => {
    if (gameOver) return
    const interval = setInterval(() => {
      setObstacles(prev => [...prev, {
        id: Date.now(),
        lane: Math.floor(Math.random() * 3),
        z: -20
      }])
    }, 1500)
    return () => clearInterval(interval)
  }, [gameOver])

  // Skor artışı
  useEffect(() => {
    if (gameOver) return
    const interval = setInterval(() => {
      setScore(prev => prev + 1)
    }, 1000)
    return () => clearInterval(interval)
  }, [gameOver])

  // Geçen engelleri temizle
  useEffect(() => {
    const cleanup = setInterval(() => {
      setObstacles(prev => prev.filter(obs => obs.z < 10))
    }, 3000)
    return () => clearInterval(cleanup)
  }, [])

  const handleCollision = () => {
    setGameOver(true)
  }

  const handleRestart = () => {
    setGameOver(false)
    setScore(0)
    setLaneIndex(1)
    setObstacles([])
  }

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>

      {/* Skor UI */}
      <div style={{
        position: 'absolute', top: 20, left: '50%',
        transform: 'translateX(-50%)',
        color: 'white', fontSize: '28px',
        fontFamily: 'monospace', zIndex: 10,
        textShadow: '0 0 10px #00d4ff'
      }}>
        SCORE: {score}
      </div>

      {/* Game Over ekranı */}
      {gameOver && (
        <div style={{
          position: 'absolute', top: 0, left: 0,
          width: '100%', height: '100%',
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          background: 'rgba(0,0,0,0.7)', zIndex: 20
        }}>
          <div style={{ color: '#ff4444', fontSize: '52px', fontFamily: 'monospace' }}>
            GAME OVER
          </div>
          <div style={{ color: 'white', fontSize: '28px', fontFamily: 'monospace', margin: '16px 0' }}>
            Score: {score}
          </div>
          <button onClick={handleRestart} style={{
            marginTop: '20px', padding: '12px 32px',
            fontSize: '20px', cursor: 'pointer',
            background: '#00d4ff', border: 'none',
            borderRadius: '8px', fontFamily: 'monospace'
          }}>
            RESTART
          </button>
        </div>
      )}

      <Canvas shadows camera={{ position: [0, 4, 8], fov: 60 }}>
        <Scene
          laneIndex={laneIndex}
          obstacles={obstacles}
          playerRef={playerRef}
          obstacleRefs={obstacleRefs}
          onCollision={handleCollision}
        />
      </Canvas>
    </div>
  )
}

export default App
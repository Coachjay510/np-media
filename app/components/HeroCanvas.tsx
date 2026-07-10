'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'

export default function HeroCanvas() {
  const mountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    // ── Scene setup ──────────────────────────────────────────────────────────
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x020c1b)
    scene.fog = new THREE.FogExp2(0x020c1b, 0.035)

    const camera = new THREE.PerspectiveCamera(60, mount.clientWidth / mount.clientHeight, 0.1, 1000)
    camera.position.set(0, 2, 18)

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setSize(mount.clientWidth, mount.clientHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.2
    mount.appendChild(renderer.domElement)

    // ── Lights ───────────────────────────────────────────────────────────────
    const ambientLight = new THREE.AmbientLight(0x0a2540, 2)
    scene.add(ambientLight)

    const bluePoint = new THREE.PointLight(0x00c2ff, 80, 30)
    bluePoint.position.set(0, 4, 0)
    scene.add(bluePoint)

    const rimLight = new THREE.PointLight(0x00c2ff, 20, 40)
    rimLight.position.set(-10, 8, -10)
    scene.add(rimLight)

    const warmAccent = new THREE.PointLight(0xffffff, 10, 20)
    warmAccent.position.set(8, -2, 6)
    scene.add(warmAccent)

    // ── Central icosahedron (lens/ball shape) ────────────────────────────────
    const coreGeo = new THREE.IcosahedronGeometry(3.2, 1)
    const coreMat = new THREE.MeshPhongMaterial({
      color: 0x0a2540,
      emissive: 0x003366,
      specular: 0x00c2ff,
      shininess: 120,
      transparent: true,
      opacity: 0.85,
    })
    const core = new THREE.Mesh(coreGeo, coreMat)
    scene.add(core)

    // Wireframe over the core
    const wireGeo = new THREE.IcosahedronGeometry(3.25, 1)
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x00c2ff,
      wireframe: true,
      transparent: true,
      opacity: 0.25,
    })
    const wire = new THREE.Mesh(wireGeo, wireMat)
    scene.add(wire)

    // Outer glow shell
    const glowGeo = new THREE.IcosahedronGeometry(3.6, 1)
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x00c2ff,
      transparent: true,
      opacity: 0.04,
      side: THREE.BackSide,
    })
    const glow = new THREE.Mesh(glowGeo, glowMat)
    scene.add(glow)

    // ── Orbital rings ────────────────────────────────────────────────────────
    function makeRing(radius: number, tube: number, color: number, opacity: number, tilt: THREE.Euler) {
      const geo = new THREE.TorusGeometry(radius, tube, 6, 80)
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity })
      const mesh = new THREE.Mesh(geo, mat)
      mesh.rotation.copy(tilt)
      scene.add(mesh)
      return mesh
    }

    const ring1 = makeRing(5.0, 0.015, 0x00c2ff, 0.5, new THREE.Euler(Math.PI / 2.5, 0.3, 0.2))
    const ring2 = makeRing(6.2, 0.01,  0x0080ff, 0.3, new THREE.Euler(0.4, Math.PI / 3, 0.6))
    const ring3 = makeRing(7.8, 0.008, 0x00c2ff, 0.15, new THREE.Euler(1.1, 0.9, 0.1))

    // ── Floating particles ───────────────────────────────────────────────────
    const particleCount = 3000
    const positions = new Float32Array(particleCount * 3)
    const sizes = new Float32Array(particleCount)

    for (let i = 0; i < particleCount; i++) {
      const r = 8 + Math.random() * 30
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      positions[i * 3]     = r * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.5
      positions[i * 3 + 2] = r * Math.cos(phi)
      sizes[i] = Math.random() * 2.5 + 0.5
    }

    const particleGeo = new THREE.BufferGeometry()
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    particleGeo.setAttribute('size', new THREE.BufferAttribute(sizes, 1))

    const particleMat = new THREE.PointsMaterial({
      color: 0x00c2ff,
      size: 0.08,
      transparent: true,
      opacity: 0.55,
      sizeAttenuation: true,
    })

    const particles = new THREE.Points(particleGeo, particleMat)
    scene.add(particles)

    // Brighter inner particles (close cluster)
    const innerCount = 500
    const innerPos = new Float32Array(innerCount * 3)
    for (let i = 0; i < innerCount; i++) {
      const r = 4 + Math.random() * 4
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      innerPos[i * 3]     = r * Math.sin(phi) * Math.cos(theta)
      innerPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.6
      innerPos[i * 3 + 2] = r * Math.cos(phi)
    }
    const innerGeo = new THREE.BufferGeometry()
    innerGeo.setAttribute('position', new THREE.BufferAttribute(innerPos, 3))
    const innerMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.06, transparent: true, opacity: 0.7, sizeAttenuation: true })
    const innerParticles = new THREE.Points(innerGeo, innerMat)
    scene.add(innerParticles)

    // ── Grid floor ───────────────────────────────────────────────────────────
    const gridHelper = new THREE.GridHelper(60, 30, 0x00c2ff, 0x0a2540)
    gridHelper.position.y = -8
    const gridMat = gridHelper.material as THREE.Material
    gridMat.transparent = true
    gridMat.opacity = 0.18
    scene.add(gridHelper)

    // ── Mouse parallax ───────────────────────────────────────────────────────
    const mouse = { x: 0, y: 0 }
    const onMouseMove = (e: MouseEvent) => {
      mouse.x = (e.clientX / window.innerWidth - 0.5) * 2
      mouse.y = (e.clientY / window.innerHeight - 0.5) * 2
    }
    window.addEventListener('mousemove', onMouseMove)

    // ── Resize ───────────────────────────────────────────────────────────────
    const onResize = () => {
      if (!mount) return
      camera.aspect = mount.clientWidth / mount.clientHeight
      camera.updateProjectionMatrix()
      renderer.setSize(mount.clientWidth, mount.clientHeight)
    }
    window.addEventListener('resize', onResize)

    // ── Animation loop ───────────────────────────────────────────────────────
    let frame = 0
    const animate = () => {
      const id = requestAnimationFrame(animate)
      frame++
      const t = frame * 0.004

      // Rotate core & wireframe
      core.rotation.y = t * 0.4
      core.rotation.x = Math.sin(t * 0.3) * 0.15
      wire.rotation.y = t * 0.4
      wire.rotation.x = Math.sin(t * 0.3) * 0.15

      // Pulse the glow shell
      const pulse = 1 + Math.sin(t * 1.5) * 0.04
      glow.scale.setScalar(pulse)
      ;(glowMat as THREE.MeshBasicMaterial).opacity = 0.03 + Math.sin(t * 1.5) * 0.015

      // Pulse blue point light
      bluePoint.intensity = 80 + Math.sin(t * 2) * 20

      // Spin rings
      ring1.rotation.z = t * 0.25
      ring2.rotation.x = t * 0.18
      ring3.rotation.y = t * 0.12

      // Drift particles
      particles.rotation.y = t * 0.03
      particles.rotation.x = Math.sin(t * 0.05) * 0.04
      innerParticles.rotation.y = -t * 0.06

      // Camera parallax
      camera.position.x += (mouse.x * 2.5 - camera.position.x) * 0.04
      camera.position.y += (-mouse.y * 1.5 + 2 - camera.position.y) * 0.04
      camera.lookAt(0, 0, 0)

      renderer.render(scene, camera)
      return id
    }
    const animId = animate()

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('resize', onResize)
      mount.removeChild(renderer.domElement)
      renderer.dispose()
    }
  }, [])

  return <div ref={mountRef} className="absolute inset-0 w-full h-full" />
}

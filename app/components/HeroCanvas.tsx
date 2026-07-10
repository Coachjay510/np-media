'use client'

import { useEffect, useRef } from 'react'
import * as THREE from 'three'

export default function HeroCanvas() {
  const mountRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const mount = mountRef.current
    if (!mount) return

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0x000000)
    scene.fog = new THREE.FogExp2(0x000000, 0.028)

    const camera = new THREE.PerspectiveCamera(60, mount.clientWidth / mount.clientHeight, 0.1, 1000)
    camera.position.set(0, 2, 18)

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setSize(mount.clientWidth, mount.clientHeight)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.1
    mount.appendChild(renderer.domElement)

    // ── Lights ───────────────────────────────────────────────────────────────
    scene.add(new THREE.AmbientLight(0x0a1a05, 2))

    const mainLight = new THREE.PointLight(0x6ab04c, 80, 30)
    mainLight.position.set(0, 4, 0)
    scene.add(mainLight)

    const rimLight = new THREE.PointLight(0x3d7a28, 20, 40)
    rimLight.position.set(-10, 8, -10)
    scene.add(rimLight)

    scene.add(Object.assign(new THREE.PointLight(0xffffff, 8, 20), { position: new THREE.Vector3(8, -2, 6) }))

    // ── Central icosahedron ──────────────────────────────────────────────────
    const core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(3.2, 1),
      new THREE.MeshPhongMaterial({
        color: 0x0a1a05,
        emissive: 0x1a3a10,
        specular: 0x6ab04c,
        shininess: 140,
        transparent: true,
        opacity: 0.88,
      })
    )
    scene.add(core)

    const wire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(3.25, 1),
      new THREE.MeshBasicMaterial({ color: 0x6ab04c, wireframe: true, transparent: true, opacity: 0.22 })
    )
    scene.add(wire)

    const glowMat = new THREE.MeshBasicMaterial({ color: 0x6ab04c, transparent: true, opacity: 0.04, side: THREE.BackSide })
    const glow = new THREE.Mesh(new THREE.IcosahedronGeometry(3.6, 1), glowMat)
    scene.add(glow)

    // ── Orbital rings ────────────────────────────────────────────────────────
    function makeRing(radius: number, tube: number, color: number, opacity: number, tilt: THREE.Euler) {
      const mesh = new THREE.Mesh(
        new THREE.TorusGeometry(radius, tube, 6, 80),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity })
      )
      mesh.rotation.copy(tilt)
      scene.add(mesh)
      return mesh
    }

    const ring1 = makeRing(5.0, 0.015, 0x6ab04c, 0.5,  new THREE.Euler(Math.PI / 2.5, 0.3, 0.2))
    const ring2 = makeRing(6.2, 0.01,  0x3d7a28, 0.3,  new THREE.Euler(0.4, Math.PI / 3, 0.6))
    const ring3 = makeRing(7.8, 0.008, 0x6ab04c, 0.14, new THREE.Euler(1.1, 0.9, 0.1))

    // ── Particles ────────────────────────────────────────────────────────────
    const outerCount = 3000
    const outerPos = new Float32Array(outerCount * 3)
    for (let i = 0; i < outerCount; i++) {
      const r = 8 + Math.random() * 30
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      outerPos[i * 3]     = r * Math.sin(phi) * Math.cos(theta)
      outerPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.5
      outerPos[i * 3 + 2] = r * Math.cos(phi)
    }
    const particleGeo = new THREE.BufferGeometry()
    particleGeo.setAttribute('position', new THREE.BufferAttribute(outerPos, 3))
    const particles = new THREE.Points(
      particleGeo,
      new THREE.PointsMaterial({ color: 0x6ab04c, size: 0.08, transparent: true, opacity: 0.5, sizeAttenuation: true })
    )
    scene.add(particles)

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
    const innerParticles = new THREE.Points(
      innerGeo,
      new THREE.PointsMaterial({ color: 0xffffff, size: 0.06, transparent: true, opacity: 0.65, sizeAttenuation: true })
    )
    scene.add(innerParticles)

    // ── Grid floor ───────────────────────────────────────────────────────────
    const grid = new THREE.GridHelper(60, 30, 0x6ab04c, 0x0a1a05)
    grid.position.y = -8
    ;(grid.material as THREE.Material).transparent = true
    ;(grid.material as THREE.Material).opacity = 0.15
    scene.add(grid)

    // ── Mouse parallax ───────────────────────────────────────────────────────
    const mouse = { x: 0, y: 0 }
    const onMouseMove = (e: MouseEvent) => {
      mouse.x = (e.clientX / window.innerWidth - 0.5) * 2
      mouse.y = (e.clientY / window.innerHeight - 0.5) * 2
    }
    window.addEventListener('mousemove', onMouseMove)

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

      core.rotation.y = t * 0.4
      core.rotation.x = Math.sin(t * 0.3) * 0.15
      wire.rotation.y = t * 0.4
      wire.rotation.x = Math.sin(t * 0.3) * 0.15

      const pulse = 1 + Math.sin(t * 1.5) * 0.04
      glow.scale.setScalar(pulse)
      glowMat.opacity = 0.03 + Math.sin(t * 1.5) * 0.015

      mainLight.intensity = 80 + Math.sin(t * 2) * 20

      ring1.rotation.z = t * 0.25
      ring2.rotation.x = t * 0.18
      ring3.rotation.y = t * 0.12

      particles.rotation.y = t * 0.03
      particles.rotation.x = Math.sin(t * 0.05) * 0.04
      innerParticles.rotation.y = -t * 0.06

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

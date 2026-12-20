import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Expand,
  Volume2,
  VolumeX,
  Pause,
  Play,
  RotateCcw,
  HelpCircle,
  X,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Map,
} from 'lucide-react'
import type { CognitiveDomain } from '../audience-policy'
import {
  observeQuestInterruption,
  questInterrupted,
} from '../quest-interruption'
import { useSystemReducedMotion } from '../use-system-reduced-motion'

import type { ExpeditionGameProps } from '../expedition-games/types'
import { ADVENTURE_SCENES } from './scenes'
import {
  EMPTY_INPUT,
  finishSector,
  enterSector,
  restartSector,
  gameSnapshot,
  restoreGame,
  stepGame,
} from './engine'
import {
  createParticles,
  renderGame,
  viewportFor,
  type Particle,
  type Viewport,
} from './renderer'
import { GameAudio } from './audio'
import {
  distance,
  nearest,
  type GameInput,
  type GameState,
  type Vec2,
} from './types'
import './game-runtime.css'

function readHud(
  state: GameState,
  scene: (typeof ADVENTURE_SCENES)[CognitiveDomain],
) {
  const nearby = nearest(state)
  return {
    phase: state.phase,
    level: state.level,
    health: state.health,
    maxHealth: state.maxHealth,
    score: state.score,
    objective: state.objective,
    message: state.message,
    stats: scene.stats(state),
    actions: scene.actions?.(state) ?? [],
    readout: scene.readout?.(state),
    nearby: nearby?.label ?? '',
    x: state.player.x,
    y: state.player.y,
    elapsed: Math.floor(state.elapsed),
    revision: state.revision,
  }
}

export function CanvasAdventureGame(
  props: ExpeditionGameProps & { domain: CognitiveDomain; reducedMotion?: boolean },
) {
  const scene = ADVENTURE_SCENES[props.domain],
    levels = props.audience === 'junior' ? 2 : 3
  const [world] = useState(() => ({
    current:
      restoreGame(scene, props.saved?.data, props.audience, props.seed) ??
      enterSector(scene, props.seed, props.audience, 0),
  }))
  const [started, setStarted] = useState(
    () =>
      props.saved?.data.runtime === 'canvas-v1' &&
      Boolean(restoreGame(scene, props.saved.data, props.audience, props.seed)),
  )
  const startedRef = useRef(started)
  const [hud, setHud] = useState(() => readHud(world.current, scene))
  const [help, setHelp] = useState(false),
    [sound, setSound] = useState(false),
    [full, setFull] = useState(false),
    [showMap, setShowMap] = useState(true)
  const canvas = useRef<HTMLCanvasElement>(null),
    shell = useRef<HTMLDivElement>(null)
  const held = useRef(new Set<string>()),
    pad = useRef({ x: 0, y: 0 }),
    edges = useRef<GameInput>({ ...EMPTY_INPUT })
  const moveTarget = useRef<Vec2 | null>(null),
    view = useRef<Viewport | undefined>(undefined),
    audio = useRef<GameAudio | null>(null)
  const onSave = useRef(props.onSave)
  const saveTime = useRef(0),
    savedRevision = useRef(-1)
  const systemReduced = useSystemReducedMotion(),
    reduced =
      props.reducedMotion || systemReduced
  useEffect(() => {
    onSave.current = props.onSave
  }, [props.onSave])
  const clearInput = useCallback(() => {
    held.current.clear()
    pad.current = { x: 0, y: 0 }
    edges.current = { ...EMPTY_INPUT }
    moveTarget.current = null
    world.current.player.vx = 0
    world.current.player.vy = 0
  }, [world])
  const save = useCallback(() => {
    if (!startedRef.current) return
    const snapshot = gameSnapshot(world.current)
    onSave.current({
      version: 2,
      gameId: props.domain,
      complete: snapshot.complete,
      data: { ...snapshot },
    })
    savedRevision.current = world.current.revision
  }, [world, props.domain])
  const sync = useCallback(
    () => setHud(readHud(world.current, scene)),
    [world, scene],
  )
  const pause = useCallback(() => {
    clearInput()
    if (world.current.phase === 'playing') world.current.phase = 'paused'
    sync()
    save()
  }, [world, clearInput, sync, save])

  useEffect(() => {
    const gameAudio = new GameAudio()
    audio.current = gameAudio
    return () => {
      gameAudio.close()
      audio.current = null
    }
  }, [])
  useEffect(() => {
    const interrupt = () => {
      if (questInterrupted()) pause()
    }
    const stop = () => pause()
    window.addEventListener('blur', stop)
    window.addEventListener('pagehide', save)
    const unobserve = observeQuestInterruption(interrupt)
    return () => {
      window.removeEventListener('blur', stop)
      window.removeEventListener('pagehide', save)
      unobserve()
      save()
    }
  }, [pause, save])
  useEffect(() => {
    const release = (event: KeyboardEvent) => held.current.delete(event.code)
    window.addEventListener('keyup', release)
    return () => window.removeEventListener('keyup', release)
  }, [])
  useEffect(() => {
    const element = canvas.current
    if (!element) return
    const down = (event: KeyboardEvent) => {
      if (event.code === 'Escape') {
        event.preventDefault()
        pause()
        return
      }
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        questInterrupted() ||
        !startedRef.current ||
        world.current.phase !== 'playing'
      )
        return
      if (
        [
          'KeyW',
          'KeyA',
          'KeyS',
          'KeyD',
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
          'Space',
          'KeyE',
          'KeyQ',
        ].includes(event.code)
      )
        event.preventDefault()
      if (!event.repeat) {
        if (event.code === 'Space' || event.code === 'KeyE')
          edges.current.interact = true
        if (event.code === 'KeyQ') edges.current.secondary = true
      }
      held.current.add(event.code)
      if (
        [
          'KeyW',
          'KeyA',
          'KeyS',
          'KeyD',
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
        ].includes(event.code)
      )
        moveTarget.current = null
    }
    element.addEventListener('keydown', down)
    return () => element.removeEventListener('keydown', down)
  }, [pause, world])

  useEffect(() => {
    const element = canvas.current,
      context = element?.getContext('2d')
    if (!element || !context) return
    let request = 0,
      last = 0,
      accumulator = 0,
      lastHud = 0,
      shake = 0
    const particles: Particle[] = []
    const atlas = new Image()
    atlas.src = `${import.meta.env.BASE_URL}adventure-assets/world-ground-v1.png`
    let size = { width: 960, height: 600 }
    const resize = () => {
      const bounds = element.getBoundingClientRect(),
        ratio = Math.min(window.devicePixelRatio || 1, 2)
      size = {
        width: Math.max(200, bounds.width),
        height: Math.max(180, bounds.height),
      }
      element.width = Math.round(size.width * ratio)
      element.height = Math.round(size.height * ratio)
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      view.current = undefined
    }
    const observer = new ResizeObserver(resize)
    observer.observe(element)
    resize()
    const frame = (now: number) => {
      const delta = last ? Math.min((now - last) / 1000, 0.09) : 0
      last = now
      const state = world.current
      if (
        startedRef.current &&
        state.phase === 'playing' &&
        !questInterrupted()
      ) {
        accumulator += delta
        let first = true
        while (accumulator >= 1 / 60) {
          const keys = held.current
          let x =
            Number(keys.has('KeyD') || keys.has('ArrowRight')) -
            Number(keys.has('KeyA') || keys.has('ArrowLeft')) +
            pad.current.x
          let y =
            Number(keys.has('KeyS') || keys.has('ArrowDown')) -
            Number(keys.has('KeyW') || keys.has('ArrowUp')) +
            pad.current.y
          if (moveTarget.current && !x && !y) {
            const d = distance(state.player, moveTarget.current)
            if (d < 13) moveTarget.current = null
            else {
              x = (moveTarget.current.x - state.player.x) / d
              y = (moveTarget.current.y - state.player.y) / d
            }
          }
          const input: GameInput = {
            x,
            y,
            interact: first && edges.current.interact,
            secondary: first && edges.current.secondary,
            command: first ? edges.current.command : undefined,
            pointer: first ? edges.current.pointer : undefined,
          }
          const effects = stepGame(
            scene,
            state,
            input,
            1 / 60,
            props.audience,
            props.seed,
          )
          for (const fx of effects) {
            particles.push(...createParticles(fx, reduced))
            audio.current?.play(fx.type)
            if (fx.type === 'hit' && !reduced) shake = 4
          }
          if (first) {
            edges.current = { ...EMPTY_INPUT }
            first = false
          }
          accumulator -= 1 / 60
          if (state.phase !== 'playing') {
            clearInput()
            break
          }
        }
        if (
          now - saveTime.current > 1200 ||
          state.revision !== savedRevision.current
        ) {
          save()
          saveTime.current = now
        }
      } else accumulator = 0
      for (let index = particles.length - 1; index >= 0; index--) {
        const p = particles[index]
        if (state.phase === 'playing') {
          p.life -= delta
          p.x += p.vx * delta
          p.y += p.vy * delta
          p.vx *= 0.96
          p.vy *= 0.96
        }
        if (p.life <= 0) particles.splice(index, 1)
      }
      view.current = viewportFor(
        state,
        scene,
        size.width,
        size.height,
        reduced ? undefined : view.current,
      )
      renderGame(
        context,
        state,
        scene,
        view.current,
        atlas,
        particles,
        reduced,
        shake,
        showMap,
      )
      shake *= 0.86
      if (now - lastHud > 100) {
        sync()
        lastHud = now
      }
      request = requestAnimationFrame(frame)
    }
    request = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(request)
      observer.disconnect()
      atlas.src = ''
      clearInput()
    }
  }, [
    world,
    scene,
    props.audience,
    props.seed,
    reduced,
    clearInput,
    save,
    sync,
    showMap,
  ])

  function focus() {
    requestAnimationFrame(() => canvas.current?.focus({ preventScroll: true }))
  }
  function begin() {
    if (questInterrupted()) return
    startedRef.current = true
    setStarted(true)
    world.current.phase = 'playing'
    clearInput()
    sync()
    save()
    if (!full) shell.current?.scrollIntoView({ block: 'start' })
    focus()
  }
  function retry() {
    if (questInterrupted()) return
    world.current = restartSector(
      scene,
      world.current,
      props.audience,
      props.seed,
    )
    clearInput()
    sync()
    save()
    focus()
  }
  function next() {
    if (world.current.phase !== 'won' || questInterrupted()) return
    if (finishSector(world.current, levels)) {
      sync()
      save()
      setFull(false)
      if (document.fullscreenElement)
        void document.exitFullscreen().catch(() => undefined)
      return
    }
    const score = world.current.score
    world.current = enterSector(
      scene,
      props.seed,
      props.audience,
      world.current.level + 1,
      score,
    )
    clearInput()
    view.current = undefined
    sync()
    save()
    focus()
  }
  function command(id: string) {
    if (world.current.phase !== 'playing' || questInterrupted()) return
    if (id === 'interact') edges.current.interact = true
    else if (id === 'secondary') edges.current.secondary = true
    else edges.current.command = id
    focus()
  }
  function pointer(event: React.PointerEvent<HTMLCanvasElement>) {
    if (
      world.current.phase !== 'playing' ||
      !startedRef.current ||
      questInterrupted() ||
      !view.current
    )
      return
    const bounds = event.currentTarget.getBoundingClientRect(),
      v = view.current
    const point = {
      x: (event.clientX - bounds.left) / v.zoom + v.x,
      y: (event.clientY - bounds.top) / v.zoom + v.y,
    }
    edges.current.pointer = { ...point, pressed: true }
    const object = world.current.entities.find(
      (entity) =>
        entity.active !== false &&
        entity.interactive &&
        distance(entity, point) < Math.max(entity.w, entity.h) / 2 + 22 &&
        distance(entity, world.current.player) < 108,
    )
    if (object) edges.current.interact = true
    else if (props.domain !== 'planning')
      moveTarget.current =
        props.domain === 'processing-speed'
          ? { x: world.current.player.x, y: point.y }
          : point
    focus()
  }
  async function toggleAudio() {
    if (sound) {
      audio.current?.mute()
      setSound(false)
    } else {
      await audio.current?.enable()
      setSound(Boolean(audio.current?.enabled))
      audio.current?.play('ping')
    }
    focus()
  }
  function toggleFullscreen() {
    setFull(!full)
    if (!full) void shell.current?.requestFullscreen?.().catch(() => undefined)
    else if (document.fullscreenElement) void document.exitFullscreen()
    focus()
  }
  useEffect(() => {
    const change = () => {
      if (!document.fullscreenElement) setFull(false)
    }
    document.addEventListener('fullscreenchange', change)
    return () => document.removeEventListener('fullscreenchange', change)
  }, [])
  const isOverlay = !started || hud.phase !== 'playing' || help
  const padButton = (
    label: string,
    x: number,
    y: number,
    Icon: typeof ArrowUp,
  ) => (
    <button
      type="button"
      aria-label={label}
      disabled={isOverlay}
      onPointerDown={(event) => {
        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        pad.current = { x, y }
        moveTarget.current = null
        focus()
      }}
      onPointerUp={() => {
        pad.current = { x: 0, y: 0 }
      }}
      onPointerCancel={() => {
        pad.current = { x: 0, y: 0 }
      }}
      onLostPointerCapture={() => {
        pad.current = { x: 0, y: 0 }
      }}
    >
      <Icon size={21} />
    </button>
  )
  return (
    <section
      className={`cg-shell ${full ? 'cg-fullscreen' : ''}`}
      ref={shell}
      data-expedition-game={props.domain}
      data-runtime="canvas-v1"
      data-camera={scene.camera ?? 'follow'}
      style={{ '--cg-accent': scene.accent } as React.CSSProperties}
    >
      <header className="cg-topbar">
        <div>
          <span className="cg-brand-mark">◈</span>
          <strong>{scene.title}</strong>
          <span className="cg-sector">
            SECTOR {hud.level + 1} / {levels}
          </span>
        </div>
        <nav aria-label="Game settings">
          {scene.camera !== 'fixed' && (
            <button
              onClick={() => {
                setShowMap(!showMap)
                focus()
              }}
              aria-label="Toggle world map"
              aria-pressed={showMap}
            >
              <Map size={18} />
            </button>
          )}
          <button
            onClick={toggleAudio}
            aria-label={sound ? 'Mute game audio' : 'Enable game audio'}
            aria-pressed={sound}
          >
            {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button
            onClick={() => {
              pause()
              setHelp(true)
            }}
            aria-label="How to play"
          >
            <HelpCircle size={18} />
          </button>
          <button
            onClick={toggleFullscreen}
            aria-label={full ? 'Exit fullscreen' : 'Enter fullscreen'}
          >
            <Expand size={18} />
          </button>
          <button onClick={pause} aria-label="Pause game">
            <Pause size={18} />
          </button>
        </nav>
      </header>
      {started && (
        <div className="cg-statusbar">
          <div className="cg-objective">
            <span>MISSION OBJECTIVE</span>
            <strong>{hud.objective}</strong>
          </div>
          <div
            className="cg-health"
            aria-label={`Integrity ${Math.max(0, hud.health)} of ${hud.maxHealth}`}
          >
            <span>INTEGRITY</span>
            <div>
              {Array.from({ length: hud.maxHealth }, (_, i) => (
                <i key={i} data-filled={i < hud.health} />
              ))}
            </div>
          </div>
        </div>
      )}
      <div className="cg-arena">
        <canvas
          ref={canvas}
          tabIndex={0}
          role="application"
          aria-label={`${scene.title} game world. ${scene.controls}`}
          onPointerDown={pointer}
          data-phase={!started ? 'title' : hud.phase}
          data-level={hud.level}
          data-player-x={Math.round(hud.x)}
          data-player-y={Math.round(hud.y)}
          data-revision={hud.revision}
        >
          Explore with WASD or arrow keys. Press E to interact, Q for the
          secondary action and Escape to pause. The HUD describes your current
          objective and nearby objects.
        </canvas>
        {isOverlay && (
          <div className="cg-overlay">
            <div className="cg-menu">
              <span className="cg-kicker">
                {help
                  ? 'FIELD MANUAL'
                  : !started
                    ? 'AI4BRAIN · COGNITIVE ADVENTURES'
                    : hud.phase === 'won'
                      ? 'SECTOR SECURED'
                      : hud.phase === 'failed'
                        ? 'RECOVERY REQUIRED'
                        : hud.phase === 'complete'
                          ? 'EXPEDITION COMPLETE'
                          : 'GAME PAUSED'}
              </span>
              <h2>
                {help
                  ? 'Your controls'
                  : !started
                    ? scene.title
                    : hud.phase === 'won'
                      ? 'A way forward.'
                      : hud.phase === 'failed'
                        ? 'Regroup. Replan.'
                        : hud.phase === 'complete'
                          ? 'World restored.'
                          : 'Take a breath.'}
              </h2>
              <p>
                {help
                  ? scene.controls
                  : !started
                    ? scene.subtitle
                    : hud.phase === 'won'
                      ? hud.message
                      : hud.phase === 'failed'
                        ? hud.message
                        : hud.phase === 'complete'
                          ? `All ${levels} sectors cleared. Your expedition is saved. Continue to the controlled tasks below when you are ready.`
                          : 'Your position and objectives are saved. Resume when you are ready.'}
              </p>
              {(!started || help) && (
                <ul>
                  {scene.brief.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              )}
              <div className="cg-menu-actions">
                {help ? (
                  <button
                    className="cg-primary"
                    onClick={() => {
                      setHelp(false)
                      focus()
                    }}
                  >
                    <X size={17} /> Close manual
                  </button>
                ) : !started ? (
                  <button className="cg-primary" onClick={begin}>
                    <Play size={18} /> Play expedition
                  </button>
                ) : hud.phase === 'paused' ? (
                  <button className="cg-primary" onClick={begin}>
                    <Play size={18} /> Resume game
                  </button>
                ) : hud.phase === 'won' ? (
                  <button className="cg-primary" onClick={next}>
                    {hud.level + 1 === levels
                      ? 'Complete expedition'
                      : 'Enter next sector'}{' '}
                    <Play size={17} />
                  </button>
                ) : hud.phase === 'failed' ? (
                  <button className="cg-primary" onClick={retry}>
                    <RotateCcw size={17} /> Retry sector
                  </button>
                ) : (
                  <span className="cg-victory-badge">
                    {hud.score.toLocaleString()} adventure points
                  </span>
                )}
                {started && hud.phase === 'paused' && !help && (
                  <button className="cg-secondary" onClick={retry}>
                    <RotateCcw size={16} /> Restart sector
                  </button>
                )}
              </div>
              {!started && (
                <div className="cg-start-controls">
                  <span>
                    <kbd>W A S D</kbd> Move
                  </span>
                  <span>
                    <kbd>E</kbd> Interact
                  </span>
                  <span>
                    <kbd>Q</kbd> Secondary
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      {started && hud.readout && (
        <aside className="cg-mobile-readout" aria-label={hud.readout.title}>
          <strong>{hud.readout.title}</strong>
          {hud.readout.lines.map((line, index) => (
            <p key={index}>{line}</p>
          ))}
        </aside>
      )}
      {started && (
        <div className="cg-world-message" role="status">
          {hud.message}
        </div>
      )}
      <div className="cg-bottom-hud">
        <div className="cg-stats">
          {hud.stats.map((stat) => (
            <div key={stat.label}>
              <small>{stat.label}</small>
              <strong>{stat.value}</strong>
            </div>
          ))}
          <div>
            <small>SCORE</small>
            <strong>{hud.score.toLocaleString()}</strong>
          </div>
        </div>
        <div className="cg-command-row">
          <span className="cg-nearby">
            {hud.nearby ? (
              <>
                <kbd>E</kbd> {hud.nearby}
              </>
            ) : (
              <>
                <kbd>WASD</kbd> Move · <kbd>E</kbd> Interact · <kbd>Q</kbd>{' '}
                Secondary
              </>
            )}
          </span>
          <div className="cg-actions">
            {hud.actions
              .filter((action) => action.id !== 'interact')
              .map((action) => (
                <button
                  key={action.id}
                  disabled={isOverlay || action.disabled}
                  aria-pressed={action.active}
                  onClick={() => command(action.id)}
                >
                  {action.key && <kbd>{action.key}</kbd>}
                  {action.label}
                </button>
              ))}
          </div>
        </div>
      </div>
      <div
        className="cg-touch-controls"
        aria-label="Touch game controls"
        data-disabled={isOverlay}
      >
        <div className="cg-dpad">
          {padButton('Move up', 0, -1, ArrowUp)}
          {padButton('Move left', -1, 0, ArrowLeft)}
          {padButton('Move down', 0, 1, ArrowDown)}
          {padButton('Move right', 1, 0, ArrowRight)}
        </div>
        <button
          className="cg-touch-action"
          disabled={isOverlay}
          onClick={() => command('interact')}
        >
          E<span>Interact</span>
        </button>
        <button disabled={isOverlay} onClick={() => command('secondary')}>
          Q<span>Secondary</span>
        </button>
      </div>
      <p className="cg-caption">
        Adventure progress is saved on this device. Separate controlled tasks
        provide Brain Twin evidence.
      </p>
    </section>
  )
}


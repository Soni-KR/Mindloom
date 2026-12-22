import { Debrief } from '../../Debrief'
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
import { manual, translate } from './language'
import { Portrait } from '../../Avatar'
import { usePlayerArt, type Explorer } from './usePlayerArt'
import type { Tier } from './challenge'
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
  props: ExpeditionGameProps & {
    domain: CognitiveDomain
    reducedMotion?: boolean
    lang: number
    person: Explorer
    tier: Tier
    practice: () => void
    practiceLabel: string
    entry?: { attempts?: unknown[] }
    pilot?: boolean
    tierName: string
  },
) {
  const tr = (key: string) => translate(props.lang, key)
  const instructions = manual(props.lang, props.domain)
  const { art, source } = usePlayerArt(props.person)
  const scene = ADVENTURE_SCENES[props.domain],
    levels = props.audience === 'junior' ? 2 : 3
  const [world] = useState(() => ({
    current:
      restoreGame(scene, props.saved?.data, props.audience, props.seed) ??
      enterSector(scene, props.seed, props.audience, 0, 0, props.tier),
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
    reduced = props.reducedMotion || systemReduced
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
        art.current,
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
      props.tier,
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
      <svg
        ref={source}
        width="300"
        height="339"
        viewBox="0 -1 100 113"
        aria-hidden="true"
        style={{
          position: 'absolute',
          visibility: 'hidden',
          pointerEvents: 'none',
        }}
      >
        <Portrait person={props.person} />
      </svg>
      <header className="cg-topbar">
        <div>
          <svg width="36" height="41" viewBox="0 -1 100 113" aria-hidden="true">
            <Portrait person={props.person} />
          </svg>
          <strong>{scene.title}</strong>
          <span className="cg-sector">
            {tr('SECTOR')} {hud.level + 1} / {levels}
          </span>
        </div>
        <nav aria-label={tr('Game settings')}>
          {scene.camera !== 'fixed' && (
            <button
              onClick={() => {
                setShowMap(!showMap)
                focus()
              }}
              aria-label={tr('Toggle world map')}
              aria-pressed={showMap}
            >
              <Map size={18} />
            </button>
          )}
          <button
            onClick={toggleAudio}
            aria-label={sound ? tr('Mute game audio') : tr('Enable game audio')}
            aria-pressed={sound}
          >
            {sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          <button
            onClick={() => {
              pause()
              setHelp(true)
            }}
            aria-label={tr('How to play')}
          >
            <HelpCircle size={18} />
          </button>
          <button
            onClick={toggleFullscreen}
            aria-label={full ? tr('Exit fullscreen') : tr('Enter fullscreen')}
          >
            <Expand size={18} />
          </button>
          <button onClick={pause} aria-label={tr('Pause game')}>
            <Pause size={18} />
          </button>
        </nav>
      </header>
      {started && (
        <div className="cg-statusbar">
          <div className="cg-objective">
            <span>{tr('MISSION OBJECTIVE')}</span>
            <strong dir="auto">{tr(hud.objective)}</strong>
          </div>
          <div
            className="cg-health"
            aria-label={`${tr('INTEGRITY')} ${Math.max(0, hud.health)} / ${hud.maxHealth}`}
          >
            <span>{tr('INTEGRITY')}</span>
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
          data-lang={props.lang}
          aria-label={`${scene.title}. ${instructions || scene.controls}`}
          onPointerDown={pointer}
          data-tier={world.current.tier ?? 'steady'}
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
            <div className="cg-menu" dir={props.lang === 2 ? 'rtl' : 'ltr'}>
              <span className="cg-kicker">
                {help
                  ? tr('FIELD MANUAL')
                  : !started
                    ? 'MINDLOOM · ' + props.tierName
                    : hud.phase === 'won'
                      ? tr('SECTOR SECURED')
                      : hud.phase === 'failed'
                        ? tr('RECOVERY REQUIRED')
                        : hud.phase === 'complete'
                          ? tr('EXPEDITION COMPLETE')
                          : tr('GAME PAUSED')}
              </span>
              <h2>
                {help
                  ? tr('Your controls')
                  : !started
                    ? scene.title
                    : hud.phase === 'won'
                      ? tr('A way forward.')
                      : hud.phase === 'failed'
                        ? tr('Regroup. Replan.')
                        : hud.phase === 'complete'
                          ? tr('World restored.')
                          : tr('Take a breath.')}
              </h2>
              <p>
                {help
                  ? props.lang === 1
                    ? 'Flèches ou WASD · E / Q · Échap pour la pause'
                    : props.lang === 2
                      ? 'الأسهم أو WASD · E وQ · Esc للإيقاف'
                      : scene.controls
                  : !started
                    ? instructions
                      ? 'WASD · E · Q · Esc'
                      : scene.subtitle
                    : hud.phase === 'won'
                      ? tr(hud.message)
                      : hud.phase === 'failed'
                        ? tr(hud.message)
                        : hud.phase === 'complete'
                          ? props.pilot
                            ? tr('Temporary pilot session')
                            : props.lang === 1
                              ? 'Tous les secteurs sont terminés. Votre progression est enregistrée.'
                              : props.lang === 2
                                ? 'اكتملت جميع المراحل وحُفظ تقدمك.'
                                : `All ${levels} sectors cleared. Your expedition is saved. Choose the matching practice exercise when you are ready.`
                          : tr(
                              props.pilot
                                ? 'Temporary pilot session'
                                : 'Your position and objectives are saved. Resume when you are ready.',
                            )}
              </p>
              {(!started || help) && (
                <ul>
                  {(instructions ? [instructions] : scene.brief).map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              )}
              {!props.pilot && (
                <Debrief
                  lang={props.lang}
                  entry={props.entry}
                  domain={props.domain}
                  phase={started ? hud.phase : 'title'}
                />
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
                    <X size={17} /> {tr('Close manual')}
                  </button>
                ) : !started ? (
                  <button className="cg-primary" onClick={begin}>
                    <Play size={18} /> {tr('Play expedition')}
                  </button>
                ) : hud.phase === 'paused' ? (
                  <button className="cg-primary" onClick={begin}>
                    <Play size={18} /> {tr('Resume game')}
                  </button>
                ) : hud.phase === 'won' ? (
                  <button className="cg-primary" onClick={next}>
                    {hud.level + 1 === levels
                      ? tr('Complete expedition')
                      : tr('Enter next sector')}{' '}
                    <Play size={17} />
                  </button>
                ) : hud.phase === 'failed' ? (
                  <button className="cg-primary" onClick={retry}>
                    <RotateCcw size={17} /> {tr('Retry sector')}
                  </button>
                ) : (
                  <span className="cg-victory-badge">
                    {hud.score.toLocaleString()} {tr('adventure points')}
                  </span>
                )}
                {hud.phase === 'won' && hud.level + 1 < levels && !help && (
                  <button
                    className="cg-secondary"
                    onClick={async () => {
                      save()
                      if (document.fullscreenElement)
                        await document.exitFullscreen().catch(() => undefined)
                      props.practice()
                    }}
                  >
                    {props.practiceLabel}
                  </button>
                )}
                {started &&
                  (hud.phase === 'paused' ||
                    (!props.pilot && hud.phase === 'won')) &&
                  !help && (
                    <button className="cg-secondary" onClick={retry}>
                      <RotateCcw size={16} /> {tr('Restart sector')}
                    </button>
                  )}
              </div>
              {!started && (
                <div className="cg-start-controls">
                  <span>
                    <kbd>W A S D</kbd> {tr('Move')}
                  </span>
                  <span>
                    <kbd>E</kbd> {tr('Interact')}
                  </span>
                  <span>
                    <kbd>Q</kbd> {tr('Secondary')}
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
        <div className="cg-world-message" role="status" dir="auto">
          {tr(hud.message)}
        </div>
      )}
      <div className="cg-bottom-hud">
        <div className="cg-stats">
          {hud.stats.map((stat) => (
            <div key={tr(stat.label)}>
              <small>{tr(stat.label)}</small>
              <strong>
                {typeof stat.value === 'string' ? tr(stat.value) : stat.value}
              </strong>
            </div>
          ))}
          <div>
            <small>{tr('SCORE')}</small>
            <strong>{hud.score.toLocaleString()}</strong>
          </div>
        </div>
        <div className="cg-command-row">
          <span className="cg-nearby">
            {hud.nearby ? (
              <>
                <kbd>E</kbd> {tr(hud.nearby)}
              </>
            ) : (
              <>
                <kbd>WASD</kbd> {tr('Move')} · <kbd>E</kbd> {tr('Interact')} ·{' '}
                <kbd>Q</kbd> {tr('Secondary')}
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
                  {tr(action.label)}
                </button>
              ))}
          </div>
        </div>
      </div>
      <div
        className="cg-touch-controls"
        aria-label={tr('Touch game controls')}
        data-disabled={isOverlay}
      >
        <div className="cg-dpad">
          {padButton(tr('Move up'), 0, -1, ArrowUp)}
          {padButton(tr('Move left'), -1, 0, ArrowLeft)}
          {padButton(tr('Move down'), 0, 1, ArrowDown)}
          {padButton(tr('Move right'), 1, 0, ArrowRight)}
        </div>
        <button
          className="cg-touch-action"
          disabled={isOverlay}
          onClick={() => command('interact')}
        >
          E<span>{tr('Interact')}</span>
        </button>
        <button disabled={isOverlay} onClick={() => command('secondary')}>
          Q<span>{tr('Secondary')}</span>
        </button>
      </div>
      <p className="cg-caption">
        {tr(
          props.pilot
            ? 'Temporary pilot session'
            : 'Adventure progress is saved on this device. Separate controlled tasks provide Brain Twin evidence.',
        )}
      </p>
    </section>
  )
}

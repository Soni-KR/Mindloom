import type { GameEffect } from './types'

export class GameAudio {
  private context: AudioContext | null = null
  enabled = false
  async enable() {
    try {
      this.context ??= new AudioContext()
      const context = this.context
      await context.resume()
      this.enabled = this.context === context && context.state === 'running'
    } catch {
      this.enabled = false
    }
  }
  mute() {
    this.enabled = false
  }
  play(type: GameEffect['type']) {
    if (!this.enabled || !this.context || this.context.state !== 'running')
      return
    const context = this.context,
      now = context.currentTime
    const frequencies = {
      collect: 880,
      hit: 110,
      success: 660,
      switch: 440,
      boost: 180,
      ping: 550,
    }
    const oscillator = context.createOscillator(),
      gain = context.createGain()
    oscillator.type = type === 'hit' ? 'triangle' : 'sine'
    oscillator.frequency.setValueAtTime(frequencies[type], now)
    oscillator.frequency.exponentialRampToValueAtTime(
      type === 'hit' ? 45 : frequencies[type] * 1.5,
      now + 0.16,
    )
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22)
    oscillator.connect(gain).connect(context.destination)
    oscillator.start(now)
    oscillator.stop(now + 0.24)
    oscillator.onended = () => {
      oscillator.disconnect()
      gain.disconnect()
    }
  }
  close() {
    this.enabled = false
    void this.context?.close().catch(() => {})
    this.context = null
  }
}

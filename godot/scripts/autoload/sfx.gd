extends Node
## Sintetizador chiptune 8-bit procedural via AudioStreamGenerator (sem arquivos externos).

var muted: bool = false
var volume: float = 0.45

var _player: AudioStreamPlayer
var _playback: AudioStreamGeneratorPlayback
var _voices: Array[Dictionary] = []
var _sample_rate: float = 22050.0
var _rng := RandomNumberGenerator.new()

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_rng.randomize()
	var gen := AudioStreamGenerator.new()
	gen.mix_rate = _sample_rate
	gen.buffer_length = 0.12
	_player = AudioStreamPlayer.new()
	_player.stream = gen
	add_child(_player)
	_player.play()
	_playback = _player.get_stream_playback() as AudioStreamGeneratorPlayback

func toggle_mute() -> bool:
	muted = not muted
	return muted

func set_volume(val: float) -> void:
	volume = clampf(val, 0.0, 1.0)
	if volume > 0.0 and muted:
		muted = false

func _process(_delta: float) -> void:
	if _playback == null:
		return
	var frames := _playback.get_frames_available()
	if frames <= 0:
		return
	var inv_sr := 1.0 / _sample_rate
	for _i in range(frames):
		var mix := 0.0
		if not muted and not _voices.is_empty():
			var idx := _voices.size() - 1
			while idx >= 0:
				var v: Dictionary = _voices[idx]
				var delay: float = float(v["delay"])
				if delay > 0.0:
					v["delay"] = delay - inv_sr
					idx -= 1
					continue
				var t: float = float(v["t"])
				var dur: float = float(v["dur"])
				if t >= dur:
					_voices.remove_at(idx)
					idx -= 1
					continue
				var frac := t / maxf(0.001, dur)
				var freq: float = lerpf(float(v["f0"]), float(v["f1"]), frac)
				var phase: float = float(v["phase"]) + freq * inv_sr
				phase = phase - floorf(phase)
				v["phase"] = phase
				var kind: String = v["kind"]
				var sample := 0.0
				if kind == "square":
					sample = 1.0 if phase < 0.5 else -1.0
				elif kind == "saw":
					sample = phase * 2.0 - 1.0
				elif kind == "tri":
					sample = 4.0 * absf(phase - 0.5) - 1.0
				else:
					sample = _rng.randf_range(-1.0, 1.0)
				var env := (1.0 - frac) * float(v["gain"])
				mix += sample * env
				v["t"] = t + inv_sr
				idx -= 1
		var out_val := clampf(mix * volume, -0.95, 0.95)
		_playback.push_frame(Vector2(out_val, out_val))

func _tone(kind: String, f0: float, f1: float, dur: float, gain: float, delay: float = 0.0) -> void:
	if muted or _voices.size() > 24:
		return
	_voices.append({
		"kind": kind,
		"f0": f0,
		"f1": f1,
		"dur": dur,
		"gain": gain,
		"delay": delay,
		"t": 0.0,
		"phase": 0.0,
	})

func play_jump(is_double: bool = false) -> void:
	_tone("square", 280.0 if is_double else 190.0, 540.0 if is_double else 390.0, 0.11, 0.18)

func play_dash() -> void:
	_tone("noise", 900.0, 300.0, 0.11, 0.18)
	_tone("tri", 320.0, 120.0, 0.10, 0.14)

func play_slash(step: int = 1) -> void:
	_tone("noise", 1800.0, 900.0, 0.08, 0.16)
	_tone("saw", 340.0 + float(step) * 80.0, 110.0, 0.09, 0.14)

func play_hit(heavy: bool = false) -> void:
	_tone("square", 130.0 if heavy else 210.0, 48.0, 0.14 if heavy else 0.09, 0.25 if heavy else 0.18)
	_tone("noise", 600.0, 200.0, 0.10 if heavy else 0.06, 0.20 if heavy else 0.12)

func play_shoot(weapon_id: String) -> void:
	if weapon_id == "garrucha":
		_tone("noise", 1500.0, 400.0, 0.09, 0.22)
		_tone("square", 420.0, 95.0, 0.08, 0.18)
	elif weapon_id == "bacamarte":
		_tone("noise", 700.0, 160.0, 0.22, 0.34)
		_tone("saw", 160.0, 36.0, 0.22, 0.28)
		_tone("tri", 95.0, 30.0, 0.24, 0.26, 0.02)
	elif weapon_id == "rifle":
		_tone("noise", 2200.0, 600.0, 0.13, 0.25)
		_tone("square", 680.0, 95.0, 0.13, 0.22)
	else:
		_tone("tri", 260.0, 460.0, 0.12, 0.18)

func play_throw() -> void:
	_tone("tri", 480.0, 180.0, 0.11, 0.18)

func play_explosion() -> void:
	_tone("noise", 420.0, 90.0, 0.42, 0.42)
	_tone("saw", 110.0, 28.0, 0.40, 0.30)

func play_pickup(kind: String) -> void:
	if kind == "estrela":
		_tone("square", 587.0, 587.0, 0.07, 0.18, 0.0)
		_tone("square", 784.0, 784.0, 0.07, 0.18, 0.06)
		_tone("square", 1046.0, 1175.0, 0.14, 0.20, 0.12)
	elif kind == "rapadura":
		_tone("tri", 392.0, 523.0, 0.09, 0.22, 0.0)
		_tone("tri", 523.0, 659.0, 0.12, 0.22, 0.07)
	else:
		_tone("square", 420.0, 660.0, 0.09, 0.18, 0.0)
		_tone("square", 660.0, 880.0, 0.10, 0.18, 0.06)

func play_telegraph() -> void:
	_tone("square", 880.0, 1120.0, 0.06, 0.12)

func play_boss_alert() -> void:
	var notes: Array[float] = [293.66, 349.23, 440.0, 293.66]
	for i in range(notes.size()):
		_tone("saw", notes[i], notes[i] * 0.96, 0.20, 0.22, float(i) * 0.15)

func play_stage_clear() -> void:
	var notes: Array[float] = [392.0, 494.0, 587.0, 784.0]
	for i in range(notes.size()):
		_tone("square", notes[i], notes[i], 0.14, 0.18, float(i) * 0.11)

func play_victory() -> void:
	var notes: Array[float] = [294.0, 370.0, 440.0, 587.0, 523.0, 587.0, 740.0, 880.0]
	for i in range(notes.size()):
		var dur := 0.42 if i == 7 else 0.12
		_tone("square", notes[i], notes[i], dur, 0.18, float(i) * 0.11)

func play_defeat() -> void:
	var notes: Array[float] = [330.0, 294.0, 247.0, 196.0]
	for i in range(notes.size()):
		_tone("tri", notes[i], notes[i] * 0.85, 0.22, 0.22, float(i) * 0.18)

func play_ui() -> void:
	_tone("square", 520.0, 740.0, 0.06, 0.16)

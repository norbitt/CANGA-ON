class_name CangacoBoss
extends CharacterBody2D
## Chefes: Tenente Zé Rufino, Capitão João Bezerra e Coronel Mandante.

signal boss_melee(hitbox: Rect2, dmg: int, kb: Vector2)
signal boss_shot(origin: Vector2, vel: Vector2, dmg: int, kb: Vector2, color: Color, is_dynamite: bool)
signal boss_defeated()

var boss_id: String = "ze_rufino"
var boss_name: String = "Tenente Zé Rufino"
var boss_title: String = "O Terror da Volante"
var target: CangacoPlayer
var world_width: float = 720.0
var death_y: float = 360.0
var hp: int = 300
var max_hp: int = 300
var facing: int = -1
var stun_timer: float = 0.0
var flash_timer: float = 0.0
var anim_time: float = 0.0
var pattern: String = "idle"
var pattern_timer: float = 0.0
var telegraph_timer: float = 0.0
var decision_cd: float = 1.0
var enraged: bool = false
var dead: bool = false

func _ready() -> void:
	collision_layer = 4
	collision_mask = 1 | 16
	var col := CollisionShape2D.new()
	var shape := RectangleShape2D.new()
	shape.size = Vector2(22, 40)
	col.shape = shape
	col.position = Vector2(0, -20)
	add_child(col)
	hp = max_hp

func get_body_rect() -> Rect2:
	return Rect2(global_position.x - 11.0, global_position.y - 40.0, 22.0, 40.0)

func take_hit(dmg: int, kb: Vector2, stun: float) -> void:
	if dead:
		return
	hp = maxi(0, hp - dmg)
	velocity.x += kb.x * 0.42
	velocity.y = minf(velocity.y, kb.y * 0.55)
	stun_timer = maxf(stun_timer, stun * 0.42)
	flash_timer = 0.09
	if not enraged and float(hp) <= float(max_hp) * 0.5:
		enraged = true
	if hp <= 0:
		dead = true
		boss_defeated.emit()

func _physics_process(delta: float) -> void:
	if dead or target == null:
		return
	anim_time += delta
	flash_timer = maxf(0.0, flash_timer - delta)
	var diff := target.global_position - global_position

	if stun_timer > 0.0:
		stun_timer -= delta
		velocity.x = move_toward(velocity.x, 0.0, 420.0 * delta)
	elif telegraph_timer > 0.0:
		telegraph_timer -= delta
		velocity.x = move_toward(velocity.x, 0.0, 820.0 * delta)
		if telegraph_timer <= 0.0:
			var origin := global_position + Vector2(float(facing) * 12.0, -22.0)
			if pattern == "charge":
				facing = 1 if diff.x >= 0.0 else -1
				velocity.x = float(facing) * (285.0 if enraged else 235.0)
				pattern_timer = 0.55
			elif pattern == "volley":
				var count := 5 if (boss_id == "coronel_mandante" and enraged) else (4 if enraged or boss_id == "coronel_mandante" else 3)
				var base_ang := (target.global_position + Vector2(0, -14) - origin).angle()
				var spd := 270.0 if boss_id == "joao_bezerra" else 250.0
				var col_shot := Color("#7ec8e3") if boss_id == "joao_bezerra" else Color("#ff7d2e")
				for i in range(count):
					var off := (float(i) - float(count - 1) * 0.5) * 0.14
					var dir := Vector2.from_angle(base_ang + off)
					var dmg := 16 if boss_id == "coronel_mandante" else 13
					var kb_mag := 235.0 if boss_id == "joao_bezerra" else 175.0
					boss_shot.emit(origin, dir * spd, dmg, Vector2(dir.x * kb_mag, -135.0), col_shot, false)
				pattern = "idle"
				decision_cd = 0.95 if enraged else 1.35
			elif pattern == "dynamite":
				var cnt := 2 if (boss_id == "coronel_mandante" and enraged) else 1
				for i in range(cnt):
					boss_shot.emit(
						origin + Vector2(0, -8),
						Vector2(float(facing) * (165.0 + float(i) * 75.0), -220.0 - float(i) * 35.0),
						24,
						Vector2(float(facing) * 230.0, -190.0),
						Color("#cc3a26"),
						true
					)
				pattern = "idle"
				decision_cd = 1.15 if enraged else 1.55
			elif pattern == "leap":
				facing = 1 if diff.x >= 0.0 else -1
				velocity = Vector2(float(facing) * 180.0, -295.0)
				pattern_timer = 0.65
	elif pattern == "charge" and pattern_timer > 0.0:
		pattern_timer -= delta
		boss_melee.emit(Rect2(global_position.x - 15.0, global_position.y - 36.0, 30.0, 34.0), 18, Vector2(float(facing) * 235.0, -155.0))
		if pattern_timer <= 0.0:
			pattern = "idle"
			decision_cd = 0.85 if enraged else 1.2
	elif pattern == "leap" and pattern_timer > 0.0:
		pattern_timer -= delta
		if is_on_floor() and pattern_timer < 0.4:
			pattern = "idle"
			decision_cd = 0.8 if enraged else 1.1
			var dir_x := 1.0 if diff.x >= 0.0 else -1.0
			boss_melee.emit(Rect2(global_position.x - 32.0, global_position.y - 20.0, 64.0, 22.0), 16, Vector2(dir_x * 210.0, -165.0))
	else:
		facing = 1 if diff.x >= 0.0 else -1
		var spd := 96.0 if enraged else 72.0
		velocity.x = move_toward(velocity.x, float(facing) * spd if absf(diff.x) > 95.0 else 0.0, 460.0 * delta)
		decision_cd -= delta
		if decision_cd <= 0.0:
			var roll := randf()
			if absf(diff.x) < 165.0 and roll < 0.38:
				pattern = "charge"
				telegraph_timer = 0.36 if enraged else 0.48
			elif roll < 0.70:
				pattern = "volley"
				telegraph_timer = 0.42 if enraged else 0.56
			elif boss_id != "ze_rufino" and roll < 0.88:
				pattern = "dynamite"
				telegraph_timer = 0.48
			else:
				pattern = "leap"
				telegraph_timer = 0.40
			Sfx.play_telegraph()

	velocity.y = minf(GameState.MAX_FALL_SPEED, velocity.y + GameState.GRAVITY * delta)
	move_and_slide()
	global_position.x = clampf(global_position.x, 16.0, world_width - 16.0)

	if global_position.y > death_y:
		hp = 0
		dead = true
		boss_defeated.emit()
		return

	queue_redraw()

func _draw() -> void:
	var flash := flash_timer > 0.0
	var white := Color("#fff7d6")
	var main_col := Color("#4a5a3c") if boss_id == "ze_rufino" else (Color("#2d3f59") if boss_id == "joao_bezerra" else Color("#6e1f1b"))
	var trim := Color("#f0b842") if boss_id == "ze_rufino" else (Color("#7ec8e3") if boss_id == "joao_bezerra" else Color("#ffe08a"))

	draw_rect(Rect2(-10, -28, 20, 22), Color("#140c08"))
	draw_rect(Rect2(-9, -27, 18, 20), white if flash else main_col)
	draw_rect(Rect2(-8, -8, 6, 8), white if flash else Color("#1f1510"))
	draw_rect(Rect2(2, -8, 6, 8), white if flash else Color("#1f1510"))
	if not flash:
		draw_rect(Rect2(-10, -26, 6, 3), trim)
		draw_rect(Rect2(4, -26, 6, 3), trim)
		draw_rect(Rect2(-2, -22, 4, 10), trim)
	draw_rect(Rect2(-6, -37, 12, 10), Color("#140c08"))
	draw_rect(Rect2(-5, -36, 10, 8), white if flash else Color("#be8359"))
	if not flash:
		draw_rect(Rect2(-2, -31, 7, 2), Color("#241710"))
		draw_rect(Rect2(1 if facing == 1 else -4, -34, 3, 2), Color("#ff4d2e"))
	# Chapéu de cada chefe
	draw_rect(Rect2(-12, -41, 24, 5), white if flash else Color("#261412"))
	draw_rect(Rect2(-7, -48 if boss_id == "coronel_mandante" else -44, 14, 7 if boss_id == "coronel_mandante" else 4), white if flash else main_col)
	if not flash:
		draw_rect(Rect2(-7, -42, 14, 2), trim)
	if telegraph_timer > 0.0:
		draw_rect(Rect2(-3, -55, 6, 6), Color("#ff4d2e") if int(anim_time * 22.0) % 2 == 0 else white)

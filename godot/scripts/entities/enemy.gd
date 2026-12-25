class_name CangacoEnemy
extends CharacterBody2D
## Inimigos comuns: jagunço (melee), volante (tiro médio) e atirador (mira telegraphed).

signal enemy_melee(hitbox: Rect2, dmg: int, kb: Vector2)
signal enemy_shot(origin: Vector2, vel: Vector2, dmg: int, kb: Vector2, color: Color)
signal enemy_died(enemy: CangacoEnemy, fell: bool)

var kind: String = "jagunco"
var target: CangacoPlayer
var world_width: float = 720.0
var death_y: float = 360.0
var hp: int = 48
var max_hp: int = 48
var facing: int = -1
var stun_timer: float = 0.0
var flash_timer: float = 0.0
var attack_cd: float = 0.8
var telegraph_timer: float = 0.0
var telegraph_target: Vector2 = Vector2.ZERO
var anim_time: float = 0.0
var dead: bool = false

func _ready() -> void:
	collision_layer = 4
	collision_mask = 1 | 16
	var col := CollisionShape2D.new()
	var shape := RectangleShape2D.new()
	shape.size = Vector2(14, 25)
	col.shape = shape
	col.position = Vector2(0, -12.5)
	add_child(col)
	max_hp = 48 if kind == "jagunco" else (76 if kind == "volante" else 42)
	hp = max_hp
	attack_cd = randf_range(0.6, 1.2)

func get_body_rect() -> Rect2:
	return Rect2(global_position.x - 7.0, global_position.y - 25.0, 14.0, 25.0)

func take_hit(dmg: int, kb: Vector2, stun: float) -> void:
	if dead:
		return
	hp -= dmg
	velocity = kb
	stun_timer = maxf(stun_timer, stun)
	flash_timer = 0.11
	telegraph_timer = 0.0
	if hp <= 0:
		dead = true
		enemy_died.emit(self, false)
		queue_free()

func _physics_process(delta: float) -> void:
	if dead or target == null:
		return
	anim_time += delta
	flash_timer = maxf(0.0, flash_timer - delta)
	attack_cd = maxf(0.0, attack_cd - delta)

	var diff := target.global_position - global_position
	var dist := diff.length()

	if stun_timer > 0.0:
		stun_timer -= delta
		velocity.x = move_toward(velocity.x, 0.0, (520.0 if is_on_floor() else 120.0) * delta)
	elif telegraph_timer > 0.0:
		telegraph_timer -= delta
		velocity.x = move_toward(velocity.x, 0.0, 900.0 * delta)
		if telegraph_timer <= 0.0:
			var origin := global_position + Vector2(0, -14)
			var ang := (telegraph_target - origin).angle()
			if kind == "jagunco":
				velocity.x = float(facing) * 185.0
				var hx := global_position.x + 2.0 if facing == 1 else global_position.x - 26.0
				enemy_melee.emit(Rect2(hx, global_position.y - 24.0, 24.0, 22.0), 11, Vector2(float(facing) * 140.0, -120.0))
				attack_cd = 1.15
			elif kind == "volante":
				var dir := Vector2.from_angle(ang)
				enemy_shot.emit(origin, dir * 235.0, 12, Vector2(dir.x * 145.0, -95.0), Color("#f0b842"))
				attack_cd = 1.55
			else:
				var dir := Vector2.from_angle(ang)
				enemy_shot.emit(origin, dir * 320.0, 16, Vector2(dir.x * 190.0, -115.0), Color("#ff6b4a"))
				attack_cd = 2.05
	else:
		facing = 1 if diff.x >= 0.0 else -1
		if kind == "jagunco":
			velocity.x = move_toward(velocity.x, float(facing) * 78.0 if absf(diff.x) > 26.0 else 0.0, 640.0 * delta)
			if is_on_floor() and diff.y < -48.0 and absf(diff.x) < 120.0:
				velocity.y = -255.0
			if dist < 42.0 and attack_cd <= 0.0:
				telegraph_timer = 0.36
				telegraph_target = target.global_position + Vector2(0, -14)
				Sfx.play_telegraph()
		elif kind == "volante":
			var desired := 128.0
			var spd := 64.0
			if absf(diff.x) > desired + 24.0:
				velocity.x = move_toward(velocity.x, float(facing) * spd, 520.0 * delta)
			elif absf(diff.x) < desired - 28.0:
				velocity.x = move_toward(velocity.x, -float(facing) * spd * 0.75, 520.0 * delta)
			else:
				velocity.x = move_toward(velocity.x, 0.0, 520.0 * delta)
			if dist < 260.0 and attack_cd <= 0.0:
				telegraph_timer = 0.48
				telegraph_target = target.global_position + Vector2(0, -14)
				Sfx.play_telegraph()
		else:
			if absf(diff.x) < 120.0:
				velocity.x = move_toward(velocity.x, -float(facing) * 52.0, 480.0 * delta)
			elif absf(diff.x) > 290.0:
				velocity.x = move_toward(velocity.x, float(facing) * 52.0, 480.0 * delta)
			else:
				velocity.x = move_toward(velocity.x, 0.0, 480.0 * delta)
			if dist < 360.0 and attack_cd <= 0.0:
				telegraph_timer = 0.68
				telegraph_target = target.global_position + Vector2(0, -14)
				Sfx.play_telegraph()

	velocity.y = minf(GameState.MAX_FALL_SPEED, velocity.y + GameState.GRAVITY * delta)
	move_and_slide()
	global_position.x = clampf(global_position.x, 10.0, world_width - 10.0)

	if global_position.y > death_y:
		dead = true
		enemy_died.emit(self, true)
		queue_free()
		return

	queue_redraw()

func _draw() -> void:
	var flash := flash_timer > 0.0
	var white := Color("#fff7d6")
	var body_col := Color("#5c3c28") if kind == "jagunco" else (Color("#3d4f38") if kind == "volante" else Color("#2f3c4f"))
	var hat_col := Color("#3d2517") if kind == "jagunco" else (Color("#4d5d40") if kind == "volante" else Color("#252e3a"))
	var trim := Color("#b84b2c") if kind == "jagunco" else (Color("#d9b25f") if kind == "volante" else Color("#e06642"))

	draw_rect(Rect2(-4, -6, 3, 6), white if flash else Color("#1f1510"))
	draw_rect(Rect2(1, -6, 3, 6), white if flash else Color("#1f1510"))
	draw_rect(Rect2(-6, -18, 12, 13), Color("#140c08"))
	draw_rect(Rect2(-5, -17, 10, 11), white if flash else body_col)
	if not flash:
		draw_rect(Rect2(-5, -11, 10, 2), trim)
	draw_rect(Rect2(-4, -25, 8, 8), Color("#140c08"))
	draw_rect(Rect2(-3, -24, 6, 6), white if flash else Color("#b87d52"))
	draw_rect(Rect2(-7, -27, 14, 3), white if flash else hat_col)
	draw_rect(Rect2(-4, -30, 8, 3), white if flash else hat_col)

	# Mini barra de HP
	if hp < max_hp:
		draw_rect(Rect2(-9, -35, 18, 3), Color("#1a110b"))
		draw_rect(Rect2(-8, -34, 16.0 * (float(hp) / float(max_hp)), 1), Color("#c93a26"))

	# Linha de mira telegraphed do Atirador
	if kind == "atirador" and telegraph_timer > 0.0:
		var local_tgt := to_local(telegraph_target)
		draw_dashed_line(Vector2(0, -14), local_tgt, Color("#ff6b4a"), 1.0, 4.0)

	# Indicador de ataque (!)
	if telegraph_timer > 0.0:
		draw_rect(Rect2(-1, -42, 2, 5), Color("#ff4d2e"))
		draw_rect(Rect2(-1, -36, 2, 2), Color("#fff7d6"))

	# Estrelas de atordoamento
	if stun_timer > 0.0:
		for i in range(3):
			var a := anim_time * 8.0 + float(i) * TAU / 3.0
			draw_rect(Rect2(cos(a) * 9.0 - 1.0, -33.0 + sin(a) * 3.0, 3, 3), Color("#fff0a8"))

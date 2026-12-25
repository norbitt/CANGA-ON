class_name CangacoPlayer
extends CharacterBody2D
## Cangaceiro jogável: pulo duplo, coyote time, drop one-way, dash invulnerável,
## combo de 3 golpes de peixeira com juggle, armas com recuo físico e arremesso.

signal melee_attacked(hitbox: Rect2, dmg: int, kb: Vector2, stun: float, step: int, is_launcher: bool, hitstop: float, shake: float)
signal fired_weapon(weapon_id: String, origin: Vector2, dir: Vector2, is_dual: bool)
signal threw_weapon(weapon_id: String, origin: Vector2, dir: Vector2)
signal hero_switched(hero_id: String)
signal player_died()

var hero_id: String = "lampiao"
var world_width: float = 720.0
var hp: int = 115
var max_hp: int = 115
var stamina: float = 100.0
var facing: int = 1
var jumps_left: int = 2
var coyote_timer: float = 0.0
var jump_buffer: float = 0.0
var drop_timer: float = 0.0
var dash_timer: float = 0.0
var dash_cooldown: float = 0.0
var dash_dir: int = 1
var invuln_timer: float = 0.0
var hurt_timer: float = 0.0
var flash_timer: float = 0.0
var combo_step: int = 0
var combo_reset: float = 0.0
var melee_timer: float = 0.0
var melee_cooldown: float = 0.0
var fire_cooldown: float = 0.0
var anim_time: float = 0.0

var active_weapon: String = "garrucha"
var ammo: Dictionary = {}

func _ready() -> void:
	collision_layer = 2
	collision_mask = 1 | 16 # Layer 1 (sólido) + Layer 5 (one-way)
	var col := CollisionShape2D.new()
	var shape := RectangleShape2D.new()
	shape.size = Vector2(14, 26)
	col.shape = shape
	col.position = Vector2(0, -13)
	add_child(col)
	apply_hero(GameState.selected_hero, true)

func apply_hero(id: String, full_reset: bool = false) -> void:
	var prev_ratio := float(hp) / maxf(1.0, float(max_hp))
	hero_id = id
	var def: Dictionary = GameState.ROSTER[id]
	max_hp = int(def["max_hp"])
	hp = max_hp if full_reset else maxi(1, int(round(float(max_hp) * prev_ratio)))
	active_weapon = String(def["default_weapon"])
	if full_reset or ammo.is_empty():
		ammo = {
			"garrucha": int(GameState.WEAPONS["garrucha"]["max_ammo"]),
			"bacamarte": int(GameState.WEAPONS["bacamarte"]["max_ammo"]),
			"rifle": int(GameState.WEAPONS["rifle"]["max_ammo"]),
			"dinamite": int(GameState.WEAPONS["dinamite"]["max_ammo"]),
		}
	elif int(ammo.get(active_weapon, 0)) <= 0:
		ammo[active_weapon] = int(ceil(float(GameState.WEAPONS[active_weapon]["max_ammo"]) * 0.6))
	flash_timer = 0.14
	queue_redraw()

func get_def() -> Dictionary:
	return GameState.ROSTER[hero_id]

func get_body_rect() -> Rect2:
	return Rect2(global_position.x - 7.0, global_position.y - 26.0, 14.0, 26.0)

func heal(amount: int) -> void:
	hp = mini(max_hp, hp + amount)

func restore_stamina(amount: float) -> void:
	stamina = minf(GameState.MAX_STAMINA, stamina + amount)

func refill_weapon(weapon_id: String) -> void:
	ammo[weapon_id] = int(GameState.WEAPONS[weapon_id]["max_ammo"])
	active_weapon = weapon_id

func take_damage(amount: int, kb: Vector2) -> bool:
	if invuln_timer > 0.0 or hp <= 0:
		return false
	hp = maxi(0, hp - amount)
	velocity = kb
	hurt_timer = 0.24
	invuln_timer = 0.68
	flash_timer = 0.16
	dash_timer = 0.0
	if hp <= 0:
		player_died.emit()
	return true

func _physics_process(delta: float) -> void:
	anim_time += delta
	var def := get_def()

	coyote_timer = maxf(0.0, coyote_timer - delta)
	jump_buffer = maxf(0.0, jump_buffer - delta)
	dash_cooldown = maxf(0.0, dash_cooldown - delta)
	invuln_timer = maxf(0.0, invuln_timer - delta)
	hurt_timer = maxf(0.0, hurt_timer - delta)
	flash_timer = maxf(0.0, flash_timer - delta)
	melee_timer = maxf(0.0, melee_timer - delta)
	melee_cooldown = maxf(0.0, melee_cooldown - delta)
	fire_cooldown = maxf(0.0, fire_cooldown - delta)
	stamina = minf(GameState.MAX_STAMINA, stamina + 26.0 * delta)

	if combo_reset > 0.0:
		combo_reset -= delta
		if combo_reset <= 0.0:
			combo_step = 0

	if drop_timer > 0.0:
		drop_timer -= delta
		if drop_timer <= 0.0:
			set_collision_mask_value(5, true)

	# Troca rápida de personagem 1-4
	for i in range(4):
		if Input.is_action_just_pressed("hero_%d" % (i + 1)):
			var target_id: String = GameState.ROSTER_ORDER[i]
			if target_id != hero_id:
				GameState.selected_hero = target_id
				apply_hero(target_id, false)
				Sfx.play_ui()
				hero_switched.emit(target_id)

	if Input.is_action_just_pressed("cycle_weapon"):
		var idx := GameState.WEAPON_ORDER.find(active_weapon)
		active_weapon = GameState.WEAPON_ORDER[(idx + 1) % GameState.WEAPON_ORDER.size()]

	var move_dir := Input.get_axis("move_left", "move_right")
	if move_dir != 0.0 and dash_timer <= 0.0 and hurt_timer <= 0.0:
		facing = 1 if move_dir > 0.0 else -1

	if Input.is_action_pressed("move_down") and is_on_floor() and drop_timer <= 0.0:
		drop_timer = 0.22
		set_collision_mask_value(5, false)
		global_position.y += 1.5

	if Input.is_action_just_pressed("jump") and not Input.is_action_pressed("move_down"):
		jump_buffer = 0.12

	if Input.is_action_just_pressed("dash") and dash_cooldown <= 0.0 and stamina >= GameState.DASH_STAMINA_COST and hurt_timer <= 0.0:
		dash_timer = 0.16
		invuln_timer = maxf(invuln_timer, 0.22)
		dash_cooldown = 0.55
		stamina -= GameState.DASH_STAMINA_COST
		dash_dir = (1 if move_dir > 0.0 else -1) if move_dir != 0.0 else facing
		facing = dash_dir
		velocity = Vector2(float(dash_dir) * float(def["dash_speed"]), 0.0)
		Sfx.play_dash()

	if dash_timer > 0.0:
		dash_timer -= delta
		velocity = Vector2(float(dash_dir) * float(def["dash_speed"]), 0.0)
	else:
		if hurt_timer <= 0.0:
			var speed: float = float(def["move_speed"])
			var accel := 1850.0 if is_on_floor() else 1250.0
			var decel := 1700.0 if is_on_floor() else 420.0
			if move_dir != 0.0:
				velocity.x = move_toward(velocity.x, move_dir * speed, accel * delta)
			else:
				velocity.x = move_toward(velocity.x, 0.0, decel * delta)

		if jump_buffer > 0.0 and hurt_timer <= 0.0:
			if is_on_floor() or coyote_timer > 0.0:
				velocity.y = float(def["jump_vel"])
				coyote_timer = 0.0
				jumps_left = 1
				jump_buffer = 0.0
				Sfx.play_jump(false)
			elif jumps_left > 0:
				velocity.y = float(def["air_jump_vel"])
				jumps_left -= 1
				jump_buffer = 0.0
				Sfx.play_jump(true)

		if not Input.is_action_pressed("jump") and velocity.y < -110.0:
			velocity.y *= 0.88

		velocity.y = minf(GameState.MAX_FALL_SPEED, velocity.y + GameState.GRAVITY * delta)

	# Combo de peixeira (3 golpes + lançamento aéreo)
	if Input.is_action_just_pressed("melee") and melee_cooldown <= 0.0 and hurt_timer <= 0.0:
		combo_step = (combo_step % 3) + 1
		combo_reset = 0.52
		melee_timer = 0.16
		melee_cooldown = 0.28 if combo_step == 3 else 0.17
		var is_launcher := combo_step == 3 or Input.is_action_pressed("move_up")
		velocity.x += float(facing) * (90.0 if combo_step == 3 else 48.0)
		if is_launcher and not is_on_floor():
			velocity.y = minf(velocity.y, -135.0)
		var hb_w := 34.0 if combo_step == 3 else 28.0
		var hb_h := 32.0 if is_launcher else 24.0
		var hb_x := global_position.x + 2.0 if facing == 1 else global_position.x - 2.0 - hb_w
		var hb_y := global_position.y - (32.0 if is_launcher else 25.0)
		var mult := 1.45 if combo_step == 3 else (1.15 if combo_step == 2 else 1.0)
		var dmg := int(round(float(def["melee_dmg"]) * mult))
		var kb_y := -245.0 * float(def["juggle_mult"]) if is_launcher else -72.0
		var kb_x := float(facing) * float(def["melee_kb"]) * (1.15 if combo_step == 3 else 0.65)
		Sfx.play_slash(combo_step)
		melee_attacked.emit(
			Rect2(hb_x, hb_y, hb_w, hb_h),
			dmg,
			Vector2(kb_x, kb_y),
			0.42 if is_launcher else 0.24,
			combo_step,
			is_launcher,
			0.055 if is_launcher else 0.032,
			4.2 if is_launcher else 2.2
		)

	# Arremessar arma manualmente
	if Input.is_action_just_pressed("throw_weapon") and hurt_timer <= 0.0:
		var dir := Vector2(float(facing), -0.8 if Input.is_action_pressed("move_up") else -0.15)
		threw_weapon.emit(active_weapon, global_position + Vector2(0, -14), dir)
		if int(ammo.get(active_weapon, 0)) > 0:
			ammo[active_weapon] = maxi(0, int(ammo[active_weapon]) - 1)
		fire_cooldown = 0.25
		Sfx.play_throw()

	# Atirar (se munição zera, arremessa a arma automaticamente!)
	if Input.is_action_just_pressed("shoot") and fire_cooldown <= 0.0 and hurt_timer <= 0.0:
		var w_def: Dictionary = GameState.WEAPONS[active_weapon]
		var cur_ammo := int(ammo.get(active_weapon, 0))
		if cur_ammo <= 0:
			threw_weapon.emit(active_weapon, global_position + Vector2(0, -14), Vector2(float(facing), -0.2))
			fire_cooldown = 0.32
			Sfx.play_throw()
		else:
			ammo[active_weapon] = cur_ammo - 1
			var cd := float(w_def["cooldown"])
			if bool(def["dual_shot"]) and active_weapon == "garrucha":
				cd *= 0.72
			fire_cooldown = cd
			var aim := Vector2(float(facing), 0.0)
			if Input.is_action_pressed("move_down") and not is_on_floor() and active_weapon == "bacamarte":
				aim = Vector2(float(facing) * 0.25, 0.96)
			elif Input.is_action_pressed("move_up") and move_dir == 0.0:
				aim = Vector2(float(facing) * 0.35, -0.92)
			Sfx.play_shoot(active_weapon)
			fired_weapon.emit(
				active_weapon,
				global_position + Vector2(float(facing) * 9.0, -15.0),
				aim,
				bool(def["dual_shot"]) and active_weapon == "garrucha"
			)
			# Recuo físico real (impulso aéreo da Dadá com bacamarte!)
			var recoil := float(w_def["recoil"]) * float(def["recoil_boost"])
			if recoil > 0.0:
				velocity.x -= aim.x * recoil * (1.15 if active_weapon == "bacamarte" else 0.75)
				if not is_on_floor() and absf(aim.y) > 0.2:
					velocity.y = clampf(velocity.y - aim.y * recoil * 1.15, -320.0, 320.0)
				elif active_weapon == "bacamarte" and not is_on_floor():
					velocity.y = minf(velocity.y, -95.0)

	move_and_slide()
	global_position.x = clampf(global_position.x, 10.0, world_width - 10.0)
	if is_on_floor():
		coyote_timer = 0.11
		jumps_left = 2

	queue_redraw()

func _draw() -> void:
	var def := get_def()
	var flash := flash_timer > 0.0
	var bob := 0.0
	if is_on_floor() and absf(velocity.x) > 18.0:
		bob = -absf(sin(anim_time * 16.0)) * 2.0
	var f := float(facing)
	var white := Color("#fff7d6")

	# Lenço
	draw_rect(Rect2(-10.0 * f - 4.0, -18.0 + bob, 8.0, 3.0), white if flash else def["scarf"])
	# Botas
	draw_rect(Rect2(-5.0, -7.0 + bob, 4.0, 7.0), white if flash else Color("#2d1a0f"))
	draw_rect(Rect2(1.0, -7.0 + bob, 4.0, 7.0), white if flash else Color("#2d1a0f"))
	# Corpo / gibão
	draw_rect(Rect2(-6.0, -19.0 + bob, 12.0, 13.0), Color("#1a110b"))
	draw_rect(Rect2(-5.0, -18.0 + bob, 10.0, 11.0), white if flash else def["outfit"])
	if not flash:
		draw_rect(Rect2(-4.0, -17.0 + bob, 2.0, 2.0), def["badge"])
		draw_rect(Rect2(-1.0, -14.0 + bob, 2.0, 2.0), def["badge"])
		draw_rect(Rect2(2.0, -11.0 + bob, 2.0, 2.0), def["badge"])
	# Cabeça
	draw_rect(Rect2(-5.0, -26.0 + bob, 10.0, 8.0), Color("#1a110b"))
	draw_rect(Rect2(-4.0, -25.0 + bob, 8.0, 6.0), white if flash else def["skin"])
	if not flash:
		draw_rect(Rect2(1.0 if facing == 1 else -3.0, -23.0 + bob, 2.0, 2.0), Color("#1a110b"))
	# Chapéu de meia-lua
	draw_rect(Rect2(-10.0, -28.0 + bob, 20.0, 5.0), Color("#1a110b"))
	draw_rect(Rect2(-9.0, -27.0 + bob, 18.0, 3.0), white if flash else def["hat"])
	draw_rect(Rect2(-7.0, -31.0 + bob, 14.0, 4.0), white if flash else def["hat"])
	draw_rect(Rect2(-4.0, -34.0 + bob, 8.0, 3.0), white if flash else def["hat"])
	if not flash:
		draw_rect(Rect2(-2.0, -32.0 + bob, 4.0, 4.0), def["hat_trim"])
		draw_rect(Rect2(-1.0, -31.0 + bob, 2.0, 2.0), white)
	# Arma ou peixeira
	if melee_timer > 0.0:
		var bx := 6.0 if facing == 1 else -18.0
		draw_rect(Rect2(bx, -15.0 + bob, 12.0, 3.0), Color("#dce4e8"))
		draw_rect(Rect2(bx, -15.0 + bob, 12.0, 1.0), Color.WHITE)
	else:
		var wx := 5.0 if facing == 1 else -13.0
		var w_col: Color = GameState.WEAPONS[active_weapon]["color"]
		draw_rect(Rect2(wx, -15.0 + bob, 8.0, 3.0), white if flash else w_col)

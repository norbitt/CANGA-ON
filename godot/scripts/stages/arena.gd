extends Node2D
## Orquestrador principal da arena de combate no Godot 4.

var stage: Dictionary = {}
var world_width: float = 720.0
var world_height: float = 310.0
var death_y: float = 360.0

var player: CangacoPlayer
var cam: Camera2D
var hud: CanvasLayer
var world_layer: Node2D
var enemies: Array[CangacoEnemy] = []
var boss: CangacoBoss = null
var projectiles: Array[CangacoProjectile] = []
var thrown_items: Array[ThrownWeapon] = []
var props: Array[StageProp] = []
var pickups: Array[PickupItem] = []

var particles: Array[Dictionary] = []
var slashes: Array[Dictionary] = []
var float_texts: Array[Dictionary] = []

var wave_index: int = 0
var wave_delay: float = 0.5
var boss_spawned: bool = false
var boss_alert_timer: float = 0.0
var stage_banner_timer: float = 2.0
var hitstop_timer: float = 0.0
var shake_timer: float = 0.0
var shake_intensity: float = 0.0
var paused: bool = false
var ended: bool = false
var time_elapsed: float = 0.0

func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	var stages := StageData.get_stages()
	var idx := clampi(GameState.selected_stage, 0, stages.size() - 1)
	stage = stages[idx]
	world_width = float(stage["width"])
	world_height = float(stage["height"])
	death_y = float(stage["death_y"])

	world_layer = Node2D.new()
	world_layer.process_mode = Node.PROCESS_MODE_PAUSABLE
	add_child(world_layer)

	_build_platforms()
	_spawn_props()
	_spawn_player()

	cam = Camera2D.new()
	cam.limit_left = 0
	cam.limit_top = 0
	cam.limit_right = int(world_width)
	cam.limit_bottom = int(world_height)
	cam.position_smoothing_enabled = true
	cam.position_smoothing_speed = 7.0
	cam.global_position = player.global_position
	add_child(cam)

	hud = preload("res://scripts/ui/hud.gd").new()
	hud.setup(self)
	add_child(hud)

func _build_platforms() -> void:
	var plats: Array = stage["platforms"]
	for p in plats:
		var r: Rect2 = p["rect"]
		var one_way: bool = bool(p["one_way"])
		var body := StaticBody2D.new()
		body.collision_layer = 16 if one_way else 1
		body.collision_mask = 0
		var col := CollisionShape2D.new()
		var shape := RectangleShape2D.new()
		shape.size = r.size
		col.shape = shape
		col.position = r.position + r.size * 0.5
		col.one_way_collision = one_way
		body.add_child(col)
		world_layer.add_child(body)

func _spawn_props() -> void:
	var list: Array = stage["props"]
	for pd in list:
		var prop := StageProp.new()
		prop.kind = String(pd["kind"])
		prop.global_position = pd["pos"]
		prop.prop_broken.connect(_on_prop_broken)
		prop.barrel_exploded.connect(_on_barrel_exploded)
		world_layer.add_child(prop)
		props.append(prop)

func _spawn_player() -> void:
	player = CangacoPlayer.new()
	player.global_position = stage["spawn"]
	player.world_width = world_width
	player.melee_attacked.connect(_on_player_melee)
	player.fired_weapon.connect(_on_player_fired)
	player.threw_weapon.connect(_on_player_threw)
	player.hero_switched.connect(_on_hero_switched)
	player.player_died.connect(_on_player_died)
	world_layer.add_child(player)

func _spawn_wave(idx: int) -> void:
	var waves: Array = stage["waves"]
	if idx >= waves.size():
		return
	var wave: Array = waves[idx]
	for ed in wave:
		var e := CangacoEnemy.new()
		e.kind = String(ed["kind"])
		e.global_position = ed["pos"]
		e.target = player
		e.world_width = world_width
		e.death_y = death_y
		e.enemy_melee.connect(_on_enemy_melee)
		e.enemy_shot.connect(_on_enemy_shot)
		e.enemy_died.connect(_on_enemy_died)
		world_layer.add_child(e)
		enemies.append(e)
		_spawn_burst(e.global_position, 6, Color("#f2dfb3"), 40.0, 95.0)

func _spawn_boss() -> void:
	var bd: Dictionary = stage["boss"]
	boss = CangacoBoss.new()
	boss.boss_id = String(bd["id"])
	boss.boss_name = String(bd["name"])
	boss.boss_title = String(bd["title"])
	boss.max_hp = int(bd["max_hp"])
	boss.global_position = bd["pos"]
	boss.target = player
	boss.world_width = world_width
	boss.death_y = death_y
	boss.boss_melee.connect(_on_boss_melee)
	boss.boss_shot.connect(_on_boss_shot)
	boss.boss_defeated.connect(_on_boss_defeated)
	world_layer.add_child(boss)
	boss_spawned = true
	boss_alert_timer = 2.2
	Sfx.play_boss_alert()
	_shake(6.0, 0.35)

func _process(delta: float) -> void:
	time_elapsed += delta
	if Input.is_action_just_pressed("mute_audio"):
		Sfx.toggle_mute()
	if Input.is_action_just_pressed("pause_game") and not ended:
		toggle_pause()

	if ended:
		if GameState.result_mode == "stage_clear" and Input.is_key_pressed(KEY_ENTER):
			next_stage()
		return

	if paused:
		return

	if hitstop_timer > 0.0:
		hitstop_timer -= delta
		get_tree().paused = true
		if hitstop_timer <= 0.0 and not paused:
			get_tree().paused = false
		return

	GameState.tick_style(delta)
	stage_banner_timer = maxf(0.0, stage_banner_timer - delta)
	boss_alert_timer = maxf(0.0, boss_alert_timer - delta)

	# Câmera e screen shake
	cam.global_position = player.global_position + Vector2(float(player.facing) * 28.0, -24.0)
	if shake_timer > 0.0:
		shake_timer = maxf(0.0, shake_timer - delta)
		cam.offset = Vector2(randf_range(-shake_intensity, shake_intensity), randf_range(-shake_intensity, shake_intensity))
	else:
		cam.offset = Vector2.ZERO

	# Queda no abismo do jogador (ex.: Raso da Catarina)
	if player.global_position.y > death_y:
		player.hp = maxi(0, player.hp - 26)
		GameState.add_style_penalty(150.0)
		Sfx.play_hit(true)
		_shake(6.0, 0.25)
		if player.hp <= 0:
			_on_player_died()
			return
		player.global_position = stage["spawn"] + Vector2(0, -30)
		player.velocity = Vector2.ZERO
		player.invuln_timer = 1.4
		_float_text(player.global_position + Vector2(0, -30), "ABISMO -26!", Color("#ff6b4a"))

	# Ondas e spawn do chefe
	enemies = enemies.filter(func(e): return is_instance_valid(e) and not e.dead)
	if enemies.is_empty() and not boss_spawned:
		var waves: Array = stage["waves"]
		if wave_index < waves.size():
			wave_delay -= delta
			if wave_delay <= 0.0:
				_spawn_wave(wave_index)
				wave_index += 1
				wave_delay = 0.9
		else:
			_spawn_boss()

	_update_collisions()
	_update_fx(delta)
	queue_redraw()

func toggle_pause() -> void:
	paused = not paused
	get_tree().paused = paused

func restart_stage() -> void:
	get_tree().paused = false
	get_tree().reload_current_scene()

func next_stage() -> void:
	get_tree().paused = false
	var total := StageData.get_stages().size()
	if GameState.selected_stage + 1 < total:
		GameState.selected_stage += 1
		GameState.result_mode = ""
		get_tree().reload_current_scene()
	else:
		back_to_menu()

func back_to_menu() -> void:
	get_tree().paused = false
	get_tree().change_scene_to_file("res://scenes/main_menu.tscn")

func _shake(intensity: float, dur: float) -> void:
	shake_intensity = maxf(shake_intensity, intensity)
	shake_timer = maxf(shake_timer, dur)

func _hitstop(dur: float) -> void:
	hitstop_timer = maxf(hitstop_timer, dur)

func _spawn_burst(pos: Vector2, count: int, col: Color, spd_min: float, spd_max: float) -> void:
	for _i in range(count):
		var ang := randf() * TAU
		var spd := randf_range(spd_min, spd_max)
		particles.append({
			"pos": pos,
			"vel": Vector2.from_angle(ang) * spd + Vector2(0, -35),
			"life": randf_range(0.22, 0.45),
			"color": col,
			"size": randf_range(2.0, 3.5),
		})

func _float_text(pos: Vector2, txt: String, col: Color) -> void:
	float_texts.append({"pos": pos, "text": txt, "color": col, "life": 0.72})

func _on_hero_switched(id: String) -> void:
	var def: Dictionary = GameState.ROSTER[id]
	_spawn_burst(player.global_position + Vector2(0, -14), 10, def["badge"], 40.0, 120.0)
	_float_text(player.global_position + Vector2(0, -34), String(def["name"]).to_upper(), def["badge"])

func _on_player_melee(hb: Rect2, dmg: int, kb: Vector2, stun: float, step: int, is_launcher: bool, hs: float, sh: float) -> void:
	var def := player.get_def()
	slashes.append({
		"pos": player.global_position + Vector2(0, -14),
		"facing": player.facing,
		"step": step,
		"color": def["badge"],
		"life": 0.14,
		"launcher": is_launcher,
	})
	var landed := false
	for e in enemies:
		if not is_instance_valid(e) or e.dead:
			continue
		if hb.intersects(e.get_body_rect()):
			var airborne := not e.is_on_floor()
			var final_dmg := int(round(float(dmg) * (1.2 if airborne else 1.0)))
			var final_kb := Vector2(kb.x, minf(kb.y, -165.0) if airborne else kb.y)
			e.take_hit(final_dmg, final_kb, stun)
			GameState.add_style_hit(32.0 if is_launcher else 16.0)
			_spawn_burst(e.global_position + Vector2(0, -14), 7, Color("#f0b842"), 50.0, 150.0)
			_float_text(e.global_position + Vector2(0, -30), ("JUGGLE %d!" % final_dmg) if airborne else str(final_dmg), Color("#fff0a8"))
			landed = true
	if boss != null and is_instance_valid(boss) and not boss.dead and hb.intersects(boss.get_body_rect()):
		boss.take_hit(dmg, kb, stun)
		GameState.add_style_hit(28.0)
		_spawn_burst(boss.global_position + Vector2(0, -20), 8, Color("#fff7d6"), 60.0, 160.0)
		_float_text(boss.global_position + Vector2(0, -42), str(dmg), Color("#fff0a8"))
		landed = true
	for p in props:
		if is_instance_valid(p) and p.alive and hb.intersects(p.get_rect()):
			p.take_damage(dmg)
			landed = true
	if landed:
		Sfx.play_hit(is_launcher)
		_shake(sh, 0.14)
		_hitstop(hs)

func _on_player_fired(weapon_id: String, origin: Vector2, dir: Vector2, is_dual: bool) -> void:
	var w: Dictionary = GameState.WEAPONS[weapon_id]
	var shots := 2 if is_dual else 1
	for s_i in range(shots):
		if weapon_id == "dinamite":
			var d := CangacoProjectile.new()
			d.owner_team = "player"
			d.kind = "dynamite"
			d.global_position = origin
			d.vel = Vector2(dir.x * float(w["speed"]), -190.0 + dir.y * 60.0)
			d.damage = int(w["damage"])
			d.kb = Vector2(float(w["kb_x"]), float(w["kb_y"]))
			d.grav = 540.0
			d.fuse = float(w["fuse"])
			d.radius = float(w["radius"])
			d.life = 2.0
			d.exploded.connect(_trigger_explosion)
			world_layer.add_child(d)
			projectiles.append(d)
		else:
			var pellets := int(w["pellets"])
			var spread := float(w["spread"])
			var base_ang := dir.angle() + (float(s_i) * -0.05)
			for k in range(pellets):
				var off := (randf() - 0.5) * spread if pellets == 1 else ((float(k) / maxf(1.0, float(pellets - 1))) - 0.5) * spread
				var b := CangacoProjectile.new()
				b.owner_team = "player"
				b.kind = "rifle" if weapon_id == "rifle" else ("pellet" if weapon_id == "bacamarte" else "bullet")
				b.global_position = origin + Vector2(0, float(s_i) * 4.0)
				var b_dir := Vector2.from_angle(base_ang + off)
				b.vel = b_dir * float(w["speed"])
				b.damage = int(w["damage"])
				b.kb = Vector2(b_dir.x * float(w["kb_x"]), float(w["kb_y"]))
				b.pierce_left = int(w["pierce"])
				b.color = Color("#fff7d6") if weapon_id == "rifle" else Color("#f0b842")
				world_layer.add_child(b)
				projectiles.append(b)
	_shake(4.0 if weapon_id == "bacamarte" else 2.2, 0.12)

func _on_player_threw(weapon_id: String, origin: Vector2, dir: Vector2) -> void:
	var w: Dictionary = GameState.WEAPONS[weapon_id]
	var tw := ThrownWeapon.new()
	tw.weapon_id = weapon_id
	tw.global_position = origin
	tw.vel = Vector2(dir.x * 265.0, dir.y * 180.0 - 65.0)
	tw.damage = int(w["throw_dmg"])
	tw.stun = float(w["throw_stun"])
	tw.world_width = world_width
	world_layer.add_child(tw)
	thrown_items.append(tw)
	_float_text(origin + Vector2(0, -10), "JOGOU!", Color("#f0b842"))

func _on_enemy_melee(hb: Rect2, dmg: int, kb: Vector2) -> void:
	if hb.intersects(player.get_body_rect()) and player.take_damage(dmg, kb):
		Sfx.play_hit(true)
		_shake(4.0, 0.16)
		GameState.add_style_penalty(95.0)
		_float_text(player.global_position + Vector2(0, -30), "-%d" % dmg, Color("#ff6b4a"))

func _on_enemy_shot(origin: Vector2, vel: Vector2, dmg: int, kb: Vector2, col: Color) -> void:
	var p := CangacoProjectile.new()
	p.owner_team = "enemy"
	p.kind = "bullet"
	p.global_position = origin
	p.vel = vel
	p.damage = dmg
	p.kb = kb
	p.color = col
	p.life = 2.0
	world_layer.add_child(p)
	projectiles.append(p)

func _on_boss_melee(hb: Rect2, dmg: int, kb: Vector2) -> void:
	_on_enemy_melee(hb, dmg, kb)

func _on_boss_shot(origin: Vector2, vel: Vector2, dmg: int, kb: Vector2, col: Color, is_dyn: bool) -> void:
	var p := CangacoProjectile.new()
	p.owner_team = "enemy"
	p.kind = "dynamite" if is_dyn else "bullet"
	p.global_position = origin
	p.vel = vel
	p.damage = dmg
	p.kb = kb
	p.color = col
	p.grav = 540.0 if is_dyn else 0.0
	p.fuse = 1.35
	p.radius = 62.0
	p.life = 2.2
	if is_dyn:
		p.exploded.connect(_trigger_explosion)
	world_layer.add_child(p)
	projectiles.append(p)

func _on_enemy_died(e: CangacoEnemy, fell: bool) -> void:
	GameState.total_kills += 1
	GameState.add_style_hit(65.0 if fell else 42.0, false)
	if fell:
		_float_text(player.global_position + Vector2(0, -40), "QUEDA LETAL!", Color("#fff0a8"))
	else:
		_spawn_burst(e.global_position + Vector2(0, -14), 12, Color("#f0b842"), 45.0, 160.0)
		if randf() < 0.62:
			_spawn_random_pickup(e.global_position + Vector2(0, -10))

func _on_prop_broken(pos: Vector2) -> void:
	_spawn_burst(pos, 8, Color("#b57b3c"), 45.0, 140.0)
	_spawn_random_pickup(pos)

func _on_barrel_exploded(pos: Vector2, radius: float, dmg: int) -> void:
	_trigger_explosion(pos, radius, dmg, "world", Vector2(240, -210))

func _spawn_random_pickup(pos: Vector2) -> void:
	var pk := PickupItem.new()
	pk.global_position = pos
	var r := randf()
	if r < 0.28:
		pk.kind = "rapadura"
	elif r < 0.52:
		pk.kind = "cantil"
	elif r < 0.74:
		pk.kind = "estrela"
	else:
		pk.kind = "weapon"
		pk.weapon_id = GameState.WEAPON_ORDER[randi() % GameState.WEAPON_ORDER.size()]
	world_layer.add_child(pk)
	pickups.append(pk)

func _trigger_explosion(pos: Vector2, radius: float, dmg: int, owner_team: String, kb: Vector2) -> void:
	Sfx.play_explosion()
	_shake(7.5, 0.28)
	_hitstop(0.055)
	_spawn_burst(pos, 22, Color("#ff7d2e"), 60.0, 210.0)
	_spawn_burst(pos, 10, Color("#fff7d6"), 40.0, 130.0)

	for e in enemies:
		if not is_instance_valid(e) or e.dead:
			continue
		var d := e.global_position.distance_to(pos)
		if d <= radius:
			var ratio := 1.0 - d / (radius * 1.25)
			var dir_x := 1.0 if e.global_position.x >= pos.x else -1.0
			e.take_hit(int(round(float(dmg) * ratio)), Vector2(dir_x * kb.x * ratio, kb.y * ratio), 0.55)
			GameState.add_style_hit(28.0)

	if boss != null and is_instance_valid(boss) and not boss.dead:
		var db := boss.global_position.distance_to(pos)
		if db <= radius:
			var ratio := 1.0 - db / (radius * 1.3)
			var dir_x := 1.0 if boss.global_position.x >= pos.x else -1.0
			var dealt := int(round(float(dmg) * ratio * (0.45 if owner_team == "enemy" else 1.0)))
			boss.take_hit(dealt, Vector2(dir_x * kb.x * 0.7, kb.y * 0.65), 0.4)

	var dp := player.global_position.distance_to(pos)
	if dp <= radius * 0.85:
		var dir_x := 1.0 if player.global_position.x >= pos.x else -1.0
		var pdmg := 8 if owner_team == "player" else 18
		if player.take_damage(pdmg, Vector2(dir_x * 185.0, -175.0)):
			GameState.add_style_penalty(75.0)

	# Reação em cadeia nos barris vizinhos!
	for p in props:
		if is_instance_valid(p) and p.alive and p.global_position.distance_to(pos) <= radius + 12.0:
			if p.kind == "barrel":
				p.prime()
			else:
				p.take_damage(30)

func _update_collisions() -> void:
	# Projéteis
	projectiles = projectiles.filter(func(p): return is_instance_valid(p) and p.alive)
	for p in projectiles:
		if p.kind == "dynamite":
			continue
		var pr := p.get_rect()
		if p.owner_team == "player":
			for e in enemies:
				if not is_instance_valid(e) or e.dead or p.hit_ids.has(e.get_instance_id()):
					continue
				if pr.intersects(e.get_body_rect()):
					p.hit_ids[e.get_instance_id()] = true
					e.take_hit(p.damage, p.kb, 0.28)
					Sfx.play_hit(p.kind == "rifle")
					GameState.add_style_hit(24.0 if p.kind == "rifle" else 14.0)
					if p.pierce_left > 0:
						p.pierce_left -= 1
					else:
						p.alive = false
						p.queue_free()
						break
			if p.alive and boss != null and is_instance_valid(boss) and not boss.dead and not p.hit_ids.has(boss.get_instance_id()):
				if pr.intersects(boss.get_body_rect()):
					p.hit_ids[boss.get_instance_id()] = true
					boss.take_hit(p.damage, p.kb, 0.2)
					Sfx.play_hit(p.kind == "rifle")
					GameState.add_style_hit(16.0)
					if p.pierce_left > 0:
						p.pierce_left -= 1
					else:
						p.alive = false
						p.queue_free()
			if p.alive:
				for prop in props:
					if is_instance_valid(prop) and prop.alive and pr.intersects(prop.get_rect()):
						prop.take_damage(p.damage)
						p.alive = false
						p.queue_free()
						break
		else:
			if pr.intersects(player.get_body_rect()):
				if player.take_damage(p.damage, p.kb):
					Sfx.play_hit(true)
					_shake(4.0, 0.16)
					GameState.add_style_penalty(100.0)
				p.alive = false
				p.queue_free()

	# Armas arremessadas (atordoam!)
	thrown_items = thrown_items.filter(func(t): return is_instance_valid(t) and t.alive)
	for tw in thrown_items:
		var tr := tw.get_rect()
		for e in enemies:
			if not is_instance_valid(e) or e.dead or tw.hit_ids.has(e.get_instance_id()):
				continue
			if tr.intersects(e.get_body_rect()):
				tw.hit_ids[e.get_instance_id()] = true
				e.take_hit(tw.damage, Vector2(signf(tw.vel.x) * 120.0, -145.0), tw.stun)
				Sfx.play_hit(true)
				GameState.add_style_hit(30.0)
				_float_text(e.global_position + Vector2(0, -34), "ATORDOADO!", Color("#fff0a8"))
				tw.vel.x *= -0.45
				tw.bounces -= 1
		if boss != null and is_instance_valid(boss) and not boss.dead and not tw.hit_ids.has(boss.get_instance_id()):
			if tr.intersects(boss.get_body_rect()):
				tw.hit_ids[boss.get_instance_id()] = true
				boss.take_hit(tw.damage, Vector2(signf(tw.vel.x) * 110.0, -110.0), tw.stun)
				Sfx.play_hit(true)
				GameState.add_style_hit(35.0)
				tw.alive = false
				tw.queue_free()

	# Pickups
	pickups = pickups.filter(func(pk): return is_instance_valid(pk))
	var prect := player.get_body_rect()
	for pk in pickups:
		if prect.intersects(pk.get_rect()):
			Sfx.play_pickup(pk.kind)
			if pk.kind == "rapadura":
				player.heal(32)
				_float_text(pk.global_position + Vector2(0, -10), "+32 RAPADURA", Color("#e0a243"))
			elif pk.kind == "cantil":
				player.restore_stamina(100.0)
				_float_text(pk.global_position + Vector2(0, -10), "FÔLEGO CHEIO!", Color("#9ad1f0"))
			elif pk.kind == "estrela":
				GameState.add_style_hit(115.0, false)
				_float_text(pk.global_position + Vector2(0, -10), "ESTRELA DE COURO!", Color("#fff0a8"))
			else:
				player.refill_weapon(pk.weapon_id)
				_float_text(pk.global_position + Vector2(0, -10), String(GameState.WEAPONS[pk.weapon_id]["name"]).to_upper(), Color("#f0b842"))
			pk.queue_free()

func _update_fx(delta: float) -> void:
	for i in range(particles.size() - 1, -1, -1):
		var pt: Dictionary = particles[i]
		pt["life"] = float(pt["life"]) - delta
		if float(pt["life"]) <= 0.0:
			particles.remove_at(i)
		else:
			pt["vel"] = Vector2(pt["vel"]) + Vector2(0, 280.0 * delta)
			pt["pos"] = Vector2(pt["pos"]) + Vector2(pt["vel"]) * delta

	for i in range(slashes.size() - 1, -1, -1):
		slashes[i]["life"] = float(slashes[i]["life"]) - delta
		if float(slashes[i]["life"]) <= 0.0:
			slashes.remove_at(i)

	for i in range(float_texts.size() - 1, -1, -1):
		float_texts[i]["life"] = float(float_texts[i]["life"]) - delta
		float_texts[i]["pos"] = Vector2(float_texts[i]["pos"]) + Vector2(0, -34.0 * delta)
		if float(float_texts[i]["life"]) <= 0.0:
			float_texts.remove_at(i)

func _on_boss_defeated() -> void:
	if ended:
		return
	ended = true
	GameState.total_kills += 1
	GameState.add_style_hit(250.0, false)
	_spawn_burst(boss.global_position + Vector2(0, -20), 28, Color("#fff0a8"), 65.0, 230.0)
	Sfx.play_explosion()
	var total := StageData.get_stages().size()
	GameState.result_mode = "victory" if GameState.selected_stage + 1 >= total else "stage_clear"
	if GameState.result_mode == "victory":
		Sfx.play_victory()
	else:
		Sfx.play_stage_clear()
	get_tree().paused = true

func _on_player_died() -> void:
	if ended:
		return
	ended = true
	GameState.result_mode = "defeat"
	Sfx.play_defeat()
	get_tree().paused = true

func _draw() -> void:
	# Céu e horizonte estilo xilogravura
	draw_rect(Rect2(0, 0, world_width, world_height * 0.45), stage["sky_top"])
	draw_rect(Rect2(0, world_height * 0.45, world_width, world_height * 0.30), stage["sky_mid"])
	draw_rect(Rect2(0, world_height * 0.75, world_width, world_height * 0.25), stage["sky_bottom"])
	draw_circle(Vector2(world_width * 0.65, 90.0), 34.0, stage["sun"])
	# Mesas do sertão
	draw_rect(Rect2(40, 140, 140, 180), stage["far_mesa"])
	draw_rect(Rect2(290, 118, 180, 200), stage["far_mesa"])
	draw_rect(Rect2(540, 146, 150, 174), stage["mid_mesa"])

	# Estrelas na fase noturna
	if bool(stage["stars"]):
		for i in range(36):
			var sx := float((i * 97) % int(world_width))
			var sy := float((i * 41) % 120)
			draw_rect(Rect2(sx, sy, 2, 2), Color("#f2dfb3"))

	# Plataformas
	for p in stage["platforms"]:
		var r: Rect2 = p["rect"]
		var mat: String = p["mat"]
		var col := Color("#5a321d") if mat == "taipa" else (Color("#362d28") if mat == "stone" else Color("#754624"))
		var top_col := Color("#e0a94d") if mat == "taipa" else (Color("#9c8b79") if mat == "stone" else Color("#c9a362"))
		draw_rect(r, col)
		draw_rect(Rect2(r.position, Vector2(r.size.x, 3)), top_col)
		draw_rect(r, Color("#1a110b"), false, 1.0)

	# Arcos de peixeira
	for s in slashes:
		var pos: Vector2 = s["pos"]
		var f: float = float(s["facing"])
		var r := 24.0 if bool(s["launcher"]) else 19.0
		draw_arc(pos + Vector2(f * 6.0, 0), r, -1.0 if f > 0 else PI - 0.8, 0.9 if f > 0 else PI + 1.0, 12, s["color"], 3.0)

	# Partículas
	for pt in particles:
		var sz := float(pt["size"])
		draw_rect(Rect2(Vector2(pt["pos"]) - Vector2(sz * 0.5, sz * 0.5), Vector2(sz, sz)), pt["color"])

	# Textos flutuantes
	var font := ThemeDB.fallback_font
	for ft in float_texts:
		draw_string(font, Vector2(ft["pos"]), String(ft["text"]), HORIZONTAL_ALIGNMENT_CENTER, -1, 8, ft["color"])

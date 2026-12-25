extends CanvasLayer
## HUD em xilogravura/cordel + overlays de pausa, vitória, fase concluída e derrota.

var arena: Node2D
var _overlay: Control
var _draw_node: Control

func setup(p_arena: Node2D) -> void:
	arena = p_arena
	process_mode = Node.PROCESS_MODE_ALWAYS

func _ready() -> void:
	_draw_node = Control.new()
	_draw_node.set_anchors_preset(Control.PRESET_FULL_RECT)
	_draw_node.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_draw_node.draw.connect(_on_hud_draw)
	add_child(_draw_node)

	_overlay = Control.new()
	_overlay.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(_overlay)

func _process(_delta: float) -> void:
	if _draw_node != null:
		_draw_node.queue_redraw()
	_sync_overlay()

var _last_overlay_state: String = ""

func _sync_overlay() -> void:
	var state := "playing"
	if arena.ended:
		state = GameState.result_mode
	elif arena.paused:
		state = "paused"
	if state == _last_overlay_state:
		return
	_last_overlay_state = state
	for c in _overlay.get_children():
		c.queue_free()
	if state == "playing":
		return

	var bg := ColorRect.new()
	bg.color = Color(0.08, 0.05, 0.03, 0.78)
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	_overlay.add_child(bg)

	var box := VBoxContainer.new()
	box.set_anchors_preset(Control.PRESET_CENTER)
	box.offset_left = -120.0
	box.offset_top = -70.0
	box.offset_right = 120.0
	box.offset_bottom = 70.0
	box.alignment = BoxContainer.ALIGNMENT_CENTER
	box.add_theme_constant_override("separation", 6)
	_overlay.add_child(box)

	var title := Label.new()
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_color_override("font_color", Color("#f0b842"))
	if state == "paused":
		title.text = "PAUSA"
	elif state == "stage_clear":
		title.text = "FASE CONCLUÍDA!"
	elif state == "victory":
		title.text = "VITÓRIA NO SERTÃO!"
	else:
		title.text = "CAIU NO SERTÃO"
	box.add_child(title)

	var info := Label.new()
	info.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	info.add_theme_color_override("font_color", Color("#f2dfb3"))
	info.text = "PTS: %d  |  COMBO: %d  |  ABATES: %d" % [GameState.total_score, GameState.max_combo, GameState.total_kills]
	box.add_child(info)

	if state == "paused":
		_add_btn(box, "CONTINUAR", func(): arena.toggle_pause())
		_add_btn(box, "REINICIAR FASE", func(): arena.restart_stage())
		_add_btn(box, "MENU PRINCIPAL", func(): arena.back_to_menu())
	elif state == "stage_clear":
		_add_btn(box, "PRÓXIMA FASE", func(): arena.next_stage())
		_add_btn(box, "MENU PRINCIPAL", func(): arena.back_to_menu())
	elif state == "victory":
		_add_btn(box, "JOGAR NOVAMENTE", func(): arena.back_to_menu())
	else:
		_add_btn(box, "TENTAR NOVAMENTE", func(): arena.restart_stage())
		_add_btn(box, "TROCAR HERÓI", func(): arena.back_to_menu())

func _add_btn(parent: Node, label_text: String, cb: Callable) -> void:
	var btn := Button.new()
	btn.text = label_text
	btn.pressed.connect(cb)
	parent.add_child(btn)

func _on_hud_draw() -> void:
	if arena == null or arena.player == null:
		return
	var p: CangacoPlayer = arena.player
	var font := ThemeDB.fallback_font
	var def := p.get_def()
	var w_def: Dictionary = GameState.WEAPONS[p.active_weapon]
	var cur_ammo := int(p.ammo.get(p.active_weapon, 0))

	# Painel Esquerdo: HP, Cantil, Arma
	_draw_node.draw_rect(Rect2(6, 6, 152, 40), Color(0.10, 0.07, 0.04, 0.85))
	_draw_node.draw_rect(Rect2(6, 6, 152, 40), Color("#c98932"), false, 1.0)
	_draw_node.draw_string(font, Vector2(12, 16), String(def["name"]).to_upper(), HORIZONTAL_ALIGNMENT_LEFT, -1, 8, Color("#f2dfb3"))
	var hp_ratio := clampf(float(p.hp) / maxf(1.0, float(p.max_hp)), 0.0, 1.0)
	_draw_node.draw_rect(Rect2(12, 19, 138, 7), Color("#1f120b"))
	_draw_node.draw_rect(Rect2(13, 20, 136.0 * hp_ratio, 5), Color("#c93a26"))
	var st_ratio := clampf(p.stamina / GameState.MAX_STAMINA, 0.0, 1.0)
	_draw_node.draw_rect(Rect2(12, 28, 90, 4), Color("#141d26"))
	_draw_node.draw_rect(Rect2(13, 29, 88.0 * st_ratio, 2), Color("#4c96bd"))
	var ammo_txt := "%s: %d/%d [Q]" % [w_def["short"], cur_ammo, int(w_def["max_ammo"])] if cur_ammo > 0 else "%s: JOGAR!" % w_def["short"]
	_draw_node.draw_string(font, Vector2(12, 42), ammo_txt, HORIZONTAL_ALIGNMENT_LEFT, -1, 8, Color("#f0b842"))

	# Painel Central: Fase
	_draw_node.draw_rect(Rect2(174, 6, 132, 22), Color(0.10, 0.07, 0.04, 0.80))
	_draw_node.draw_rect(Rect2(174, 6, 132, 22), Color("#8a542d"), false, 1.0)
	_draw_node.draw_string(font, Vector2(180, 16), "FASE %s · %s" % [arena.stage["code"], arena.stage["name"]], HORIZONTAL_ALIGNMENT_LEFT, -1, 8, Color("#f0b842"))
	var sub := "CHEFE ATIVO" if arena.boss != null else ("ONDA %d/%d" % [mini(arena.wave_index, arena.stage["waves"].size()), arena.stage["waves"].size()])
	_draw_node.draw_string(font, Vector2(215, 25), sub, HORIZONTAL_ALIGNMENT_LEFT, -1, 7, Color("#f2dfb3"))

	# Painel Direito: Rank de Estilo
	var rank := GameState.get_rank()
	var prog := GameState.get_rank_progress()
	_draw_node.draw_rect(Rect2(326, 6, 148, 40), Color(0.10, 0.07, 0.04, 0.86))
	_draw_node.draw_rect(Rect2(326, 6, 148, 40), rank["color"], false, 1.0)
	_draw_node.draw_string(font, Vector2(332, 16), "%s  x%.1f" % [rank["label"], float(rank["mult"])], HORIZONTAL_ALIGNMENT_LEFT, -1, 8, rank["color"])
	_draw_node.draw_rect(Rect2(332, 19, 136, 5), Color("#241710"))
	_draw_node.draw_rect(Rect2(333, 20, 134.0 * prog, 3), rank["color"])
	var combo_txt := ("%d HITS!" % GameState.combo_count) if GameState.combo_count > 0 else "SEM COMBO"
	_draw_node.draw_string(font, Vector2(332, 34), "%s  |  %d" % [combo_txt, GameState.total_score], HORIZONTAL_ALIGNMENT_LEFT, -1, 8, Color("#f2dfb3"))
	_draw_node.draw_string(font, Vector2(332, 43), "[M] %s  [P] PAUSA" % ("MUDO" if Sfx.muted else "SOM"), HORIZONTAL_ALIGNMENT_LEFT, -1, 7, Color("#c9b38c"))

	# Barra do Chefe
	if arena.boss != null and is_instance_valid(arena.boss) and not arena.boss.dead:
		var br := clampf(float(arena.boss.hp) / maxf(1.0, float(arena.boss.max_hp)), 0.0, 1.0)
		_draw_node.draw_rect(Rect2(98, 240, 284, 24), Color(0.10, 0.07, 0.04, 0.90))
		_draw_node.draw_rect(Rect2(98, 240, 284, 24), Color("#ff4d2e") if arena.boss.enraged else Color("#f0b842"), false, 1.0)
		_draw_node.draw_string(font, Vector2(106, 250), arena.boss.boss_name.to_upper(), HORIZONTAL_ALIGNMENT_LEFT, -1, 8, Color("#fff7d6"))
		_draw_node.draw_rect(Rect2(102, 253, 276, 8), Color("#26110e"))
		_draw_node.draw_rect(Rect2(103, 254, 274.0 * br, 6), Color("#a8291e"))

	# Banner de entrada de fase ou alerta de chefe
	if arena.stage_banner_timer > 0.0:
		_draw_node.draw_rect(Rect2(0, 108, 480, 40), Color(0.10, 0.07, 0.04, 0.85))
		_draw_node.draw_string(font, Vector2(118, 128), "FASE %s — %s" % [arena.stage["code"], String(arena.stage["name"]).to_upper()], HORIZONTAL_ALIGNMENT_LEFT, -1, 12, Color("#fff0a8"))
		_draw_node.draw_string(font, Vector2(142, 142), String(arena.stage["subtitle"]).to_upper(), HORIZONTAL_ALIGNMENT_LEFT, -1, 8, Color("#f2dfb3"))
	elif arena.boss_alert_timer > 0.0:
		_draw_node.draw_rect(Rect2(0, 108, 480, 40), Color(0.56, 0.14, 0.11, 0.88))
		_draw_node.draw_string(font, Vector2(150, 133), "ALERTA DE CHEFE!", HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Color("#fff7d6"))

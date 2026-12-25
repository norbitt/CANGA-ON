extends Control
## Menu principal em estilo xilogravura/cordel com seleção de elenco e fase.

var _hero_buttons: Array[Button] = []
var _stage_buttons: Array[Button] = []
var _mute_btn: Button

func _ready() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	_build_ui()
	_refresh_selection()

func _build_ui() -> void:
	var bg := ColorRect.new()
	bg.color = Color("#1a110b")
	bg.set_anchors_preset(Control.PRESET_FULL_RECT)
	add_child(bg)

	var frame := ColorRect.new()
	frame.color = Color("#241710")
	frame.position = Vector2(14, 10)
	frame.size = Vector2(452, 250)
	add_child(frame)

	var root := VBoxContainer.new()
	root.position = Vector2(24, 16)
	root.size = Vector2(432, 238)
	root.add_theme_constant_override("separation", 6)
	add_child(root)

	var sub := Label.new()
	sub.text = "★ XILOGRAVURA DE AÇÃO · SERTÃO 1938 ★"
	sub.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	sub.add_theme_color_override("font_color", Color("#f0b842"))
	sub.add_theme_font_size_override("font_size", 9)
	root.add_child(sub)

	var title := Label.new()
	title.text = "CANGAÇON"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_color_override("font_color", Color("#f2dfb3"))
	title.add_theme_font_size_override("font_size", 26)
	root.add_child(title)

	var hero_row := HBoxContainer.new()
	hero_row.alignment = BoxContainer.ALIGNMENT_CENTER
	hero_row.add_theme_constant_override("separation", 6)
	root.add_child(hero_row)

	for i in range(GameState.ROSTER_ORDER.size()):
		var hid: String = GameState.ROSTER_ORDER[i]
		var def: Dictionary = GameState.ROSTER[hid]
		var btn := Button.new()
		btn.custom_minimum_size = Vector2(102, 54)
		btn.text = "%d. %s\n%s" % [i + 1, def["name"], def["epithet"]]
		btn.add_theme_font_size_override("font_size", 8)
		btn.pressed.connect(func():
			GameState.selected_hero = hid
			Sfx.play_ui()
			_refresh_selection()
		)
		hero_row.add_child(btn)
		_hero_buttons.append(btn)

	var stage_row := HBoxContainer.new()
	stage_row.alignment = BoxContainer.ALIGNMENT_CENTER
	stage_row.add_theme_constant_override("separation", 6)
	root.add_child(stage_row)

	var stages := StageData.get_stages()
	for i in range(stages.size()):
		var st: Dictionary = stages[i]
		var sbtn := Button.new()
		sbtn.custom_minimum_size = Vector2(138, 28)
		sbtn.text = "FASE %s: %s" % [st["code"], st["name"]]
		sbtn.add_theme_font_size_override("font_size", 8)
		var captured_i := i
		sbtn.pressed.connect(func():
			GameState.selected_stage = captured_i
			Sfx.play_ui()
			_refresh_selection()
		)
		stage_row.add_child(sbtn)
		_stage_buttons.append(sbtn)

	var action_row := HBoxContainer.new()
	action_row.alignment = BoxContainer.ALIGNMENT_CENTER
	action_row.add_theme_constant_override("separation", 10)
	root.add_child(action_row)

	var start_btn := Button.new()
	start_btn.custom_minimum_size = Vector2(170, 34)
	start_btn.text = "▶ ENTRAR NA BRIGA"
	start_btn.pressed.connect(func():
		Sfx.play_ui()
		GameState.reset_run(GameState.selected_stage)
		get_tree().change_scene_to_file("res://scenes/arena.tscn")
	)
	action_row.add_child(start_btn)

	_mute_btn = Button.new()
	_mute_btn.custom_minimum_size = Vector2(90, 34)
	_mute_btn.pressed.connect(func():
		Sfx.toggle_mute()
		_refresh_selection()
	)
	action_row.add_child(_mute_btn)

	var hint := Label.new()
	hint.text = "A/D: Mover · Espaço/W: Pulo 2x · S: Descer · J/Z: Peixeira · K/X: Atirar · E/C: Jogar · Q: Arma · Shift: Dash"
	hint.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hint.add_theme_color_override("font_color", Color("#d8bc82"))
	hint.add_theme_font_size_override("font_size", 8)
	root.add_child(hint)

func _refresh_selection() -> void:
	for i in range(_hero_buttons.size()):
		var active := GameState.ROSTER_ORDER[i] == GameState.selected_hero
		_hero_buttons[i].modulate = Color("#fff0a8") if active else Color("#b8a27a")
	for i in range(_stage_buttons.size()):
		var active := i == GameState.selected_stage
		_stage_buttons[i].modulate = Color("#f0b842") if active else Color("#b8a27a")
	if _mute_btn != null:
		_mute_btn.text = "🔇 MUDO" if Sfx.muted else "🔊 SOM ON"

func _draw() -> void:
	draw_rect(Rect2(12, 8, 456, 254), Color("#f0b842"), false, 2.0)

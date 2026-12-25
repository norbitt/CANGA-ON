extends Node
## Estado global, tabelas de elenco/armas/ranks e registro de InputMap.

const VIRTUAL_WIDTH := 480.0
const VIRTUAL_HEIGHT := 270.0
const GRAVITY := 690.0
const MAX_FALL_SPEED := 390.0
const MAX_STAMINA := 100.0
const DASH_STAMINA_COST := 34.0

const ROSTER_ORDER: Array[String] = ["lampiao", "maria_bonita", "corisco", "dada"]
const WEAPON_ORDER: Array[String] = ["garrucha", "bacamarte", "rifle", "dinamite"]

var ROSTER: Dictionary = {
	"lampiao": {
		"id": "lampiao",
		"name": "Lampião",
		"epithet": "O Rei do Cangaço",
		"desc": "Equilibrado. Combo de peixeira com forte juggle aéreo.",
		"max_hp": 115,
		"move_speed": 138.0,
		"jump_vel": -268.0,
		"air_jump_vel": -242.0,
		"dash_speed": 295.0,
		"melee_dmg": 18,
		"melee_kb": 145.0,
		"juggle_mult": 1.25,
		"default_weapon": "garrucha",
		"dual_shot": false,
		"recoil_boost": 1.0,
		"badge": Color("#f0b842"),
		"hat": Color("#6e4020"),
		"hat_trim": Color("#f0b842"),
		"skin": Color("#b87a4e"),
		"outfit": Color("#8c562c"),
		"scarf": Color("#a8291e"),
	},
	"maria_bonita": {
		"id": "maria_bonita",
		"name": "Maria Bonita",
		"epithet": "Rainha do Sertão",
		"desc": "Velocidade e mobilidade aérea. Garrucha dupla veloz.",
		"max_hp": 98,
		"move_speed": 164.0,
		"jump_vel": -286.0,
		"air_jump_vel": -264.0,
		"dash_speed": 335.0,
		"melee_dmg": 14,
		"melee_kb": 115.0,
		"juggle_mult": 1.15,
		"default_weapon": "garrucha",
		"dual_shot": true,
		"recoil_boost": 0.9,
		"badge": Color("#e06642"),
		"hat": Color("#7a4522"),
		"hat_trim": Color("#f2dfb3"),
		"skin": Color("#c4865a"),
		"outfit": Color("#9f3b26"),
		"scarf": Color("#264366"),
	},
	"corisco": {
		"id": "corisco",
		"name": "Corisco",
		"epithet": "O Diabo Louro",
		"desc": "Dano pesado, alto knockback e rifle perfurante.",
		"max_hp": 132,
		"move_speed": 124.0,
		"jump_vel": -258.0,
		"air_jump_vel": -232.0,
		"dash_speed": 270.0,
		"melee_dmg": 24,
		"melee_kb": 215.0,
		"juggle_mult": 1.1,
		"default_weapon": "rifle",
		"dual_shot": false,
		"recoil_boost": 0.85,
		"badge": Color("#d94832"),
		"hat": Color("#5b3318"),
		"hat_trim": Color("#d99e36"),
		"skin": Color("#d49d6a"),
		"outfit": Color("#34475e"),
		"scarf": Color("#b83227"),
	},
	"dada": {
		"id": "dada",
		"name": "Dadá",
		"epithet": "Guardiã do Bacamarte",
		"desc": "Bacamarte com recuo físico real para impulso aéreo.",
		"max_hp": 108,
		"move_speed": 142.0,
		"jump_vel": -272.0,
		"air_jump_vel": -250.0,
		"dash_speed": 305.0,
		"melee_dmg": 16,
		"melee_kb": 160.0,
		"juggle_mult": 1.2,
		"default_weapon": "bacamarte",
		"dual_shot": false,
		"recoil_boost": 1.65,
		"badge": Color("#56a3a6"),
		"hat": Color("#63381c"),
		"hat_trim": Color("#e8c468"),
		"skin": Color("#a96c44"),
		"outfit": Color("#4c6137"),
		"scarf": Color("#c95e2c"),
	},
}

var WEAPONS: Dictionary = {
	"garrucha": {
		"id": "garrucha",
		"name": "Garrucha",
		"short": "GRR",
		"max_ammo": 10,
		"cooldown": 0.24,
		"damage": 14,
		"speed": 370.0,
		"pellets": 1,
		"spread": 0.04,
		"recoil": 45.0,
		"kb_x": 85.0,
		"kb_y": -55.0,
		"pierce": 0,
		"throw_dmg": 16,
		"throw_stun": 1.15,
		"color": Color("#d9b25f"),
	},
	"bacamarte": {
		"id": "bacamarte",
		"name": "Bacamarte",
		"short": "BCM",
		"max_ammo": 6,
		"cooldown": 0.48,
		"damage": 11,
		"speed": 300.0,
		"pellets": 5,
		"spread": 0.34,
		"recoil": 225.0,
		"kb_x": 165.0,
		"kb_y": -130.0,
		"pierce": 0,
		"throw_dmg": 24,
		"throw_stun": 1.45,
		"color": Color("#c97834"),
	},
	"rifle": {
		"id": "rifle",
		"name": "Rifle Papo-Amarelo",
		"short": "RFL",
		"max_ammo": 5,
		"cooldown": 0.46,
		"damage": 34,
		"speed": 490.0,
		"pellets": 1,
		"spread": 0.015,
		"recoil": 135.0,
		"kb_x": 210.0,
		"kb_y": -90.0,
		"pierce": 3,
		"throw_dmg": 22,
		"throw_stun": 1.35,
		"color": Color("#a8b3ba"),
	},
	"dinamite": {
		"id": "dinamite",
		"name": "Dinamite",
		"short": "DNM",
		"max_ammo": 3,
		"cooldown": 0.62,
		"damage": 60,
		"speed": 215.0,
		"pellets": 1,
		"spread": 0.0,
		"recoil": 20.0,
		"kb_x": 255.0,
		"kb_y": -225.0,
		"pierce": 0,
		"throw_dmg": 20,
		"throw_stun": 1.1,
		"radius": 68.0,
		"fuse": 1.25,
		"color": Color("#cc3a26"),
	},
}

var RANKS: Array[Dictionary] = [
	{"id": "fraco", "label": "FRACO", "min": 0.0, "mult": 1.0, "color": Color("#b8a27a")},
	{"id": "valente", "label": "VALENTE", "min": 180.0, "mult": 1.5, "color": Color("#f0b842")},
	{"id": "cabra_macho", "label": "CABRA MACHO", "min": 460.0, "mult": 2.0, "color": Color("#e86a33")},
	{"id": "rei_do_sertao", "label": "REI DO SERTÃO", "min": 860.0, "mult": 3.0, "color": Color("#fff0a8")},
]

var selected_hero: String = "lampiao"
var selected_stage: int = 0
var style_score: float = 0.0
var total_score: int = 0
var combo_count: int = 0
var max_combo: int = 0
var combo_timer: float = 0.0
var peak_rank_index: int = 0
var rank_flash_timer: float = 0.0
var total_kills: int = 0
var result_mode: String = "" # "", "stage_clear", "victory", "defeat"

func _ready() -> void:
	_ensure_input_actions()

func _ensure_input_actions() -> void:
	var bindings: Dictionary = {
		"move_left": [KEY_A, KEY_LEFT],
		"move_right": [KEY_D, KEY_RIGHT],
		"move_up": [KEY_W, KEY_UP],
		"move_down": [KEY_S, KEY_DOWN],
		"jump": [KEY_SPACE, KEY_W, KEY_UP],
		"melee": [KEY_J, KEY_Z],
		"shoot": [KEY_K, KEY_X],
		"throw_weapon": [KEY_E, KEY_C],
		"dash": [KEY_SHIFT, KEY_L],
		"cycle_weapon": [KEY_Q, KEY_TAB],
		"pause_game": [KEY_P, KEY_ESCAPE],
		"mute_audio": [KEY_M],
		"hero_1": [KEY_1],
		"hero_2": [KEY_2],
		"hero_3": [KEY_3],
		"hero_4": [KEY_4],
	}
	for action_name in bindings.keys():
		if not InputMap.has_action(action_name):
			InputMap.add_action(action_name)
		var keys: Array = bindings[action_name]
		for code in keys:
			var ev := InputEventKey.new()
			ev.physical_keycode = code
			InputMap.action_add_event(action_name, ev)

func reset_run(stage_idx: int) -> void:
	selected_stage = stage_idx
	style_score = 0.0
	total_score = 0
	combo_count = 0
	max_combo = 0
	combo_timer = 0.0
	peak_rank_index = 0
	rank_flash_timer = 0.0
	total_kills = 0
	result_mode = ""

func get_rank_index() -> int:
	var idx := 0
	for i in range(RANKS.size()):
		if style_score >= float(RANKS[i]["min"]):
			idx = i
	return idx

func get_rank() -> Dictionary:
	return RANKS[get_rank_index()]

func get_rank_progress() -> float:
	var idx := get_rank_index()
	if idx >= RANKS.size() - 1:
		return 1.0
	var cur_min: float = float(RANKS[idx]["min"])
	var next_min: float = float(RANKS[idx + 1]["min"])
	return clampf((style_score - cur_min) / maxf(1.0, next_min - cur_min), 0.0, 1.0)

func add_style_hit(base_points: float, inc_combo: bool = true) -> void:
	var prev_idx := get_rank_index()
	if inc_combo:
		combo_count += 1
		if combo_count > max_combo:
			max_combo = combo_count
		combo_timer = 3.1
	var bonus := 1.0 + minf(1.5, float(combo_count) * 0.08)
	style_score = minf(1250.0, style_score + base_points * bonus)
	var rank := get_rank()
	total_score += int(round(base_points * 10.0 * float(rank["mult"])))
	var new_idx := get_rank_index()
	if new_idx > prev_idx:
		rank_flash_timer = 0.5
	if new_idx > peak_rank_index:
		peak_rank_index = new_idx

func add_style_penalty(amount: float = 140.0) -> void:
	style_score = maxf(0.0, style_score - amount)
	combo_count = 0
	combo_timer = 0.0

func tick_style(delta: float) -> void:
	if rank_flash_timer > 0.0:
		rank_flash_timer = maxf(0.0, rank_flash_timer - delta)
	if combo_timer > 0.0:
		combo_timer -= delta
		if combo_timer <= 0.0:
			combo_count = 0
	var decay := 14.0 if combo_count > 0 else 46.0
	style_score = maxf(0.0, style_score - decay * delta)
